interface DotPicProps {
  pattern: string[];
  accent?: 'plum' | 'lime' | 'meta';
}

/** 7x7 dot-matrix icon matching vedrio.com service cards */
export function DotPic({ pattern, accent = 'plum' }: DotPicProps) {
  const activeColor =
    accent === 'lime' ? '#c9f53b' : accent === 'meta' ? '#0668e1' : '#371f50';

  return (
    <svg
      viewBox="0 0 70 70"
      className="dot-pic h-14 w-14 block"
      aria-hidden="true"
    >
      {pattern.map((row, r) =>
        row.split('').map((cell, c) => {
          const isOn = cell === '1';
          const isHot = cell === '2';
          return (
            <circle
              key={`${r}-${c}`}
              cx={7 + c * 9.3}
              cy={7 + r * 9.3}
              r={isOn || isHot ? 3.2 : 2.1}
              className={isOn || isHot ? 'on' : ''}
              fill={isHot ? '#c9f53b' : isOn ? activeColor : '#d5cfd7'}
            />
          );
        })
      )}
    </svg>
  );
}
