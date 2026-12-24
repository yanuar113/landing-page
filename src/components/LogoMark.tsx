import React from 'react';
import { useKopung } from '../context/KopungContext';
import { LogoColorMode } from '../types/kopung';
import { svgToSafeDataUrl } from '../utils/formatters';

interface LogoMarkProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  forceColor?: 'cream' | 'white' | 'blue';
  variant?: 'rounded' | 'circle' | 'fill';
  className?: string;
}

const DEFAULT_LOGO_URL = '/assets/aistudio/image_d0c83101.png';

const SIZE_MAP: Record<NonNullable<LogoMarkProps['size']>, number> = {
  xs: 30,
  sm: 40,
  md: 46,
  lg: 92,
  xl: 184,
};

function resolveImageFilter(
  mode: LogoColorMode,
  forceColor?: 'cream' | 'white' | 'blue'
): string | undefined {
  if (forceColor === 'white' || (!forceColor && mode === 'putih')) {
    return 'brightness(0) invert(1)';
  }
  if (forceColor === 'cream' || (!forceColor && mode === 'krem')) {
    return 'brightness(0) invert(0.92) sepia(0.18) saturate(0.8)';
  }
  return undefined;
}

export const LogoMark: React.FC<LogoMarkProps> = ({
  size = 'md',
  forceColor,
  variant = 'rounded',
  className = '',
}) => {
  const { db } = useKopung();
  const { logoCustom, logoType, logoColorMode, namaKedai } = db.settings;
  const dim = SIZE_MAP[size];

  // Custom raster PNG/WebP or sanitized SVG rendered safely via <img> (zero dangerouslySetInnerHTML!)
  if ((logoType === 'image' || logoType === 'svg') && logoCustom) {
    const src =
      logoType === 'svg' ? svgToSafeDataUrl(logoCustom) : logoCustom;
    const filterStyle = resolveImageFilter(logoColorMode, forceColor);

    return (
      <img
        src={src}
        alt={`Logo ${namaKedai}`}
        width={variant === 'fill' ? 240 : dim}
        height={variant === 'fill' ? 240 : dim}
        decoding="async"
        fetchPriority={variant === 'fill' ? 'high' : 'auto'}
        style={
          variant === 'fill'
            ? { filter: filterStyle }
            : { width: dim, height: dim, filter: filterStyle }
        }
        className={`object-contain object-center shrink-0 select-none ${
          variant === 'fill' ? 'w-full h-full p-4' : ''
        } ${className}`}
        draggable={false}
      />
    );
  }

  if (variant === 'fill') {
    return (
      <img
        src={DEFAULT_LOGO_URL}
        alt={`Logo ${namaKedai}`}
        width={240}
        height={240}
        decoding="async"
        fetchPriority="high"
        className={`w-full h-full object-cover object-center shrink-0 select-none ${className}`}
        draggable={false}
      />
    );
  }

  const shapeClass =
    variant === 'circle'
      ? 'rounded-full'
      : size === 'xs'
      ? 'rounded-lg'
      : size === 'sm' || size === 'md'
      ? 'rounded-xl'
      : 'rounded-2xl';

  return (
    <span
      style={{ width: dim, height: dim }}
      className={`inline-flex items-center justify-center shrink-0 overflow-hidden bg-[#1B2C57] ${shapeClass} ${className}`}
    >
      <img
        src={DEFAULT_LOGO_URL}
        alt={`Logo ${namaKedai}`}
        width={dim}
        height={dim}
        decoding="async"
        className="w-full h-full object-cover object-center select-none"
        draggable={false}
      />
    </span>
  );
};
