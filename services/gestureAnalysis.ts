
import { GestureType, GestureDefinition, HandLandmark } from '../types';

export const GESTURE_MAP: Record<GestureType, GestureDefinition> = {
  NONE: { name: 'NONE', label: '---' },
  FIST: { name: 'FIST', label: '零 / 石头', meaning: '停止 (Stop)' },
  ONE: { name: 'ONE', label: '一', meaning: '数字 1' },
  VICTORY: { name: 'VICTORY', label: '二', meaning: '数字 2' },
  THREE: { name: 'THREE', label: '三', meaning: '数字 3' },
  FOUR: { name: 'FOUR', label: '四', meaning: '数字 4' },
  OPEN_PALM: { name: 'OPEN_PALM', label: '五 / 布', meaning: '启动 (Start)' },
  SIX: { name: 'SIX', label: '六', meaning: '666 / 电话' },
  SEVEN: { name: 'SEVEN', label: '七', meaning: '捏合 (Pinch)' },
  EIGHT: { name: 'EIGHT', label: '八', meaning: '手枪 / 8' },
  NINE: { name: 'NINE', label: '九', meaning: '勾指 (Hook)' },
  TEN: { name: 'TEN', label: '十', meaning: '交好 / 10' },
  OK: { name: 'OK', label: 'OK', meaning: '确认 (Confirm)' },
  LOVE: { name: 'LOVE', label: '爱', meaning: '爱你 (Love)' },
  THUMBS_UP: { name: 'THUMBS_UP', label: '赞', meaning: '点赞 (Like)' },
  VALORANT: { name: 'VALORANT', label: '以下犯上', meaning: '双子星 (KangKang)' }
};

// --- GEOMETRIC UTILITIES ---

const getVector = (p1: HandLandmark, p2: HandLandmark) => {
  return { x: p2.x - p1.x, y: p2.y - p1.y, z: p2.z - p1.z };
};

const dotProduct = (v1: { x: number; y: number; z: number }, v2: { x: number; y: number; z: number }) => {
  return v1.x * v2.x + v1.y * v2.y + v1.z * v2.z;
};

const magnitude = (v: { x: number; y: number; z: number }) => {
  return Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
};

const getDistance = (p1: HandLandmark, p2: HandLandmark) => {
  return Math.hypot(p1.x - p2.x, p1.y - p2.y);
};

// Calculate angle at B (A-B-C) in degrees
const calculateAngle = (A: HandLandmark, B: HandLandmark, C: HandLandmark) => {
  const v1 = getVector(B, A);
  const v2 = getVector(B, C);
  const dot = dotProduct(v1, v2);
  const mag1 = magnitude(v1);
  const mag2 = magnitude(v2);
  const cosTheta = Math.max(-1, Math.min(1, dot / (mag1 * mag2)));
  return (Math.acos(cosTheta) * 180) / Math.PI;
};

// --- FINGER STATE ANALYSIS ---

enum FingerState {
  OPEN,
  CLOSED,
  HOOK,
  UNKNOWN
}

const getFingerState = (
  mcp: HandLandmark, 
  pip: HandLandmark, 
  dip: HandLandmark, 
  tip: HandLandmark,
  isThumb = false
): FingerState => {
  const midAngle = isThumb 
    ? calculateAngle(mcp, pip, tip) 
    : calculateAngle(mcp, pip, dip);

  if (isThumb) {
    return midAngle > 150 ? FingerState.OPEN : FingerState.CLOSED;
  } else {
    if (midAngle > 150) return FingerState.OPEN;
    if (midAngle < 100) return FingerState.CLOSED;
    if (midAngle >= 80 && midAngle <= 140) return FingerState.HOOK;
    return FingerState.CLOSED;
  }
};

// --- SINGLE HAND ANALYSIS ---

