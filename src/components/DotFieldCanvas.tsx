import { useEffect, useRef } from 'react';

interface DotFieldCanvasProps {
  /** Base dot color (CSS hex/rgba) */
  color?: string;
  /** Highlight dot color on pointer proximity */
  accentColor?: string;
  /** Grid spacing in px */
  spacing?: number;
  /** Base dot radius in px */
  dotRadius?: number;
  /** Base opacity multiplier (0..1) */
  opacity?: number;
  /** ClassName for absolute positioning */
  className?: string;
}

interface Ripple {
  x: number;
  y: number;
  r: number;
  born: number;
}

/**
 * Interactive Vedrio dot-matrix canvas field:
 * - Sinusoidal drifting wave motion
 * - Pointer repulsion & swell (R = 165px)
 * - Expanding ring ripple on click
 * - Automatically disables motion for prefers-reduced-motion
 */
export function DotFieldCanvas({
  color = '#371f50',
  accentColor = '#c9f53b',
  spacing = 26,
  dotRadius = 1.65,
  opacity = 0.22,
  className = '',
}: DotFieldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let width = 0;
    let height = 0;
    const pointer = { x: -9999, y: -9999, active: false };
    const ripples: Ripple[] = [];

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = parent.clientWidth;
      height = parent.clientHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (time: number) => {
      ctx.clearRect(0, 0, width, height);
      const t = reducedMotion ? 0 : time * 0.001;
      const cols = Math.ceil(width / spacing) + 1;
      const rows = Math.ceil(height / spacing) + 1;
      const offsetX = (width - (cols - 1) * spacing) / 2;
      const offsetY = (height - (rows - 1) * spacing) / 2;

      // Idle wandering glow when pointer isn't hovering
      const wanderX = width * (0.5 + 0.28 * Math.sin(t * 0.42));
      const wanderY = height * (0.45 + 0.22 * Math.cos(t * 0.31));
      const fx = pointer.active ? pointer.x : wanderX;
      const fy = pointer.active ? pointer.y : wanderY;

      // Update ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        ripples[i].r += 6.5;
        if (time - ripples[i].born > 1200) ripples.splice(i, 1);
      }

      const radius = 165;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const bx = offsetX + c * spacing;
          const by = offsetY + r * spacing;

          const wave = Math.sin(bx * 0.012 + t * 1.1) + Math.cos(by * 0.014 + t * 0.9);
          let dx = bx;
          let dy = by + wave * 1.4;
          let size = dotRadius + wave * 0.25;
          let dotAlpha = opacity;
          let useAccent = false;

          const dist = Math.hypot(bx - fx, by - fy);
          if (dist < radius) {
            const p = 1 - dist / radius;
            const push = pointer.active ? p * 14 : p * 3;
            const angle = Math.atan2(by - fy, bx - fx);
            dx += Math.cos(angle) * push;
            dy += Math.sin(angle) * push;
            size += p * (pointer.active ? 2.4 : 1.0);
            dotAlpha = Math.min(1, opacity + p * (pointer.active ? 0.65 : 0.22));
            if (pointer.active && p > 0.48) useAccent = true;
          }

          for (const rip of ripples) {
            const rDist = Math.abs(Math.hypot(bx - rip.x, by - rip.y) - rip.r);
            if (rDist < 28) {
              const rp = 1 - rDist / 28;
              size += rp * 2.2;
              dotAlpha = Math.min(1, dotAlpha + rp * 0.55);
              useAccent = true;
            }
          }

          ctx.beginPath();
          ctx.arc(dx, dy, Math.max(0.7, size), 0, Math.PI * 2);
          ctx.globalAlpha = dotAlpha;
          ctx.fillStyle = useAccent ? accentColor : color;
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      if (!reducedMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };

    const parent = canvas.parentElement;
    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active = true;
    };
    const onLeave = () => {
      pointer.active = false;
    };
    const onClick = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      ripples.push({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        r: 0,
        born: performance.now(),
      });
    };

    resize();
    window.addEventListener('resize', resize);
    parent?.addEventListener('pointermove', onMove);
    parent?.addEventListener('pointerleave', onLeave);
    parent?.addEventListener('click', onClick);

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      parent?.removeEventListener('pointermove', onMove);
      parent?.removeEventListener('pointerleave', onLeave);
      parent?.removeEventListener('click', onClick);
    };
  }, [color, accentColor, spacing, dotRadius, opacity]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 block ${className}`}
    />
  );
}
