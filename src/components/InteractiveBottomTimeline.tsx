import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { TimelineEvent } from '../types/timeline';
import { formatShortDate, formatVietnameseDate } from '../utils/date';

interface InteractiveBottomTimelineProps {
  events: TimelineEvent[];
  selectedEventId: string;
  onSelectEvent: (eventId: string) => void;
}

export const InteractiveBottomTimeline: React.FC<InteractiveBottomTimelineProps> = ({
  events,
  selectedEventId,
  onSelectEvent,
}) => {
  const pillRef = useRef<HTMLDivElement | null>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const selectedIndex = useMemo(
    () => Math.max(0, events.findIndex((e) => e.id === selectedEventId)),
    [events, selectedEventId]
  );

  const selectByPointerClientX = useCallback(
    (clientX: number) => {
      if (!pillRef.current || events.length === 0) return;
      const rect = pillRef.current.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const targetIdx = Math.min(
        events.length - 1,
        Math.floor(ratio * events.length)
      );
      if (events[targetIdx] && events[targetIdx].id !== selectedEventId) {
        onSelectEvent(events[targetIdx].id);
      }
    },
    [events, selectedEventId, onSelectEvent]
  );

  useEffect(() => {
    if (!isDragging) return;
    const handleMouseMove = (e: MouseEvent) => {
      selectByPointerClientX(e.clientX);
    };
    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) {
        selectByPointerClientX(e.touches[0].clientX);
      }
    };
    const handleUp = () => setIsDragging(false);

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleUp);
    window.addEventListener('touchmove', handleTouchMove);
    window.addEventListener('touchend', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleUp);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleUp);
    };
  }, [isDragging, selectByPointerClientX]);

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (events.length <= 1) return;
    const delta = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (delta > 15 && selectedIndex < events.length - 1) {
      onSelectEvent(events[selectedIndex + 1].id);
    } else if (delta < -15 && selectedIndex > 0) {
      onSelectEvent(events[selectedIndex - 1].id);
    }
  };

  return (
    <div
      onWheel={handleWheel}
      className="fixed bottom-5 inset-x-0 z-40 px-4 pointer-events-none flex justify-center"
    >
      {/* iPhone Photos style floating frosted glass scrubber capsule */}
      <motion.div
        ref={pillRef}
        initial={{ y: 36, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        onMouseDown={(e) => {
          setIsDragging(true);
          selectByPointerClientX(e.clientX);
        }}
        onTouchStart={(e) => {
          setIsDragging(true);
          if (e.touches[0]) {
            selectByPointerClientX(e.touches[0].clientX);
          }
        }}
        className="pointer-events-auto inline-flex items-center gap-0.5 p-1.5 rounded-full ios-glass max-w-full select-none cursor-grab active:cursor-grabbing"
      >
        {events.map((evt, idx) => {
          const isSelected = evt.id === selectedEventId;
          const isHovered = hoveredIdx === idx;
          const tooltipAlignClass =
            events.length === 1
              ? 'left-1/2 -translate-x-1/2'
              : idx === 0
                ? 'left-0'
                : idx === events.length - 1
                  ? 'right-0'
                  : 'left-1/2 -translate-x-1/2';

          return (
            <div
              key={evt.id}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="relative"
            >
              {/* Graceful floating thumbnail preview on hover */}
              <AnimatePresence>
                {isHovered && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.92 }}
                    animate={{ opacity: 1, y: -12, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.92 }}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    className={`hidden sm:block absolute bottom-full mb-2 ${tooltipAlignClass} w-52 rounded-2xl ios-glass p-2 pointer-events-none z-50`}
                  >
                    {evt.photos[0] && (
                      <div className="w-full h-28 rounded-xl overflow-hidden mb-2">
                        <img
                          src={evt.photos[0].url}
                          alt={evt.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <p className="text-[11px] font-medium text-white/60 px-1">
                      {formatVietnameseDate(evt.date)} · {evt.photos.length} ảnh
                    </p>
                    <p className="text-xs font-medium text-white line-clamp-1 px-1 mt-0.5">
                      {evt.title}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectEvent(evt.id);
                }}
                className={`relative px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-medium transition-colors duration-200 whitespace-nowrap cursor-pointer ${
                  isSelected
                    ? 'text-zinc-950 font-semibold'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                {isSelected && (
                  <motion.span
                    layoutId="ios-timeline-active-pill"
                    transition={{
                      type: 'spring',
                      stiffness: 340,
                      damping: 30,
                    }}
                    className="absolute inset-0 rounded-full bg-white shadow-sm -z-10"
                  />
                )}
                <span className="relative z-10">{formatShortDate(evt.date)}</span>
              </button>
            </div>
          );
        })}
      </motion.div>
    </div>
  );
};
