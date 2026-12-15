import type { Transition, Variants } from 'motion/react';

export type AutoCinemaEffect =
  | 'focusPull'
  | 'silkSlide'
  | 'dollyBreathe'
  | 'curtainOpen'
  | 'horizonFade';

const EFFECT_SEQUENCE: AutoCinemaEffect[] = [
  'focusPull',
  'dollyBreathe',
  'silkSlide',
  'curtainOpen',
  'horizonFade',
];

export const pickAutoEffect = (step: number): AutoCinemaEffect =>
  EFFECT_SEQUENCE[Math.abs(step) % EFFECT_SEQUENCE.length];

export const getSilkyCinemaTransition = (
  step: number,
  direction: number = 1
): { variants: Variants; transition: Transition } => {
  const effect = pickAutoEffect(step);

  switch (effect) {
    case 'focusPull':
      return {
        variants: {
          initial: {
            opacity: 0,
            scale: 1.09,
            filter: 'blur(16px) brightness(1.08)',
          },
          animate: {
            opacity: 1,
            scale: 1,
            filter: 'blur(0px) brightness(1)',
          },
          exit: {
            opacity: 0,
            scale: 0.97,
            filter: 'blur(12px) brightness(0.8)',
          },
        },
        transition: {
          duration: 0.95,
          ease: [0.22, 1, 0.36, 1],
        },
      };

    case 'dollyBreathe':
      return {
        variants: {
          initial: {
            opacity: 0,
            scale: 1.14,
          },
          animate: {
            opacity: 1,
            scale: 1,
          },
          exit: {
            opacity: 0,
            scale: 0.93,
          },
        },
        transition: {
          duration: 1.0,
          ease: [0.22, 1, 0.36, 1],
        },
      };

    case 'silkSlide':
      return {
        variants: {
          initial: {
            opacity: 0,
            x: direction >= 0 ? '6%' : '-6%',
            scale: 1.03,
          },
          animate: {
            opacity: 1,
            x: '0%',
            scale: 1,
          },
          exit: {
            opacity: 0,
            x: direction >= 0 ? '-6%' : '6%',
            scale: 0.98,
          },
        },
        transition: {
          duration: 0.85,
          ease: [0.22, 1, 0.36, 1],
        },
      };

    case 'curtainOpen':
      return {
        variants: {
          initial: {
            opacity: 0.25,
            scale: 1.06,
            clipPath: 'inset(6% 8% 6% 8% round 28px)',
          },
          animate: {
            opacity: 1,
            scale: 1,
            clipPath: 'inset(0% 0% 0% 0% round 0px)',
          },
          exit: {
            opacity: 0,
            scale: 0.98,
          },
        },
        transition: {
          duration: 0.92,
          ease: [0.22, 1, 0.36, 1],
        },
      };

    case 'horizonFade':
      return {
        variants: {
          initial: {
            opacity: 0,
            y: 18,
            scale: 1.05,
            filter: 'blur(8px)',
          },
          animate: {
            opacity: 1,
            y: 0,
            scale: 1,
            filter: 'blur(0px)',
          },
          exit: {
            opacity: 0,
            y: -14,
            scale: 0.97,
            filter: 'blur(6px)',
          },
        },
        transition: {
          duration: 0.9,
          ease: [0.22, 1, 0.36, 1],
        },
      };
  }
};

export const getKenBurnsClass = (index: number): string =>
  `animate-ken-burns-${Math.abs(index) % 3}`;
