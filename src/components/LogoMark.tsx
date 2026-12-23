import React from 'react';
import { useKopung } from '../context/KopungContext';
import { LogoColorMode } from '../types/kopung';

interface LogoMarkProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  forceColor?: 'cream' | 'white' | 'blue';
  className?: string;
}

const SIZE_MAP: Record<NonNullable<LogoMarkProps['size']>, { w: number; h: number }> = {
  xs: { w: 20, h: 32 },
  sm: { w: 29, h: 48 },
  md: { w: 34, h: 56 },
  lg: { w: 64, h: 105 },
  xl: { w: 120, h: 196 },
};

function resolveStrokeColor(
  mode: LogoColorMode,
  forceColor?: 'cream' | 'white' | 'blue'
): string {
  if (forceColor === 'blue') return '#2B3FC0';
  if (forceColor === 'white') return '#FFFFFF';
  if (forceColor === 'cream') return '#EDE3CF';
  if (mode === 'putih') return '#FFFFFF';
  return '#EDE3CF';
}

export const LogoMark: React.FC<LogoMarkProps> = ({
  size = 'md',
  forceColor,
  className = '',
}) => {
  const { db } = useKopung();
  const { logoCustom, logoType, logoColorMode, namaKedai } = db.settings;
  const dims = SIZE_MAP[size];
  const color = resolveStrokeColor(logoColorMode, forceColor);

  if (logoType === 'image' && logoCustom) {
    const filterStyle =
      forceColor === 'white' || (!forceColor && logoColorMode === 'putih')
        ? 'brightness(0) invert(1)'
        : forceColor === 'cream' || (!forceColor && logoColorMode === 'krem')
        ? 'brightness(0) invert(0.92) sepia(0.18) saturate(0.8)'
        : undefined;

    return (
      <img
        src={logoCustom}
        alt={`Logo ${namaKedai}`}
        style={{
          width: dims.h,
          height: dims.h,
          objectFit: 'contain',
          filter: filterStyle,
        }}
        className={`shrink-0 ${className}`}
      />
    );
  }

  if (logoType === 'svg' && logoCustom) {
    return (
      <span
        role="img"
        aria-label={`Logo ${namaKedai}`}
        style={{
          width: dims.h,
          height: dims.h,
          color,
        }}
        className={`inline-flex items-center justify-center shrink-0 [&>svg]:w-full [&>svg]:h-full ${
          logoColorMode !== 'asli' || forceColor ? '[&>svg_*]:stroke-current' : ''
        } ${className}`}
        dangerouslySetInnerHTML={{ __html: logoCustom }}
      />
    );
  }

  return (
    <svg
      width={dims.w}
      height={dims.h}
      viewBox="44 14 100 164"
      fill="none"
      stroke={color}
      strokeWidth="3"
      strokeLinecap="square"
      role="img"
      aria-label={`Logo ${namaKedai}`}
      className={`shrink-0 ${className}`}
    >
      <path d="M52 172V80L102 26L138 62M84 66L106 44L130 66" />
      <g
        fill={color}
        stroke="none"
        fontFamily="Space Grotesk, sans-serif"
        fontWeight="700"
        fontSize="21"
        textAnchor="middle"
      >
        <text x="82" y="103">K</text>
        <text x="116" y="103">O</text>
        <text x="82" y="133">P</text>
        <text x="116" y="133">U</text>
        <text x="82" y="163">N</text>
        <text x="116" y="163">G</text>
      </g>
    </svg>
  );
};
