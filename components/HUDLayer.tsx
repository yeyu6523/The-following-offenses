import React from 'react';
import { LogEntry, AppStats, GestureDefinition } from '../types';

interface HUDLayerProps {
  logs: LogEntry[];
  stats: AppStats;
  currentGesture: GestureDefinition;
  loadingProgress: number;
  isModelReady: boolean;
}

const HUDLayer: React.FC<HUDLayerProps> = ({ 
  logs, 
  stats, 
  currentGesture, 
  loadingProgress, 
  isModelReady
}) => {
  return (
    <div className="absolute inset-0 pointer-events-none z-20 flex flex-col justify-between p-4 overflow-hidden">
      
      {/* Top Bar: Title & Status */}
      <div className="flex justify-between items-start">
        <div className="bg-black/80 border border-cyan-500/50 p-2 backdrop-blur-sm shadow-[0_0_15px_rgba(6,182,212,0.3)]">
          <h1 className="text-2xl font-bold text-cyan-400 tracking-widest uppercase mb-1">
            赛博手绘 <span className="text-white text-sm">v3.0</span>
          </h1>
          <div className="flex items-center gap-2 text-xs text-cyan-200">
            <div className={`w-2 h-2 rounded-full ${isModelReady ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
            系统状态: {isModelReady ? '在线' : `初始化中 ${Math.round(loadingProgress)}%`}
          </div>
        </div>

        {/* Top Right: Technical Debug Data */}
        <div className="bg-black/80 border border-cyan-500/50 p-4 min-w-[200px] text-right backdrop-blur-sm">
           <div className="text-[10px] text-gray-500 mb-1">原始信号</div>
           <div className="text-cyan-500 font-mono text-sm">{currentGesture.name}</div>
        </div>
      </div>

      {/* CENTER TOP 1/3: MAGNIFIED RECOGNITION (NO PARTICLES/FLASH) */}
      <div className="absolute top-[33%] left-1/2 -translate-x-1/2 -translate-y-1/2 text-center z-50 pointer-events-none flex flex-col items-center justify-center">
        
        {/* The Giant Chinese Character (Real-time translation) */}
        {currentGesture.name !== 'NONE' && (
           <div className="relative animate-in zoom-in duration-300">
             <div className="text-[10rem] leading-none font-black text-transparent bg-clip-text bg-gradient-to-b from-white to-cyan-600 drop-shadow-[0_0_40px_rgba(6,182,212,0.8)] opacity-90">
                {currentGesture.label}
             </div>
             {currentGesture.meaning && (
               <div className="text-2xl text-cyan-400 font-mono tracking-[0.5rem] mt-4 uppercase bg-black/60 px-6 py-2 border-l-4 border-r-4 border-cyan-500">
                 {currentGesture.meaning}
               </div>
             )}
           </div>
        )}
      </div>

      {/* Bottom Area */}
      <div className="flex justify-between items-end mt-auto">
        
        {/* Bottom Left: Data Waterfall */}
        <div className="w-80 h-48 bg-black/70 border-l-2 border-cyan-500/50 p-2 overflow-hidden flex flex-col backdrop-blur-sm mask-image-linear-to-t">
          <div className="text-xs text-cyan-500 mb-2 border-b border-cyan-500/30 pb-1">神经日志 (LOGS)</div>
          <div className="flex-1 overflow-y-auto flex flex-col-reverse font-mono text-xs gap-1">
            {logs.map((log) => (
              <div key={log.id} className={`opacity-80 transition-opacity duration-500 ${
                log.type === 'error' ? 'text-red-500' : 
                log.type === 'success' ? 'text-green-400 font-bold' : 
                'text-cyan-100'
              }`}>
                <span className="opacity-50">[{log.time}]</span> {log.message}
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Right: Stats */}
        <div className="flex gap-4">
          <StatBox label="帧率" value={stats.fps.toFixed(0)} />
          <StatBox label="手部追踪" value={stats.handCount} />
          <StatBox label="内存" value={stats.memory + 'MB'} />
        </div>
      </div>
    </div>
  );
};

const StatBox = ({ label, value }: { label: string; value: string | number }) => (
  <div className="bg-black/80 border border-cyan-900 p-2 min-w-[60px] text-center backdrop-blur-sm hover:border-cyan-500 transition-colors">
    <div className="text-[10px] text-gray-500 tracking-wider mb-1">{label}</div>
    <div className="text-xl font-bold text-cyan-400">{value}</div>
  </div>
);

export default HUDLayer;