export function analyzeGesture(landmarks: HandLandmark[]): GestureType {
  if (!landmarks || landmarks.length < 21) return 'NONE';

  const [
    wrist,
    thumbCmC, thumbMcp, thumbIp, thumbTip,
    indexMcp, indexPip, indexDip, indexTip,
    middleMcp, middlePip, middleDip, middleTip,
    ringMcp, ringPip, ringDip, ringTip,
    pinkyMcp, pinkyPip, pinkyDip, pinkyTip
  ] = landmarks;

  const palmSize = getDistance(wrist, middleMcp);
  
  const thumbState = getFingerState(thumbCmC, thumbMcp, thumbIp, thumbTip, true);
  const indexState = getFingerState(indexMcp, indexPip, indexDip, indexTip);
  const middleState = getFingerState(middleMcp, middlePip, middleDip, middleTip);
  const ringState = getFingerState(ringMcp, ringPip, ringDip, ringTip);
  const pinkyState = getFingerState(pinkyMcp, pinkyPip, pinkyDip, pinkyTip);

  const t = thumbState === FingerState.OPEN;
  const i = indexState === FingerState.OPEN;
  const m = middleState === FingerState.OPEN;
  const r = ringState === FingerState.OPEN;
  const p = pinkyState === FingerState.OPEN;
  const extendedCount = [t, i, m, r, p].filter(Boolean).length;

  // 0 / FIST
  if (extendedCount === 0) return 'FIST';

  // 5 / OPEN_PALM
  if (extendedCount === 5) return 'OPEN_PALM';

  // 1 / ONE
  if (i && !m && !r && !p) {
    if (t) return 'EIGHT';
    return 'ONE';
  }

  // 2 / VICTORY
  if (i && m && !r && !p) return 'VICTORY';

  // 3 / THREE
  if (i && m && r && !p) return 'THREE';

  // 4 / FOUR
  if (i && m && r && p && !t) return 'FOUR';

  // 6 / SIX
  if (t && p && !i && !m && !r) return 'SIX';

  // 8 / EIGHT
  if (t && i && !m && !r && !p) return 'EIGHT';

  // 9 / NINE
  if (indexState === FingerState.HOOK && !m && !r && !p) return 'NINE';

  // 10 / TEN
  if (i && m) {
    const distTips = getDistance(indexTip, middleTip);
    if (distTips < palmSize * 0.25) return 'TEN';
  }

  // 7 / SEVEN
  const pinchDist1 = getDistance(thumbTip, indexTip);
  const pinchDist2 = getDistance(thumbTip, middleTip);
  if (pinchDist1 < palmSize * 0.3 && pinchDist2 < palmSize * 0.3 && !r && !p) return 'SEVEN';

  // OK Sign (Generic)
  const okPinch = getDistance(thumbTip, indexTip);
  if (okPinch < palmSize * 0.25 && m && r && p) {
    return 'OK';
  }

  // LOVE
  if (t && i && p && !m && !r) return 'LOVE';

  // THUMBS_UP
  if (t && !i && !m && !r && !p) return 'THUMBS_UP';

  return 'NONE';
}

// --- MULTI HAND ANALYSIS ---

export function analyzeMultiHandGesture(hands: HandLandmark[][]): GestureType {
  if (hands.length !== 2) return 'NONE';

  const [h1, h2] = hands;

  // Helper to check for "KangKang Shape" (Index + Middle Open, Ring + Pinky Closed)
  const checkHandShape = (lm: HandLandmark[]) => {
    const i = getFingerState(lm[5], lm[6], lm[7], lm[8]) === FingerState.OPEN;
    const m = getFingerState(lm[9], lm[10], lm[11], lm[12]) === FingerState.OPEN;
    const r = getFingerState(lm[13], lm[14], lm[15], lm[16]) === FingerState.OPEN;
    const p = getFingerState(lm[17], lm[18], lm[19], lm[20]) === FingerState.OPEN;
    return i && m && !r && !p;
  };

  const shape1 = checkHandShape(h1);
  const shape2 = checkHandShape(h2);

  if (shape1 && shape2) {
    // Check Proximity of Thumbs (Hooked)
    const t1 = h1[4]; // Thumb Tip
    const t2 = h2[4]; // Thumb Tip
    const palmSize = getDistance(h1[0], h1[9]); // Reference size
    const thumbDist = getDistance(t1, t2);

    // Check Vertical Stacking
    // One wrist should be significantly above the other
    const w1y = h1[0].y;
    const w2y = h2[0].y;
    const yDiff = Math.abs(w1y - w2y);
    const isStacked = yDiff > 0.1; // Minimal vertical separation

    // Thumbs close relative to palm size
    const isHooked = thumbDist < palmSize * 1.5;

    if (isStacked && isHooked) {
      return 'VALORANT';
    }
  }

  return 'NONE';
}
