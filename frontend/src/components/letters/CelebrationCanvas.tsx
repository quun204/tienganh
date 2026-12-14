import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

export interface CelebrationCanvasHandle {
  launchFirework: (clientX?: number, clientY?: number, big?: boolean) => void;
  launchMegaSalvo: () => void;
  launchCornerCannons: () => void;
}

interface Props {
  palette: string[];
  enableFireworks: boolean;
  enableConfetti: boolean;
  active: boolean;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  color: string;
  size: number;
  gravity: number;
  trail: Array<{ x: number; y: number }>;
  twinkle: boolean;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
}

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  color: string;
  angle: number;
  spin: number;
  wobble: number;
  wobbleSpeed: number;
  shape: 'rect' | 'circle' | 'star' | 'diamond';
  alpha: number;
  burst: boolean;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, spikes: number, outerR: number, innerR: number) {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
  ctx.fill();
}

export const CelebrationCanvas = forwardRef<CelebrationCanvasHandle, Props>(
  ({ palette, enableFireworks, enableConfetti, active }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const sparksRef = useRef<Spark[]>([]);
    const wavesRef = useRef<Shockwave[]>([]);
    const confettiRef = useRef<ConfettiPiece[]>([]);
    const paletteRef = useRef(palette);
    const enableFireworksRef = useRef(enableFireworks);
    const enableConfettiRef = useRef(enableConfetti);
    const activeRef = useRef(active);
    const sizeRef = useRef({ w: 800, h: 600 });

    paletteRef.current = palette;
    enableFireworksRef.current = enableFireworks;
    enableConfettiRef.current = enableConfetti;
    activeRef.current = active;

    const spawnBurstAt = (x: number, y: number, big = false) => {
      const colors = paletteRef.current;
      const primary = pick(colors);
      const secondary = pick(colors);
      const count = big ? 72 : 44;

      wavesRef.current.push({
        x,
        y,
        radius: 4,
        maxRadius: big ? 115 : 75,
        alpha: 0.75,
        color: primary,
      });

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.18;
        const speed = (big ? 2.4 : 1.7) + Math.random() * (big ? 5.6 : 4.1);
        const col = i % 3 === 0 ? secondary : i % 5 === 0 ? '#ffffff' : primary;
        sparksRef.current.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: 0.012 + Math.random() * 0.013,
          color: col,
          size: (big ? 2.5 : 2) + Math.random() * 2.2,
          gravity: 0.055 + Math.random() * 0.03,
          trail: [],
          twinkle: Math.random() > 0.4,
        });
      }

      // Cap total sparks for consistent 60fps
      if (sparksRef.current.length > 650) {
        sparksRef.current.splice(0, sparksRef.current.length - 650);
      }
    };

    const spawnCannonConfetti = (count = 55) => {
      const { w, h } = sizeRef.current;
      const colors = paletteRef.current;
      const shapes: Array<ConfettiPiece['shape']> = ['rect', 'circle', 'star', 'diamond'];
      for (let i = 0; i < count; i++) {
        const fromLeft = i % 2 === 0;
        const startX = fromLeft ? w * 0.06 : w * 0.94;
        const startY = h * 0.88;
        const angle = fromLeft
          ? -Math.PI * (0.22 + Math.random() * 0.25)
          : -Math.PI * (0.53 + Math.random() * 0.25);
        const speed = 7 + Math.random() * 9.5;
        confettiRef.current.push({
          x: startX,
          y: startY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          w: 7 + Math.random() * 7,
          h: 5 + Math.random() * 6,
          color: pick(colors),
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.26,
          wobble: Math.random() * Math.PI * 2,
          wobbleSpeed: 0.06 + Math.random() * 0.08,
          shape: pick(shapes),
          alpha: 1,
          burst: true,
        });
      }
      if (confettiRef.current.length > 260) {
        confettiRef.current.splice(0, confettiRef.current.length - 260);
      }
    };

    useImperativeHandle(ref, () => ({
      launchFirework(clientX?: number, clientY?: number, big = true) {
        const canvas = canvasRef.current;
        const { w, h } = sizeRef.current;
        let x = w * (0.15 + Math.random() * 0.7);
        let y = h * (0.14 + Math.random() * 0.44);
        if (canvas && typeof clientX === 'number' && typeof clientY === 'number') {
          const rect = canvas.getBoundingClientRect();
          x = Math.max(20, Math.min(w - 20, clientX - rect.left));
          y = Math.max(20, Math.min(h - 20, clientY - rect.top));
        }
        spawnBurstAt(x, y, big);
      },
      launchCornerCannons() {
        spawnCannonConfetti(70);
      },
      launchMegaSalvo() {
        const { w, h } = sizeRef.current;
        spawnCannonConfetti(80);
        const offsets = [
          { dx: 0.2, dy: 0.24, t: 0 },
          { dx: 0.8, dy: 0.22, t: 150 },
          { dx: 0.5, dy: 0.16, t: 310 },
          { dx: 0.28, dy: 0.4, t: 480 },
          { dx: 0.72, dy: 0.38, t: 650 },
          { dx: 0.5, dy: 0.28, t: 860 },
        ];
        for (const item of offsets) {
          window.setTimeout(() => {
            spawnBurstAt(w * item.dx, h * item.dy, true);
          }, item.t);
        }
      },
    }));

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const updateSize = () => {
        const parent = canvas.parentElement;
        if (!parent) return;
        const rect = parent.getBoundingClientRect();
        const w = Math.max(1, Math.floor(rect.width));
        const h = Math.max(1, Math.floor(rect.height));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        sizeRef.current = { w, h };
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };

      updateSize();
      const ro = new ResizeObserver(updateSize);
      if (canvas.parentElement) ro.observe(canvas.parentElement);

      const spawnAmbientConfetti = (randomY = false): ConfettiPiece => {
        const { w, h } = sizeRef.current;
        const shapes: Array<ConfettiPiece['shape']> = ['rect', 'circle', 'star', 'diamond'];
        return {
          x: Math.random() * w,
          y: randomY ? Math.random() * h : -14 - Math.random() * 40,
          vx: (Math.random() - 0.5) * 0.9,
          vy: 1.0 + Math.random() * 1.9,
          w: 6 + Math.random() * 7,
          h: 4 + Math.random() * 6,
          color: pick(paletteRef.current),
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.14,
          wobble: Math.random() * Math.PI * 2,
          wobbleSpeed: 0.04 + Math.random() * 0.06,
          shape: pick(shapes),
          alpha: 0.85,
          burst: false,
        };
      };

      // Seed gentle ambient confetti
      if (enableConfettiRef.current && confettiRef.current.length === 0) {
        for (let i = 0; i < 42; i++) {
          confettiRef.current.push(spawnAmbientConfetti(true));
        }
      }

      let rafId = 0;
      let lastAutoFirework = performance.now();

      const loop = (now: number) => {
        rafId = window.requestAnimationFrame(loop);
        const { w, h } = sizeRef.current;
        ctx.clearRect(0, 0, w, h);

        // Periodic fireworks when active & enabled
        if (activeRef.current && enableFireworksRef.current && now - lastAutoFirework > 1150 + Math.random() * 750) {
          lastAutoFirework = now;
          const fx = w * (0.12 + Math.random() * 0.76);
          const fy = h * (0.12 + Math.random() * 0.42);
          spawnBurstAt(fx, fy, Math.random() > 0.55);
        }

        // Maintain ambient confetti stream
        if (activeRef.current && enableConfettiRef.current) {
          const ambientCount = confettiRef.current.filter((c) => !c.burst).length;
          if (ambientCount < 48 && Math.random() < 0.35) {
            confettiRef.current.push(spawnAmbientConfetti(false));
          }
        }

        // Draw shockwaves
        for (let i = wavesRef.current.length - 1; i >= 0; i--) {
          const wave = wavesRef.current[i];
          wave.radius += (wave.maxRadius - wave.radius) * 0.12;
          wave.alpha *= 0.9;
          if (wave.alpha <= 0.03) {
            wavesRef.current.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.beginPath();
          ctx.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
          ctx.strokeStyle = wave.color;
          ctx.globalAlpha = wave.alpha * 0.55;
          ctx.lineWidth = 2.2;
          ctx.stroke();
          ctx.restore();
        }

        // Update & draw firework sparks
        for (let i = sparksRef.current.length - 1; i >= 0; i--) {
          const s = sparksRef.current[i];
          s.trail.push({ x: s.x, y: s.y });
          if (s.trail.length > 5) s.trail.shift();

          s.vx *= 0.975;
          s.vy *= 0.975;
          s.vy += s.gravity;
          s.x += s.vx;
          s.y += s.vy;
          s.alpha -= s.decay;

          if (s.alpha <= 0.02) {
            sparksRef.current.splice(i, 1);
            continue;
          }

          ctx.save();
          // Glowing trail
          if (s.trail.length > 1) {
            ctx.beginPath();
            ctx.moveTo(s.trail[0].x, s.trail[0].y);
            for (let t = 1; t < s.trail.length; t++) {
              ctx.lineTo(s.trail[t].x, s.trail[t].y);
            }
            ctx.strokeStyle = s.color;
            ctx.globalAlpha = s.alpha * 0.45;
            ctx.lineWidth = Math.max(1, s.size * 0.7);
            ctx.lineCap = 'round';
            ctx.stroke();
          }

          const twinkleBoost = s.twinkle && Math.random() > 0.6 ? 1.35 : 1;
          ctx.fillStyle = s.color;
          ctx.globalAlpha = Math.min(1, s.alpha * twinkleBoost);
          ctx.shadowColor = s.color;
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Update & draw confetti pieces
        for (let i = confettiRef.current.length - 1; i >= 0; i--) {
          const c = confettiRef.current[i];
          c.wobble += c.wobbleSpeed;
          c.angle += c.spin;
          if (c.burst) {
            c.vx *= 0.975;
            c.vy += 0.22;
            c.x += c.vx;
            c.y += c.vy;
            c.alpha -= 0.0065;
          } else {
            c.x += c.vx + Math.sin(c.wobble) * 0.95;
            c.y += c.vy;
            if (!enableConfettiRef.current) {
              c.alpha -= 0.03;
            }
          }

          if (c.y > h + 30 || c.alpha <= 0.02 || c.x < -50 || c.x > w + 50) {
            confettiRef.current.splice(i, 1);
            continue;
          }

          ctx.save();
          ctx.translate(c.x, c.y);
          ctx.rotate(c.angle);
          ctx.scale(Math.cos(c.wobble * 1.4), 1);
          ctx.globalAlpha = Math.max(0, Math.min(1, c.alpha));
          ctx.fillStyle = c.color;

          if (c.shape === 'rect') {
            ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
          } else if (c.shape === 'circle') {
            ctx.beginPath();
            ctx.arc(0, 0, c.w * 0.42, 0, Math.PI * 2);
            ctx.fill();
          } else if (c.shape === 'diamond') {
            ctx.beginPath();
            ctx.moveTo(0, -c.w * 0.6);
            ctx.lineTo(c.w * 0.45, 0);
            ctx.lineTo(0, c.w * 0.6);
            ctx.lineTo(-c.w * 0.45, 0);
            ctx.closePath();
            ctx.fill();
          } else {
            drawStar(ctx, 0, 0, 4, c.w * 0.62, c.w * 0.25);
          }
          ctx.restore();
        }
      };

      rafId = window.requestAnimationFrame(loop);

      return () => {
        window.cancelAnimationFrame(rafId);
        ro.disconnect();
      };
    }, []);

    return (
      <canvas
        ref={canvasRef}
        className="grad-celebration-canvas"
        aria-hidden="true"
      />
    );
  }
);

CelebrationCanvas.displayName = 'CelebrationCanvas';
