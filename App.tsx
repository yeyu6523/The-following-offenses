
import React, { useEffect, useRef, useState, useCallback } from 'react';
import HUDLayer from './components/HUDLayer';
import { analyzeGesture, analyzeMultiHandGesture, GESTURE_MAP } from './services/gestureAnalysis';
import { AppStats, LogEntry, GestureDefinition, HandLandmark, GestureType } from './types';

const GESTURE_CONFIRM_FRAMES = 3; // Reduced for high-speed recognition
const COMMAND_COOLDOWN_MS = 1500;

declare global {
  interface Window {
    Hands: any;
    Camera: any;
    drawConnectors: any;
    drawLandmarks: any;
    HAND_CONNECTIONS: any;
  }
}

const App: React.FC = () => {
  // --- Refs ---
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Logic Refs
  const gestureHistoryRef = useRef<GestureType[]>([]);
  const lastCommandTimeRef = useRef<number>(0);

  // --- State ---
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [isModelReady, setIsModelReady] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [stats, setStats] = useState<AppStats>({ fps: 0, handCount: 0, confidence: 0, memory: 0 });
  const [currentGesture, setCurrentGesture] = useState<GestureDefinition>(GESTURE_MAP.NONE);
  const [isFlowMode, setIsFlowMode] = useState(false); // Kept for logic state, though visuals removed
  
  // --- Helper Methods ---
  const addLog = useCallback((message: string, type: LogEntry['type'] = 'info') => {
    setLogs(prev => {
      const newLog = {
        id: Date.now(),
        time: new Date().toLocaleTimeString().split(' ')[0],
        message,
        type
      };
      return [newLog, ...prev].slice(50);
    });
  }, []);

  const handleColorSwitch = useCallback(() => {
    // Logic kept but visual effect is minimal without particles
    addLog(`主题色切换: 暂无粒子效果`, 'info');
  }, [addLog]);

  // --- Drawing Helpers ---
  const drawSkeleton = (ctx: CanvasRenderingContext2D, landmarks: HandLandmark[]) => {
    if (!window.drawConnectors || !window.drawLandmarks) return;
    const drawingUtils = window as any;
    ctx.lineWidth = 3; 
    drawingUtils.drawConnectors(ctx, landmarks, window.HAND_CONNECTIONS, { color: 'rgba(6,182,212,0.6)', lineWidth: 3 });
    drawingUtils.drawLandmarks(ctx, landmarks, { 
        color: 'rgba(255,255,255,1)', 
        fillColor: 'rgba(0,255,255,1)', 
        lineWidth: 1, 
        radius: 4
    });
  };

  useEffect(() => {
    let camera: any = null;
    let hands: any = null;
    let frames = 0;
    let lastTime = performance.now();

    const initMediaPipe = async () => {
      if (!window.Hands || !window.Camera) {
        setTimeout(initMediaPipe, 500);
        return;
      }

      hands = new window.Hands({
        locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
      });

      hands.setOptions({
        maxNumHands: 2,
        modelComplexity: 1,
        minDetectionConfidence: 0.6,
        minTrackingConfidence: 0.6
      });

      hands.onResults((results: any) => {
          const canvas = canvasRef.current;
          if (!canvas) return;
    
          const ctx = canvas.getContext('2d');
          if (!ctx) return;
    
          const now = performance.now();
          frames++;
          if (now - lastTime >= 1000) {
            setStats(prev => ({
              ...prev,
              fps: frames,
              memory: Math.round((performance as any).memory?.usedJSHeapSize / 1024 / 1024 || 0)
            }));
            frames = 0;
            lastTime = now;
          }
    
          const dpr = window.devicePixelRatio || 1;
          const rect = canvas.getBoundingClientRect();
          if (canvas.width !== rect.width * dpr || canvas.height !== rect.height * dpr) {
            canvas.width = rect.width * dpr;
            canvas.height = rect.height * dpr;
            ctx.scale(dpr, dpr);
          }
          
          // Background - Dark Void
          ctx.save();
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          
          const brightness = 20; 
          const contrast = 120;
          ctx.filter = `grayscale(100%) contrast(${contrast}%) brightness(${brightness}%)`;
          ctx.drawImage(results.image, 0, 0, rect.width, rect.height);
          ctx.filter = 'none';
    
          let detectedGesture: GestureType = 'NONE';
          let handCount = 0;
    
          if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
            handCount = results.multiHandLandmarks.length;
            
            // 1. Try Two-Hand Gesture Recognition First
            if (handCount === 2) {
              const comboGesture = analyzeMultiHandGesture(results.multiHandLandmarks);
              if (comboGesture !== 'NONE') {
                detectedGesture = comboGesture;
              }
            }

            // 2. If no combo gesture, try single hand
            if (detectedGesture === 'NONE') {
              for (const landmarks of results.multiHandLandmarks) {
                const rawGesture = analyzeGesture(landmarks);
                if (rawGesture !== 'NONE') {
                  // Prefer the first meaningful gesture found
                  detectedGesture = rawGesture;
                  break; 
                }
              }
            }

            // Draw Skeletons
            for (const landmarks of results.multiHandLandmarks) {
               drawSkeleton(ctx, landmarks);
            }
          }
          
          // Update History for Stability
          const history = gestureHistoryRef.current;
          history.push(detectedGesture);
          if (history.length > GESTURE_CONFIRM_FRAMES) history.shift();

          const counts = history.reduce((acc, g) => {
              acc[g] = (acc[g] || 0) + 1;
              return acc;
          }, {} as Record<string, number>);
          
          const sorted = Object.entries(counts).sort((a, b) => (b[1] as number) - (a[1] as number));
          let stableGesture = sorted[0][0] as GestureType;
          const topCount = sorted[0][1] as number;

          if (topCount < GESTURE_CONFIRM_FRAMES * 0.6) {
             stableGesture = 'NONE';
          }
    
          // Command Execution
          if (stableGesture !== 'NONE' && now - lastCommandTimeRef.current > COMMAND_COOLDOWN_MS) {
              if (stableGesture === 'OPEN_PALM' && !isFlowMode) {
                  setIsFlowMode(true);
                  addLog("系统: 识别模式开启", 'success');
                  lastCommandTimeRef.current = now;
              } 
              else if (stableGesture === 'FIST' && isFlowMode) {
                  setIsFlowMode(false);
                  addLog("系统: 识别模式暂停", 'warning');
                  lastCommandTimeRef.current = now;
              } 
              else if (stableGesture === 'VALORANT') {
                  addLog("检测到【以下犯上】手势", 'success');
                  lastCommandTimeRef.current = now;
              }
          }
    
          setCurrentGesture(GESTURE_MAP[stableGesture] || GESTURE_MAP.NONE);
          ctx.restore();
          
          setStats(prev => ({ ...prev, handCount, confidence: results.multiHandedness?.[0]?.score || 0 }));
      });

      if (videoRef.current) {
        camera = new window.Camera(videoRef.current, {
          onFrame: async () => {
            if (hands) await hands.send({ image: videoRef.current });
          },
          width: 1280,
          height: 720
        });
        
        let p = 0;
        const interval = setInterval(() => {
            p += 5;
            if(p>95) clearInterval(interval);
            setLoadingProgress(p);
        }, 100);

        await camera.start();
        clearInterval(interval);
        setLoadingProgress(100);
        setIsModelReady(true);
        addLog("手语翻译核心就绪 (CSL Core Ready)", 'success');
      }
    };

    initMediaPipe();

    return () => {
      if (camera) camera.stop();
    };
  }, []); 

  return (
    <div className="relative w-screen h-screen bg-black overflow-hidden select-none font-['Share_Tech_Mono']">
      <video ref={videoRef} className="hidden" playsInline muted />
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full object-cover z-10" />

      <HUDLayer 
        logs={logs} 
        stats={stats} 
        currentGesture={currentGesture} 
        loadingProgress={loadingProgress}
        isModelReady={isModelReady}
      />

      {/* Manual Controls */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-30 flex gap-6">
        <button 
          onClick={handleColorSwitch}
          className="bg-black/80 border-2 border-cyan-700 text-cyan-500 px-6 py-3 hover:bg-cyan-900/40 hover:border-cyan-400 transition-all skew-x-[-10deg]"
        >
          系统颜色 (SYSTEM)
        </button>
      </div>
    </div>
  );
};

export default App;
