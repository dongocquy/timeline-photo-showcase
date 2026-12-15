import React, { useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import { Film } from 'lucide-react';
import type { EventPhoto, TimelineEvent } from '../types/timeline';

interface PhotoCard3DProps {
  photo: EventPhoto;
  event: TimelineEvent;
  index: number;
  featured?: boolean;
  isHovered: boolean;
  anyHovered: boolean;
  onHoverStart: () => void;
  onHoverEnd: () => void;
  onClick: () => void;
}

export const PhotoCard3D: React.FC<PhotoCard3DProps> = ({
  photo,
  event,
  index,
  featured = false,
  isHovered,
  anyHovered,
  onHoverStart,
  onHoverEnd,
  onClick,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [hasError, setHasError] = useState(false);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [4, -4]), {
    stiffness: 200,
    damping: 26,
  });
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-4, 4]), {
    stiffness: 200,
    damping: 26,
  });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
    onHoverEnd();
  };

  const isDimmed = anyHovered && !isHovered;
  const accent = event.themeColor || '#f59e0b';

  return (
    <motion.div
      ref={cardRef}
      initial={{ opacity: 0, y: 20, scale: 0.97 }}
      animate={{
        opacity: isDimmed ? 0.68 : 1,
        y: isHovered ? -4 : 0,
        scale: isHovered ? 1.018 : 1,
      }}
      transition={{
        duration: 0.45,
        delay: Math.min(index * 0.04, 0.2),
        ease: [0.22, 1, 0.36, 1],
      }}
      style={{
        rotateX: isHovered ? rotateX : 0,
        rotateY: isHovered ? rotateY : 0,
        transformPerspective: 1400,
        transformStyle: 'preserve-3d',
        zIndex: isHovered ? 20 : 10,
      }}
      onMouseEnter={onHoverStart}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      className={`group relative cursor-pointer rounded-[24px] overflow-hidden bg-zinc-950 select-none will-change-transform shadow-[0_20px_50px_rgba(0,0,0,0.55)] ring-1 ring-white/10 transition-shadow duration-300 ${
        featured
          ? 'lg:col-span-2 lg:row-span-2 min-h-[340px] sm:min-h-[460px] lg:min-h-[560px]'
          : 'min-h-[240px] sm:min-h-[270px]'
      }`}
    >
      <div className="relative w-full h-full overflow-hidden">
        {hasError ? (
          <div
            className="w-full h-full flex flex-col items-center justify-center p-6 text-center"
            style={{
              background: `radial-gradient(circle at 25% 25%, ${accent}28, #0a0a0d 75%)`,
            }}
          >
            <Film className="w-8 h-8 text-zinc-600 mb-2" />
            <p className="font-cinema-display text-lg text-zinc-200">
              {photo.caption || event.title}
            </p>
          </div>
        ) : (
          <motion.img
            src={photo.url}
            alt={photo.caption || event.title}
            referrerPolicy="no-referrer"
            loading="lazy"
            animate={{ scale: isHovered ? 1.055 : 1 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="w-full h-full object-cover"
            onError={() => setHasError(true)}
          />
        )}

        {/* Whisper-soft bottom scrim */}
        <div
          className={`pointer-events-none absolute inset-0 bg-gradient-to-t from-black/82 via-black/15 to-transparent transition-opacity duration-400 ${
            isHovered ? 'opacity-95' : 'opacity-70'
          }`}
        />

        {/* Quiet caption emerging softly at bottom */}
        <motion.div
          animate={{ y: isHovered ? 0 : 4 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="absolute bottom-0 inset-x-0 p-5 sm:p-6"
        >
          <p
            className={`font-cinema-display text-white leading-snug drop-shadow-[0_2px_14px_rgba(0,0,0,0.75)] ${
              featured
                ? 'text-xl sm:text-2xl lg:text-[1.75rem] line-clamp-2'
                : 'text-base sm:text-lg line-clamp-2'
            }`}
          >
            {photo.caption || event.title}
          </p>
        </motion.div>
      </div>
    </motion.div>
  );
};
