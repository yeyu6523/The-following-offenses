import { Particle } from '../types';

const PALETTES = [
  // Cyber Cyan: Intense Cyan to White
  (speed: number) => {
    // Keep saturation high, only increase lightness slightly with speed
    return `rgba(0, 255, 255, 1)`;
  },
  // Neon Magenta: Hot Pink/Purple
  (speed: number) => {
    return `rgba(255, 0, 255, 1)`;
  },
  // Golden Heat: Orange/Gold
  (speed: number) => {
    return `rgba(255, 200, 0, 1)`;
  },
  // Matrix Green: Toxic Green
  (speed: number) => {
     return `rgba(0, 255, 100, 1)`;
  }
];

export class ParticleEngine {
  particles: Particle[] = [];
  
  // Art generation parameters
  private speedFactor = 0.6;
  private curveStrength = 0.08;
  private currentPaletteIndex = 0;
  
  cyclePalette() {
    this.currentPaletteIndex = (this.currentPaletteIndex + 1) % PALETTES.length;
    return this.currentPaletteIndex;
  }

  getPaletteName() {
    const names = ['赛博青 (Cyan)', '霓虹紫 (Magenta)', '流金 (Gold)', '黑客绿 (Matrix)'];
    return names[this.currentPaletteIndex];
  }

  createParticle(x: number, y: number, speedX: number, speedY: number) {
    const speed = Math.sqrt(speedX * speedX + speedY * speedY);
    
    // Get color from current palette
    const colorFn = PALETTES[this.currentPaletteIndex];
    const color = colorFn(speed);

    this.particles.push({
      x,
      y,
      vx: speedX * 8 + (Math.random() - 0.5) * 2,
      vy: speedY * 8 + (Math.random() - 0.5) * 2,
      life: 1.2,
      maxLife: 1.2,
      color,
      size: Math.random() * 4 + 2 // Larger particles for visibility
    });
  }

  update(width: number, height: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      
      // "Blue curve diffusion" algorithm
      const curl = Math.sin(p.y * 0.01) * Math.cos(p.x * 0.01) * this.curveStrength;
      
      p.vx += curl + (Math.random() - 0.5) * 0.1;
      p.vy += (Math.random() - 0.5) * 0.1;
      
      p.x += p.vx * this.speedFactor;
      p.y += p.vy * this.speedFactor;
      
      p.life -= 0.008; // Slower decay

      if (p.life <= 0 || p.x < 0 || p.x > width || p.y < 0 || p.y > height) {
        this.particles.splice(i, 1);
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.globalCompositeOperation = 'lighter'; // Additive blending for neon glow
    
    for (const p of this.particles) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      // Use life for alpha
      ctx.fillStyle = p.color.replace(', 1)', `, ${p.life})`);
      ctx.fill();
    }
    
    ctx.globalCompositeOperation = 'source-over';
  }
}