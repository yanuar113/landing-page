import type { Variants } from 'motion/react';

/** Smooth ease-out curve with zero overshoot to prevent jitter or bounce overlaps. */
export const REVEAL_EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Shared scroll-reveal viewport settings.
 * Using `amount: 'some'` ensures tall sections (maps, multi-row grids, mobile cards)
 * never stall at opacity: 0, while the negative bottom margin triggers just inside the fold.
 */
export const REVEAL_VIEWPORT = {
  once: true,
  amount: 'some',
  margin: '0px 0px -36px 0px',
} as const;

/** Pure opacity reveal for media, maps, flush panels, and containers with CSS-animated children. */
export const fadeInVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      duration: 0.42,
      ease: REVEAL_EASE,
    },
  },
};

/** Subtle vertical reveal (14px max) that avoids overlapping rounded section edges or card gaps. */
export const fadeUpVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.45,
      ease: REVEAL_EASE,
    },
  },
};

/** Header/hero mount reveal. */
export const heroTextVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      ease: REVEAL_EASE,
    },
  },
};

/** Creates a coordinated parent stagger container so sibling items share one observer. */
export function createStaggerContainer(
  staggerChildren = 0.06,
  delayChildren = 0.02
): Variants {
  return {
    hidden: {},
    visible: {
      transition: {
        staggerChildren,
        delayChildren,
      },
    },
  };
}

/** Standard stagger child for section columns, info cards, and value cards. */
export const staggerItemVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.4,
      ease: REVEAL_EASE,
    },
  },
};

/** Tighter stagger child for dense grids (menu cards, admin KPI cards). */
export const staggerCardVariants: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.34,
      ease: REVEAL_EASE,
    },
  },
};

/** Compact swap transition for NotesBoard shuffling without encroaching on adjacent controls. */
export const notesSwapVariants: Variants = {
  initial: { opacity: 0, y: 8 },
  animate: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.28,
      ease: REVEAL_EASE,
    },
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: {
      duration: 0.2,
      ease: REVEAL_EASE,
    },
  },
};

export const sectionStaggerVariants = createStaggerContainer(0.08, 0.02);
export const cardGridStaggerVariants = createStaggerContainer(0.04, 0.02);
