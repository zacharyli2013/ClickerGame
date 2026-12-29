import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import type { BuffType } from '../game/types';
import { formatMoney } from '../game/format';

export interface ClickFxPayload {
  x: number;
  y: number;
  amount: number;
  crit: boolean;
  critMultiplier: number;
  streakLevel: number;
}

export interface FxHandle {
  emitClick(payload: ClickFxPayload): void;
  emitGoldenCollect(x: number, y: number): void;
  emitBuff(type: BuffType): void;
  emitConfetti(): void;
}

interface EffectsCanvasProps {
  minimal: boolean;
  /** Larger particle budget for the IPO overlay. */
  celebration?: boolean;
  className?: string;
}

type ParticleKind = 'fleck' | 'coin' | 'spark' | 'confetti' | 'streamer' | 'arrow';

interface Particle {
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  drag: number;
  rotation: number;
  spin: number;
  width: number;
  height: number;
  color: string;
  age: number;
  life: number;
}

interface Ripple {
  x: number;
  y: number;
  age: number;
  life: number;
  startRadius: number;
  endRadius: number;
  color: string;
  width: number;
}

interface FloatingPayout {
  x: number;
  y: number;
  amount: number;
  crit: boolean;
  critMultiplier: number;
  age: number;
  life: number;
  pop: number;
  merged: number;
}

const COLORS = {
  cash: '#0F7A53',
  cashBright: '#17A673',
  gold: '#F4CC6A',
  goldDeep: '#D6A23C',
  coral: '#DE5D3F',
  paper: '#FFF9EC',
  ink: '#14261F',
  cream: '#FFF3D1',
};

const FLECK_COLORS = [COLORS.cash, COLORS.cashBright, COLORS.gold, COLORS.goldDeep, COLORS.coral, COLORS.paper];

function easeOutCubic(value: number): number {
  const inverse = 1 - Math.min(1, Math.max(0, value));
  return 1 - inverse ** 3;
}

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

/**
 * One DPR-aware canvas for ripples, flecks, floating payouts, coin rain, and
 * ticker-tape. It ignores pointer input and holds at most ~60 stage particles
 * (140 for the IPO celebration).
 */
