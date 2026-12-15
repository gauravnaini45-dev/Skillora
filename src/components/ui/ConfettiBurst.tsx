import { useEffect, useState } from 'react';
import { motion } from 'motion/react';

interface ConfettiBurstProps {
  triggerKey: number;
}

const PARTICLES = [
  { x: -120, y: -110, rot: -140, color: '#4f46e5', size: 8 },
  { x: -80, y: -150, rot: 90, color: '#6366f1', size: 6 },
  { x: -45, y: -130, rot: -75, color: '#2563eb', size: 7 },
  { x: 0, y: -165, rot: 120, color: '#7c3aed', size: 8 },
  { x: 45, y: -140, rot: -110, color: '#16a34a', size: 6 },
  { x: 90, y: -155, rot: 145, color: '#4f46e5', size: 7 },
  { x: 130, y: -115, rot: -95, color: '#0284c7', size: 8 },
  { x: -100, y: -60, rot: 65, color: '#818cf8', size: 6 },
  { x: 105, y: -65, rot: -80, color: '#3b82f6', size: 7 },
  { x: -20, y: -125, rot: 180, color: '#a855f7', size: 6 },
  { x: 25, y: -120, rot: -160, color: '#10b981', size: 7 },
  { x: 70, y: -95, rot: 110, color: '#6366f1', size: 6 },
];

export function ConfettiBurst({ triggerKey }: ConfettiBurstProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (triggerKey <= 0) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    setVisible(true);
    const timer = window.setTimeout(() => setVisible(false), 1100);
    return () => window.clearTimeout(timer);
  }, [triggerKey]);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-24 z-50 flex justify-center overflow-hidden"
    >
      <div className="relative h-48 w-80">
        {PARTICLES.map((p, idx) => (
          <motion.span
            key={`${triggerKey}-${idx}`}
            initial={{ opacity: 1, x: 160, y: 120, scale: 0.4, rotate: 0 }}
            animate={{
              opacity: [1, 1, 0],
              x: 160 + p.x,
              y: 120 + p.y + 40,
              scale: 1,
              rotate: p.rot,
            }}
            transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
            style={{
              backgroundColor: p.color,
              width: p.size,
              height: p.size,
            }}
            className="absolute block rounded-xs"
          />
        ))}
      </div>
    </div>
  );
}
