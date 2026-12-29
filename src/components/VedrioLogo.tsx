import { useRef, useState } from 'react';

interface VedrioIconProps {
  className?: string;
}

/** Exact Vedrio rounded-square #ff5a1f icon with white V_ cursor glyph */
export function VedrioIcon({ className = 'h-8 w-8' }: VedrioIconProps) {
  return (
    <svg
      viewBox="0 0 492 492"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path
        fill="#ff5a1f"
        d="M123 0H369A123 123 0 0 1 492 123V369A123 123 0 0 1 369 492H123A123 123 0 0 1 0 369V123A123 123 0 0 1 123 0Z"
      />
      <path
        fill="#fff"
        d="M66.5 165.8A28.5 28.5 0 0 1 118.5 142.2L179 275.6L240 142.2A28.5 28.5 0 0 1 292 165.8L205 356.3A28.5 28.5 0 0 1 153 356.3ZM317 316H404A28.5 28.5 0 0 1 404 373H317A28.5 28.5 0 0 1 317 316Z"
      />
    </svg>
  );
}

interface VedrioBrandProps {
  subtitle?: string;
  inverted?: boolean;
}

export function VedrioBrand({ subtitle, inverted = false }: VedrioBrandProps) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <VedrioIcon className="h-8 w-8 shrink-0" />
      <span
        className={`font-display text-[22px] font-bold tracking-[-0.04em] leading-none ${
          inverted ? 'text-paper' : 'text-[#1a1a1a]'
        }`}
      >
        vedrio
      </span>
      {subtitle && (
        <span
          className={`font-mono text-[10px] font-medium uppercase tracking-[0.08em] px-1.5 py-0.5 border ${
            inverted
              ? 'border-white/25 text-lime bg-white/5'
              : 'border-ink text-ink bg-lime'
          }`}
        >
          {subtitle}
        </span>
      )}
    </span>
  );
}

// 5x7 dot-matrix glyphs spelling VEDRIO for the interactive footer wordmark
const LETTER_GRIDS: Record<string, string[]> = {
  V: [
    '10001',
    '10001',
    '10001',
    '10001',
    '01010',
    '01010',
    '00100',
  ],
  E: [
    '11111',
    '10000',
    '10000',
    '11110',
    '10000',
    '10000',
    '11111',
  ],
  D: [
    '11110',
    '10001',
    '10001',
    '10001',
    '10001',
    '10001',
    '11110',
  ],
  R: [
    '11110',
    '10001',
    '10001',
    '11110',
    '10100',
    '10010',
    '10001',
  ],
  I: [
    '11111',
    '00100',
    '00100',
    '00100',
    '00100',
    '00100',
    '11111',
  ],
  O: [
    '01110',
    '10001',
    '10001',
    '10001',
    '10001',
    '10001',
    '01110',
  ],
};

interface WordCircle {
  cx: number;
  cy: number;
}

const WORD_CIRCLES: WordCircle[] = (() => {
  const circles: WordCircle[] = [];
  const word = 'VEDRIO';
  const step = 8;
  const letterGap = 14;
  let offsetX = 12;

  for (const ch of word) {
    const rows = LETTER_GRIDS[ch];
    rows.forEach((row, rIdx) => {
      for (let cIdx = 0; cIdx < row.length; cIdx++) {
        if (row[cIdx] === '1') {
          circles.push({
            cx: offsetX + cIdx * step,
            cy: 11 + rIdx * step,
          });
        }
      }
    });
    offsetX += 5 * step + letterGap;
  }
  return circles;
})();

/** Giant interactive dot-matrix VEDRIO wordmark matching vedrio.com footer */
export function VedrioDotWordmark() {
  const svgRef = useRef<SVGSVGElement>(null);
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null);

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 334;
    const y = ((e.clientY - rect.top) / rect.height) * 70;
    setPointer({ x, y });
  };

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 334 70"
      className="w-full h-auto block cursor-crosshair select-none"
      role="img"
      aria-label="VEDRIO"
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setPointer(null)}
    >
      {WORD_CIRCLES.map((c, idx) => {
        let hot = false;
        let warm = false;
        if (pointer) {
          const dist = Math.hypot(c.cx - pointer.x, c.cy - pointer.y);
          hot = dist < 24;
          warm = dist >= 24 && dist < 40;
        }
        return (
          <circle
            key={idx}
            cx={c.cx}
            cy={c.cy}
            r={hot ? 3.45 : warm ? 3.05 : 2.7}
            style={{
              fill: hot ? '#c9f53b' : warm ? '#371f50' : '#1b1026',
              transition: 'fill 180ms ease, r 180ms ease',
            }}
          />
        );
      })}
    </svg>
  );
}