export const EffectsCanvas = forwardRef<FxHandle, EffectsCanvasProps>(function EffectsCanvas(
  { minimal, celebration = false, className },
  forwardedRef,
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const minimalRef = useRef(minimal);
  minimalRef.current = minimal;

  const engineRef = useRef<{
    width: number;
    height: number;
    dpr: number;
    raf: number | null;
    lastTime: number;
    particles: Particle[];
    ripples: Ripple[];
    payouts: FloatingPayout[];
    maxParticles: number;
  }>({
    width: 0,
    height: 0,
    dpr: 1,
    raf: null,
    lastTime: 0,
    particles: [],
    ripples: [],
    payouts: [],
    maxParticles: celebration ? 140 : 60,
  });

  const drawRef = useRef<(time: number) => void>(() => undefined);

  drawRef.current = (time: number) => {
    const canvas = canvasRef.current;
    const engine = engineRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const delta = Math.min(0.05, Math.max(0, (time - engine.lastTime) / 1000));
    engine.lastTime = time;
    const { width, height, dpr } = engine;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    // Ripples / crit bursts.
    engine.ripples = engine.ripples.filter((ripple) => {
      ripple.age += delta;
      if (ripple.age >= ripple.life) return false;
      const progress = easeOutCubic(ripple.age / ripple.life);
      const radius = ripple.startRadius + (ripple.endRadius - ripple.startRadius) * progress;
      const alpha = (1 - ripple.age / ripple.life) * 0.9;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = ripple.color;
      ctx.lineWidth = ripple.width * (1 - progress * 0.45);
      ctx.beginPath();
      ctx.ellipse(ripple.x, ripple.y, radius, radius * 0.82, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return true;
    });

    // Particles: flecks, coins, confetti, streams, ticker arrows.
    engine.particles = engine.particles.filter((particle) => {
      particle.age += delta;
      particle.life -= delta;
      if (particle.life <= 0) return false;
      particle.vy += particle.gravity * delta;
      particle.vx *= 1 - particle.drag * delta;
      particle.vy *= 1 - particle.drag * 0.35 * delta;
      particle.x += particle.vx * delta;
      particle.y += particle.vy * delta;
      particle.rotation += particle.spin * delta;
      if (particle.y > height + 48 || particle.x < -60 || particle.x > width + 60) return false;

      const fadeStart = Math.min(0.35, particle.life * 0.45);
      const alpha = particle.life < fadeStart ? Math.max(0, particle.life / fadeStart) : 1;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(particle.x, particle.y);
      ctx.rotate(particle.rotation);
      if (particle.kind === 'coin') {
        ctx.fillStyle = particle.color;
        ctx.beginPath();
        ctx.arc(0, 0, particle.width, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(124, 81, 17, .72)';
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 249, 236, .75)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(-particle.width * 0.22, -particle.width * 0.22, particle.width * 0.42, Math.PI * 0.8, Math.PI * 1.55);
        ctx.stroke();
      } else if (particle.kind === 'fleck') {
        ctx.fillStyle = particle.color;
        ctx.fillRect(-particle.width / 2, -particle.height / 2, particle.width, particle.height);
      } else if (particle.kind === 'spark') {
        ctx.strokeStyle = particle.color;
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(-particle.width, 0);
        ctx.lineTo(particle.width, 0);
        ctx.moveTo(0, -particle.width);
        ctx.lineTo(0, particle.width);
        ctx.stroke();
      } else if (particle.kind === 'arrow') {
        ctx.strokeStyle = particle.color;
        ctx.fillStyle = particle.color;
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, particle.height / 2);
        ctx.lineTo(0, -particle.height / 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-particle.width / 2, -particle.height / 2 + particle.width * 0.65);
        ctx.lineTo(0, -particle.height / 2);
        ctx.lineTo(particle.width / 2, -particle.height / 2 + particle.width * 0.65);
        ctx.stroke();
      } else {
        ctx.fillStyle = particle.color;
        if (particle.kind === 'streamer') {
          ctx.beginPath();
          ctx.moveTo(-particle.width / 2, -particle.height / 2);
          ctx.quadraticCurveTo(particle.width, -particle.height / 5, -particle.width / 4, 0);
          ctx.quadraticCurveTo(-particle.width, particle.height / 4, particle.width / 2, particle.height / 2);
          ctx.quadraticCurveTo(0, 0, -particle.width / 2, -particle.height / 2);
          ctx.fill();
        } else {
          ctx.fillRect(-particle.width / 2, -particle.height / 2, particle.width, particle.height);
        }
      }
      ctx.restore();
      return true;
    });

    // Floating payouts, consolidated while clicks arrive quickly.
    engine.payouts = engine.payouts.filter((payout) => {
      payout.age += delta;
      payout.pop = Math.max(0, payout.pop - delta * 5.2);
      if (payout.age >= payout.life) return false;
      const progress = Math.min(1, payout.age / 0.95);
      const rise = easeOutCubic(progress) * 46;
      const y = payout.y - rise;
      const fadeWindow = 0.28;
      const alpha = Math.min(1, (payout.life - payout.age) / fadeWindow);
      const scale = 1 + payout.pop * 0.16;
      const fontSize = payout.crit ? 27 : 21;

      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.translate(payout.x, y);
      ctx.scale(scale, scale);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `800 ${fontSize}px "DM Sans Variable", "DM Sans", system-ui, sans-serif`;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(255, 249, 236, .96)';
      ctx.lineWidth = payout.crit ? 5 : 4;
      const text = `+${formatMoney(payout.amount)}`;
      ctx.strokeText(text, 0, 0);
      ctx.fillStyle = payout.crit ? '#8B371D' : COLORS.cash;
      ctx.fillText(text, 0, 0);

      if (payout.crit) {
        const tag = `CRIT ×${payout.critMultiplier}`;
        ctx.font = '800 10.5px "DM Sans Variable", "DM Sans", system-ui, sans-serif';
        const tagWidth = ctx.measureText(tag).width + 16;
        roundedRect(ctx, -tagWidth / 2, -fontSize / 2 - 21, tagWidth, 17, 8);
        ctx.fillStyle = '#F8E4A8';
        ctx.fill();
        ctx.strokeStyle = '#A66D1A';
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.fillStyle = '#6F2B18';
        ctx.fillText(tag, 0, -fontSize / 2 - 12.2);
      }
      if (payout.merged > 1) {
        ctx.font = '700 9.5px "DM Sans Variable", "DM Sans", system-ui, sans-serif';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(255, 249, 236, .92)';
        const rapid = `×${payout.merged} rapid`;
        ctx.strokeText(rapid, 0, fontSize / 2 + 12);
        ctx.fillStyle = COLORS.ink;
        ctx.fillText(rapid, 0, fontSize / 2 + 12);
      }
      ctx.restore();
      return true;
    });

    if (engine.ripples.length || engine.particles.length || engine.payouts.length) {
      engine.raf = window.requestAnimationFrame((nextTime) => drawRef.current(nextTime));
    } else {
      engine.raf = null;
      ctx.clearRect(0, 0, width, height);
    }
  };

  const ensureLoop = () => {
    const engine = engineRef.current;
    if (engine.raf !== null) return;
    engine.lastTime = performance.now();
    engine.raf = window.requestAnimationFrame((time) => drawRef.current(time));
  };

  const addParticle = (particle: Particle) => {
    const engine = engineRef.current;
    engine.particles.push(particle);
    if (engine.particles.length > engine.maxParticles) {
      engine.particles.splice(0, engine.particles.length - engine.maxParticles);
    }
  };

  const addRipple = (ripple: Ripple) => {
    const engine = engineRef.current;
    engine.ripples.push(ripple);
    if (engine.ripples.length > 18) engine.ripples.splice(0, engine.ripples.length - 18);
  };

  useImperativeHandle(
    forwardedRef,
    () => ({
      emitClick(payload) {
        const engine = engineRef.current;
        if (engine.width <= 0 || engine.height <= 0) return;
        const isMinimal = minimalRef.current;
        const x = Math.min(engine.width - 36, Math.max(36, payload.x));
        const y = Math.min(engine.height - 24, Math.max(42, payload.y));

        if (isMinimal) {
          addRipple({
            x,
            y,
            age: 0,
            life: 0.18,
            startRadius: 8,
            endRadius: 26,
            color: payload.crit ? COLORS.goldDeep : COLORS.cashBright,
            width: 1.5,
          });
        } else {
          addRipple({
            x,
            y,
            age: 0,
            life: 0.34,
            startRadius: 10,
            endRadius: 34 + Math.min(20, payload.streakLevel) * 0.85,
            color: payload.crit ? COLORS.goldDeep : COLORS.cashBright,
            width: payload.crit ? 3 : 2,
          });
          if (payload.crit) {
            addRipple({
              x,
              y,
              age: -0.03,
              life: 0.48,
              startRadius: 18,
              endRadius: 112,
              color: COLORS.gold,
              width: 4.5,
            });
            addRipple({
              x,
              y,
              age: 0.03,
              life: 0.36,
              startRadius: 6,
              endRadius: 72,
              color: COLORS.coral,
              width: 2,
            });
          }
          const count = payload.crit ? 15 : 8 + Math.floor(Math.random() * 3);
          for (let index = 0; index < count; index += 1) {
            const goldCoin = Math.random() < 0.36 || payload.crit;
            const angle = randomBetween(-Math.PI * 0.92, -Math.PI * 0.08);
            const speed = randomBetween(payload.crit ? 130 : 85, payload.crit ? 270 : 205);
            addParticle({
              kind: index % 5 === 0 ? 'spark' : 'fleck',
              x: x + randomBetween(-4, 4),
              y: y + randomBetween(-4, 4),
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed - 25,
              gravity: randomBetween(420, 540),
              drag: 0.7,
              rotation: randomBetween(0, Math.PI * 2),
              spin: randomBetween(-8, 8),
              width: index % 5 === 0 ? randomBetween(2.6, 4) : randomBetween(2.8, 5.6),
              height: randomBetween(5, 9.5),
              color: index % 5 === 0 ? (payload.crit ? COLORS.goldDeep : COLORS.paper) : goldCoin ? COLORS.gold : FLECK_COLORS[Math.floor(Math.random() * FLECK_COLORS.length)] ?? COLORS.cash,
              age: 0,
              life: randomBetween(0.55, payload.crit ? 1.05 : 0.88),
            });
          }
        }

        const recent = [...engine.payouts].reverse().find((payout) => payout.age < 0.24);
        if (recent) {
          recent.amount += payload.amount;
          recent.merged += 1;
          recent.crit = recent.crit || payload.crit;
          if (payload.crit) recent.critMultiplier = Math.max(recent.critMultiplier, payload.critMultiplier);
          recent.age = Math.min(recent.age, 0.1);
          recent.pop = 1;
        } else {
          engine.payouts.push({
            x: Math.min(engine.width - 62, Math.max(62, x)),
            y,
            amount: payload.amount,
            crit: payload.crit,
            critMultiplier: payload.critMultiplier,
            age: 0,
            life: payload.crit ? 1.25 : 1.02,
            pop: 1,
            merged: 1,
          });
          if (engine.payouts.length > 5) engine.payouts.shift();
        }
        ensureLoop();
      },

      emitGoldenCollect(x, y) {
        const engine = engineRef.current;
        if (engine.width <= 0 || engine.height <= 0) return;
        if (!minimalRef.current) {
          addRipple({ x, y, age: 0, life: 0.55, startRadius: 16, endRadius: 128, color: COLORS.gold, width: 4 });
          addRipple({ x, y, age: 0.04, life: 0.43, startRadius: 8, endRadius: 78, color: COLORS.paper, width: 2 });
          const count = celebration ? 36 : 28;
          for (let index = 0; index < count; index += 1) {
            const angle = (index / count) * Math.PI * 2 + randomBetween(-0.25, 0.25);
            const speed = randomBetween(95, 300);
            addParticle({
              kind: index % 4 === 0 ? 'spark' : 'coin',
              x,
              y,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed - 55,
              gravity: 480,
              drag: 0.85,
              rotation: randomBetween(0, Math.PI * 2),
              spin: randomBetween(-6, 6),
              width: randomBetween(3.2, 5.8),
              height: randomBetween(3.2, 5.8),
              color: index % 4 === 0 ? COLORS.paper : index % 3 === 0 ? COLORS.coral : COLORS.gold,
              age: 0,
              life: randomBetween(0.65, 1.1),
            });
          }
        } else {
          addRipple({ x, y, age: 0, life: 0.22, startRadius: 10, endRadius: 34, color: COLORS.goldDeep, width: 2 });
        }
        ensureLoop();
      },

      emitBuff(type) {
        const engine = engineRef.current;
        if (minimalRef.current || engine.width <= 0 || engine.height <= 0) return;
        if (type === 'cashRush') {
          const count = 22;
          for (let index = 0; index < count; index += 1) {
            addParticle({
              kind: index % 5 === 0 ? 'spark' : 'coin',
              x: randomBetween(16, engine.width - 16),
              y: randomBetween(-160, -14),
              vx: randomBetween(-22, 22),
              vy: randomBetween(145, 265),
              gravity: 105,
              drag: 0.15,
              rotation: randomBetween(0, Math.PI * 2),
              spin: randomBetween(-5, 5),
              width: randomBetween(3.4, 6.5),
              height: randomBetween(3.4, 6.5),
              color: index % 5 === 0 ? COLORS.coral : index % 2 === 0 ? COLORS.gold : COLORS.goldDeep,
              age: 0,
              life: randomBetween(1.1, 1.8),
            });
          }
        } else {
          const count = 11;
          for (let index = 0; index < count; index += 1) {
            addParticle({
              kind: 'arrow',
              x: randomBetween(24, engine.width - 24),
              y: engine.height + randomBetween(0, 90),
              vx: randomBetween(-18, 18),
              vy: randomBetween(-245, -155),
              gravity: -18,
              drag: 0.1,
              rotation: 0,
              spin: 0,
              width: randomBetween(7, 10),
              height: randomBetween(14, 21),
              color: index % 3 === 0 ? COLORS.goldDeep : COLORS.cashBright,
              age: 0,
              life: randomBetween(1.1, 1.75),
            });
          }
        }
        ensureLoop();
      },

      emitConfetti() {
        const engine = engineRef.current;
        if (minimalRef.current || engine.width <= 0 || engine.height <= 0) return;
        const colors = [COLORS.gold, COLORS.goldDeep, COLORS.cash, COLORS.cashBright, COLORS.coral, COLORS.paper, '#FFF0BF'];
        for (let index = 0; index < 112; index += 1) {
          const fromCenter = index < 38;
          const angle = randomBetween(-Math.PI * 0.95, -Math.PI * 0.05);
          const speed = randomBetween(150, 470);
          const streamer = index % 6 === 0;
          addParticle({
            kind: streamer ? 'confetti' : index % 5 === 0 ? 'streamer' : index % 9 === 0 ? 'coin' : 'confetti',
            x: fromCenter ? engine.width / 2 + randomBetween(-24, 24) : randomBetween(0, engine.width),
            y: fromCenter ? engine.height * 0.42 : randomBetween(-engine.height * 0.2, engine.height * 0.12),
            vx: fromCenter ? Math.cos(angle) * speed : randomBetween(-60, 60),
            vy: fromCenter ? Math.sin(angle) * speed : randomBetween(80, 220),
            gravity: 290,
            drag: 0.55,
            rotation: randomBetween(0, Math.PI * 2),
            spin: randomBetween(-7, 7),
            width: streamer ? randomBetween(5, 9) : randomBetween(5, 11),
            height: streamer ? randomBetween(18, 36) : randomBetween(7, 14),
            color: colors[Math.floor(Math.random() * colors.length)] ?? COLORS.gold,
            age: 0,
            life: randomBetween(1.4, 3.1),
          });
        }
        ensureLoop();
      },
    }),
    [],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const engine = engineRef.current;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      engine.width = rect.width;
      engine.height = rect.height;
      engine.dpr = dpr;
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, rect.width, rect.height);
      }
    };
    resize();
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(resize);
      observer.observe(canvas);
    } else {
      window.addEventListener('resize', resize);
    }
    return () => {
      if (observer) observer.disconnect();
      else window.removeEventListener('resize', resize);
      if (engine.raf !== null) {
        window.cancelAnimationFrame(engine.raf);
        engine.raf = null;
      }
      engine.particles = [];
      engine.ripples = [];
      engine.payouts = [];
    };
  }, []);

  return <canvas ref={canvasRef} className={`fx-canvas${className ? ` ${className}` : ''}`} aria-hidden="true" />;
});
