"use client";

import { useEffect, useRef } from "react";

type Fleck = {
  baseX: number;
  baseY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  length: number;
  color: string;
  baseAlpha: number;
  phase: number;
};

const FLECK_COLORS = [
  "47, 93, 70",    // Botanical Forest Green
  "234, 88, 12",   // TableOS Terracotta
  "217, 119, 6",   // Warm Amber
  "95, 102, 94",   // Muted Olive Stone
];

/**
 * Antigravity-inspired cursor-reactive micro-fleck particle field paired with
 * subtle warm radial lighting and fine grain texture.
 * Static on touch devices and when prefers-reduced-motion is enabled.
 */
export function AmbientBackground() {
  const layerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const el = layerRef.current;
    const canvas = canvasRef.current;
    if (!el || !canvas) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const finePointer = window.matchMedia(
      "(hover: hover) and (pointer: fine)",
    ).matches;

    if (reducedMotion || !finePointer) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    // Seed an airy field of small tilted flecks distributed around the viewport
    const fleckCount = Math.min(130, Math.max(70, Math.floor((width * height) / 14000)));
    const flecks: Fleck[] = Array.from({ length: fleckCount }, (_, i) => {
      const bx = Math.random() * width;
      const by = Math.random() * height;
      return {
        baseX: bx,
        baseY: by,
        x: bx,
        y: by,
        vx: 0,
        vy: 0,
        angle: (Math.random() - 0.5) * Math.PI,
        length: 4 + Math.random() * 4.5,
        color: FLECK_COLORS[i % FLECK_COLORS.length],
        baseAlpha: 0.14 + Math.random() * 0.16,
        phase: Math.random() * Math.PI * 2,
      };
    });

    let pointerX = width * 0.5;
    let pointerY = height * 0.3;
    let smoothX = pointerX;
    let smoothY = pointerY;
    let pointerActive = false;
    let rafId = 0;

    const handleMove = (e: PointerEvent) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
      pointerActive = true;
    };

    const handleLeave = () => {
      pointerActive = false;
    };

    const render = (time: number) => {
      smoothX += (pointerX - smoothX) * 0.1;
      smoothY += (pointerY - smoothY) * 0.1;

      el.style.setProperty("--cursor-x", `${smoothX.toFixed(1)}px`);
      el.style.setProperty("--cursor-y", `${smoothY.toFixed(1)}px`);

      ctx.clearRect(0, 0, width, height);

      const t = time * 0.001;
      const interactRadius = 210;

      for (let i = 0; i < flecks.length; i++) {
        const f = flecks[i];

        // Gentle organic float around base position
        const targetX = f.baseX + Math.sin(t * 0.55 + f.phase) * 7;
        const targetY = f.baseY + Math.cos(t * 0.45 + f.phase) * 7;

        let alpha = f.baseAlpha;
        let angle = f.angle + Math.sin(t * 0.4 + f.phase) * 0.15;

        if (pointerActive) {
          const dx = f.x - smoothX;
          const dy = f.y - smoothY;
          const dist = Math.hypot(dx, dy);

          if (dist < interactRadius && dist > 0.1) {
            const force = 1 - dist / interactRadius;
            const push = force * 24;
            f.vx += (dx / dist) * push * 0.08;
            f.vy += (dy / dist) * push * 0.08;
            angle = Math.atan2(dy, dx);
            alpha = Math.min(0.75, f.baseAlpha + force * 0.52);
          }
        }

        // Spring back smoothly toward gentle floating target
        f.vx += (targetX - f.x) * 0.035;
        f.vy += (targetY - f.y) * 0.035;
        f.vx *= 0.84;
        f.vy *= 0.84;
        f.x += f.vx;
        f.y += f.vy;

        const half = f.length * 0.5;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);

        ctx.beginPath();
        ctx.moveTo(f.x - cos * half, f.y - sin * half);
        ctx.lineTo(f.x + cos * half, f.y + sin * half);
        ctx.strokeStyle = `rgba(${f.color}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.lineCap = "round";
        ctx.stroke();
      }

      rafId = window.requestAnimationFrame(render);
    };

    window.addEventListener("pointermove", handleMove, { passive: true });
    window.addEventListener("pointerleave", handleLeave);
    window.addEventListener("resize", resize);
    rafId = window.requestAnimationFrame(render);

    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerleave", handleLeave);
      window.removeEventListener("resize", resize);
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      ref={layerRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Static warm organic ambient lighting (always present, mobile-safe) */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(900px 520px at 18% 8%, rgba(234, 88, 12, 0.07), transparent 70%), radial-gradient(760px 480px at 84% 78%, rgba(217, 119, 6, 0.05), transparent 72%)",
        }}
      />

      {/* Cursor-reactive soft warm illumination */}
      <div
        className="absolute inset-0 hidden md:block"
        style={{
          background:
            "radial-gradient(520px circle at var(--cursor-x, 50vw) var(--cursor-y, 24vh), rgba(234, 88, 12, 0.1), rgba(245, 158, 11, 0.045) 42%, transparent 70%)",
        }}
      />

      {/* Antigravity-style micro-fleck particle field */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 hidden md:block"
      />

      {/* Fine paper/stone grain overlay */}
      <div
        className="absolute inset-0 opacity-[0.035] mix-blend-multiply dark:opacity-[0.05] dark:mix-blend-soft-light"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
          backgroundRepeat: "repeat",
          backgroundSize: "180px 180px",
        }}
      />
    </div>
  );
}
