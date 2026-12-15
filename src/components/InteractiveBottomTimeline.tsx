import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import type { TimelineEvent } from '../types/timeline';
import { formatShortDate, formatVietnameseDate } from '../utils/date';
import { MagneticButton } from './MagneticButton';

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
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const selectedIndex = useMemo(
    () => Math.max(0, events.findIndex((e) => e.id === selectedEventId)),
    [events, selectedEventId]
  );

  const selectByPointerClientX = useCallback(
    (clientX: number) => {
      if (!trackRef.current || events.length === 0) return;
      const rect = trackRef.current.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const targetIdx = Math.round(ratio * (events.length - 1));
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

  const progressPercent =
    events.length > 1 ? (selectedIndex / (events.length - 1)) * 100 : 100;

  const activeEvent = events[selectedIndex] || events[0];
  const accent = activeEvent?.themeColor || '#38bdf8';

  return (
    <div
      onWheel={handleWheel}
      className="fixed bottom-4 inset-x-0 z-40 px-3 sm:px-6 pointer-events-none flex justify-center"
    >
      <motion.div
        initial={{ y: 80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 220, damping: 24, delay: 0.15 }}
        className="pointer-events-auto w-full max-w-5xl rounded-3xl bg-slate-900/80 backdrop-blur-2xl border border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.85)] px-4 sm:px-7 py-3.5"
      >
        {/* Top row: Label & Quick navigation */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Clock className="w-3.5 h-3.5 shrink-0" style={{ color: accent }} />
            <span className="font-medium text-slate-300">Dòng Thời Gian Sự Kiện</span>
            <span className="hidden sm:inline text-slate-500">
              (Kéo thanh trượt hoặc rê chuột vào các mốc ngày)
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <MagneticButton
              title="Mốc sự kiện trước đó"
              disabled={selectedIndex <= 0}
              onClick={() =>
                selectedIndex > 0 && onSelectEvent(events[selectedIndex - 1].id)
              }
              className="p-1.5 rounded-xl bg-white/5 hover:bg-white/15 disabled:opacity-30 text-slate-200 border border-white/10 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" />
            </MagneticButton>

            <span
              className="px-2.5 py-1 rounded-lg text-xs font-bold tracking-wide border"
              style={{
                color: accent,
                borderColor: `${accent}55`,
                backgroundColor: `${accent}18`,
              }}
            >
              {selectedIndex + 1} / {events.length} mốc
            </span>

            <MagneticButton
              title="Mốc sự kiện tiếp theo"
              disabled={selectedIndex >= events.length - 1}
              onClick={() =>
                selectedIndex < events.length - 1 &&
                onSelectEvent(events[selectedIndex + 1].id)
              }
              className="p-1.5 rounded-xl bg-white/5 hover:bg-white/15 disabled:opacity-30 text-slate-200 border border-white/10 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronRight className="w-4 h-4" />
            </MagneticButton>
          </div>
        </div>

        {/* Interactive Scrubber Track */}
        <div className="relative pt-2 pb-1 px-3 sm:px-6 select-none">
          <div
            ref={trackRef}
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
            className="relative h-10 flex items-center cursor-pointer"
          >
            {/* Background track rail */}
            <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden relative">
              <motion.div
                className="h-full rounded-full"
                animate={{ width: `${progressPercent}%` }}
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                style={{
                  background: `linear-gradient(90deg, #38bdf8, ${accent})`,
                  boxShadow: `0 0 14px ${accent}`,
                }}
              />
            </div>

            {/* macOS Dock style date nodes */}
            <div
              className={`absolute inset-x-0 flex items-center ${
                events.length === 1 ? 'justify-center' : 'justify-between'
              }`}
            >
              {events.map((evt, idx) => {
                const isSelected = evt.id === selectedEventId;
                const isHovered = hoveredIdx === idx;
                const distance =
                  hoveredIdx !== null ? Math.abs(hoveredIdx - idx) : 99;

                const dockScale = isHovered
                  ? 1.55
                  : distance === 1
                    ? 1.25
                    : isSelected
                      ? 1.3
                      : 1;

                const nodeColor = evt.themeColor || '#38bdf8';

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
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectEvent(evt.id);
                    }}
                    className="relative flex flex-col items-center group"
                  >
                    {/* Preview Tooltip on hover */}
                    <AnimatePresence>
                      {isHovered && (
                        <motion.div
                          initial={{ opacity: 0, y: 12, scale: 0.85 }}
                          animate={{ opacity: 1, y: -14, scale: 1 }}
                          exit={{ opacity: 0, y: 8, scale: 0.85 }}
                          transition={{ type: 'spring', stiffness: 380, damping: 24 }}
                          className={`absolute bottom-full mb-2 ${tooltipAlignClass} w-52 rounded-2xl bg-slate-900/95 backdrop-blur-xl border border-white/20 p-2 shadow-2xl pointer-events-none z-50`}
                          style={{
                            boxShadow: `0 16px 35px rgba(0,0,0,0.85), 0 0 20px ${nodeColor}55`,
                          }}
                        >
                          {evt.photos[0] && (
                            <div className="w-full h-24 rounded-xl overflow-hidden mb-2 relative">
                              <img
                                src={evt.photos[0].url}
                                alt={evt.title}
                                className="w-full h-full object-cover"
                              />
                              <span className="absolute bottom-1.5 right-1.5 px-2 py-0.5 rounded-md bg-black/75 text-[10px] font-bold text-white">
                                {evt.photos.length} ảnh
                              </span>
                            </div>
                          )}
                          <p
                            className="text-[11px] font-bold"
                            style={{ color: nodeColor }}
                          >
                            {formatVietnameseDate(evt.date)}
                          </p>
                          <p className="text-xs font-semibold text-white line-clamp-1">
                            {evt.title}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Active pulse ring */}
                    {isSelected && (
                      <motion.span
                        layoutId="timeline-active-ring"
                        className="absolute w-7 h-7 rounded-full animate-ping opacity-35"
                        style={{ backgroundColor: nodeColor }}
                      />
                    )}

                    {/* Physical node button */}
                    <motion.button
                      type="button"
                      animate={{
                        scale: dockScale,
                        y: isHovered ? -5 : 0,
                      }}
                      transition={{ type: 'spring', stiffness: 360, damping: 20 }}
                      className="relative z-10 w-4 h-4 rounded-full border-2 border-slate-950 transition-colors cursor-pointer"
                      style={{
                        backgroundColor:
                          isSelected || isHovered ? nodeColor : '#64748b',
                        boxShadow:
                          isSelected || isHovered
                            ? `0 0 16px ${nodeColor}`
                            : 'none',
                      }}
                      aria-label={evt.title}
                    />

                    {/* Date label beneath node */}
                    <span
                      className={`mt-2 text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-all ${
                        isSelected
                          ? 'text-white scale-105'
                          : isHovered
                            ? 'text-slate-200'
                            : 'text-slate-400 hidden sm:block'
                      }`}
                      style={{
                        color: isSelected ? nodeColor : undefined,
                      }}
                    >
                      {formatShortDate(evt.date)}
                      {idx === events.length - 1 && (
                        <span className="ml-1.5 px-1.5 py-0.5 rounded bg-white/10 text-[9px] uppercase tracking-wider text-amber-300">
                          Mới nhất
                        </span>
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
