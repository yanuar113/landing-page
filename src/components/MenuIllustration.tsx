import React from 'react';
import { IllustrationKind } from '../types/kopung';

interface MenuIllustrationProps {
  kind?: IllustrationKind;
  categoryId?: string;
  onDarkBg?: boolean;
  size?: number;
  className?: string;
}

function inferKind(
  kind: IllustrationKind | undefined,
  categoryId?: string
): IllustrationKind {
  if (kind) return kind;
  if (categoryId === 'foodies') return 'plate-fries';
  if (categoryId === 'non-kopi') return 'iced-matcha';
  return 'iced-kopi-susu';
}

export const MenuIllustration: React.FC<MenuIllustrationProps> = ({
  kind,
  categoryId,
  onDarkBg = false,
  size = 170,
  className = '',
}) => {
  const resolved = inferKind(kind, categoryId);
  const strawColor = onDarkBg ? '#FFFFFF' : '#2B3FC0';

  if (resolved === 'hot-chocolate') {
    return (
      <svg
        viewBox="0 0 200 200"
        width={size}
        height={size}
        aria-hidden="true"
        className={className}
      >
        <ellipse cx="100" cy="184" rx="44" ry="6" fill="#111218" opacity=".12" />
        <path d="M64 74L136 74L127 176L73 176Z" fill="#7a4a35" />
        <path d="M68 112L132 112L128 150L72 150Z" fill="#fff" opacity=".9" />
        <text
          x="100"
          y="137"
          textAnchor="middle"
          fontFamily="Space Grotesk, sans-serif"
          fontWeight="700"
          fontSize="14"
          fill="#2B3FC0"
          letterSpacing="3"
        >
          KOPUNG
        </text>
        <rect x="58" y="58" width="84" height="18" rx="6" fill="#2B2220" />
        <rect x="66" y="46" width="68" height="14" rx="6" fill="#2B2220" />
      </svg>
    );
  }

  if (resolved === 'plate-cireng') {
    return (
      <svg
        viewBox="0 0 200 200"
        width={size + 16}
        height={size}
        aria-hidden="true"
        className={className}
      >
        <ellipse cx="100" cy="176" rx="76" ry="8" fill="#111218" opacity=".12" />
        <ellipse cx="100" cy="150" rx="74" ry="22" fill="#fff" />
        <ellipse cx="100" cy="148" rx="56" ry="14" fill="#F1F2FA" />
        <ellipse cx="72" cy="138" rx="20" ry="16" fill="#F3E7D3" stroke="#D9C6A6" strokeWidth="2" />
        <path d="M62 134 q8 -6 14 -2" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".8" />
        <ellipse cx="108" cy="134" rx="20" ry="16" fill="#F3E7D3" stroke="#D9C6A6" strokeWidth="2" />
        <path d="M98 130 q8 -6 14 -2" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".8" />
        <ellipse cx="140" cy="142" rx="20" ry="16" fill="#F3E7D3" stroke="#D9C6A6" strokeWidth="2" />
        <path d="M130 138 q8 -6 14 -2" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".8" />
        <ellipse cx="94" cy="118" rx="20" ry="16" fill="#F3E7D3" stroke="#D9C6A6" strokeWidth="2" />
        <path d="M84 114 q8 -6 14 -2" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".8" />
        <ellipse cx="128" cy="120" rx="20" ry="16" fill="#F3E7D3" stroke="#D9C6A6" strokeWidth="2" />
        <path d="M118 116 q8 -6 14 -2" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".8" />
        <circle cx="160" cy="152" r="9" fill="#D64545" />
      </svg>
    );
  }

  if (resolved === 'plate-fries') {
    return (
      <svg
        viewBox="0 0 200 200"
        width={size + 16}
        height={size}
        aria-hidden="true"
        className={className}
      >
        <ellipse cx="100" cy="176" rx="76" ry="8" fill="#111218" opacity=".12" />
        <ellipse cx="100" cy="150" rx="74" ry="22" fill="#fff" />
        <ellipse cx="100" cy="148" rx="56" ry="14" fill="#F1F2FA" />
        <rect x="66" y="78" width="9" height="62" rx="3" fill="#F2C14E" transform="rotate(-15 70 140)" />
        <rect x="76" y="83" width="9" height="62" rx="3" fill="#F2C14E" transform="rotate(-10 80 140)" />
        <rect x="86" y="88" width="9" height="62" rx="3" fill="#F2C14E" transform="rotate(-5 90 140)" />
        <rect x="96" y="78" width="9" height="62" rx="3" fill="#F2C14E" transform="rotate(0 100 140)" />
        <rect x="106" y="83" width="9" height="62" rx="3" fill="#F2C14E" transform="rotate(5 110 140)" />
        <rect x="116" y="88" width="9" height="62" rx="3" fill="#F2C14E" transform="rotate(10 120 140)" />
        <rect x="126" y="78" width="9" height="62" rx="3" fill="#F2C14E" transform="rotate(15 130 140)" />
        <circle cx="150" cy="148" r="12" fill="#D64545" />
        <ellipse cx="150" cy="144" rx="8" ry="3" fill="#fff" opacity=".35" />
      </svg>
    );
  }

  if (resolved === 'plate-banana') {
    return (
      <svg
        viewBox="0 0 200 200"
        width={size + 16}
        height={size}
        aria-hidden="true"
        className={className}
      >
        <ellipse cx="100" cy="176" rx="76" ry="8" fill="#111218" opacity=".12" />
        <ellipse cx="100" cy="150" rx="74" ry="22" fill="#fff" />
        <ellipse cx="100" cy="148" rx="56" ry="14" fill="#F1F2FA" />
        <path
          d="M64 138 q30 -30 66 -4 q-30 14 -66 4z"
          fill="#E0A33A"
          stroke="#B9791B"
          strokeWidth="2"
          transform="rotate(-8 100 130)"
        />
        <path
          d="M70 124 q30 -30 66 -4 q-30 14 -66 4z"
          fill="#E0A33A"
          stroke="#B9791B"
          strokeWidth="2"
          transform="rotate(6 100 130)"
        />
        <g fill="#8A5A12" opacity=".5">
          <circle cx="90" cy="128" r="2" />
          <circle cx="108" cy="124" r="2" />
          <circle cx="124" cy="130" r="2" />
        </g>
      </svg>
    );
  }

  // Layered iced cup variants
  const palette: Record<
    'iced-americano' | 'iced-latte' | 'iced-mocha' | 'iced-kopi-susu' | 'iced-matcha',
    { top: string; bottom: string; straw: string }
  > = {
    'iced-americano': { top: '#4a2f22', bottom: '#2f1d14', straw: strawColor },
    'iced-latte': { top: '#EFE0CB', bottom: '#B98B63', straw: strawColor },
    'iced-mocha': { top: '#8a5a44', bottom: '#3d2218', straw: '#FFFFFF' },
    'iced-kopi-susu': { top: '#F1E4D0', bottom: '#8A5A3A', straw: '#FFFFFF' },
    'iced-matcha': { top: '#E9F5DF', bottom: '#8FC46F', straw: strawColor },
  };

  const colors =
    palette[
      resolved as
        | 'iced-americano'
        | 'iced-latte'
        | 'iced-mocha'
        | 'iced-kopi-susu'
        | 'iced-matcha'
    ] || palette['iced-kopi-susu'];

  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      aria-hidden="true"
      className={className}
    >
      <ellipse cx="100" cy="184" rx="42" ry="6" fill="#111218" opacity=".12" />
      <path
        d="M62 56L138 56L128 172Q127 178 121 178L79 178Q73 178 72 172Z"
        fill="#fff"
        fillOpacity=".6"
        stroke="#111218"
        strokeOpacity=".18"
      />
      <path
        d="M64.4 84L135.6 84L128.5 172Q127.8 178 121 178L79 178Q72.2 178 71.5 172Z"
        fill={colors.top}
      />
      <path
        d="M67.9 125L132.1 125L128.3 172Q127.8 178 121 178L79 178Q72.2 178 71.7 172Z"
        fill={colors.bottom}
      />
      <g fill="#fff" fillOpacity=".55">
        <rect x="76" y="92" width="22" height="22" rx="4" transform="rotate(-12 87 103)" />
        <rect x="104" y="100" width="20" height="20" rx="4" transform="rotate(10 114 110)" />
        <rect x="88" y="128" width="20" height="20" rx="4" transform="rotate(-6 98 138)" />
      </g>
      <path
        d="M70 66L74 110"
        stroke="#fff"
        strokeWidth="4"
        strokeLinecap="round"
        opacity=".6"
      />
      <path
        d="M114 24L104 150"
        stroke={colors.straw}
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="M114 24L104 150"
        stroke="#111218"
        strokeOpacity=".12"
        strokeWidth="1"
      />
    </svg>
  );
};
