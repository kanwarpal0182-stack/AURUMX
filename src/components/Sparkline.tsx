import React, { useId } from 'react';

interface SparklineProps {
  values: number[];
  positive: boolean;
  tone?: 'gold' | 'silver';
  height?: number;
}

export const Sparkline: React.FC<SparklineProps> = ({
  values,
  positive,
  tone = 'gold',
  height = 44,
}) => {
  const gradId = useId();
  if (!values || values.length < 2) {
    return <div style={{ height }} className="w-full" />;
  }

  const width = 180;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const padY = 4;

  const points = values.map((val, idx) => {
    const x = (idx / (values.length - 1)) * width;
    const y = padY + (1 - (val - min) / span) * (height - padY * 2);
    return [x, y] as const;
  });

  const linePath = points
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;

  const strokeColor = positive ? '#10B981' : '#EF4444';
  const fillAccent = tone === 'gold' ? (positive ? '#10B981' : '#EF4444') : strokeColor;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full overflow-visible"
      style={{ height }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={fillAccent} stopOpacity="0.24" />
          <stop offset="100%" stopColor={fillAccent} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradId})`} />
      <path
        d={linePath}
        fill="none"
        stroke={strokeColor}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
