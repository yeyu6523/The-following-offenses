
export interface Point {
  x: number;
  y: number;
}

export interface HandLandmark extends Point {
  z: number;
}

export interface LogEntry {
  id: number;
  time: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
}

export interface AppStats {
  fps: number;
  handCount: number;
  confidence: number;
  memory: number; // Simulated
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export type GestureType = 
  | 'NONE' 
  | 'FIST'      // 0 / Stop
  | 'ONE'       // 1
  | 'VICTORY'   // 2
  | 'THREE'     // 3
  | 'FOUR'      // 4
  | 'OPEN_PALM' // 5 / Start
  | 'SIX'       // 6 (Pinky+Thumb)
  | 'SEVEN'     // 7 (Pinch 3 fingers)
  | 'EIGHT'     // 8 (Index+Thumb)
  | 'NINE'      // 9 (Index Hook)
  | 'TEN'       // 10 (Crossed Fingers / Fist variation)
  | 'OK'        // OK
  | 'LOVE'      // ILY
  | 'THUMBS_UP'
  | 'VALORANT'; // Inverted OK / Underdog

export interface GestureDefinition {
  name: GestureType;
  label: string; // Chinese translation
  meaning?: string; // Subtitle or colloquial meaning
}