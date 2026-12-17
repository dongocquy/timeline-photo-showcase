import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Maximize2, Minimize2, Plus } from 'lucide-react';
import { AdminDrawer } from './components/AdminDrawer';
import { CinemaReelStage } from './components/CinemaReelStage';
import { CoverflowStage3D } from './components/CoverflowStage3D';
import { FullscreenLightbox } from './components/FullscreenLightbox';
import { InteractiveBottomTimeline } from './components/InteractiveBottomTimeline';
import { PhotoCard3D } from './components/PhotoCard3D';
import { INITIAL_EVENTS } from './constants/initialEvents';
import { useFullscreen } from './hooks/useFullscreen';
import { api, ApiError } from './services/api';
import type { AddPhotosPayload, TimelineEvent, ViewMode } from './types/timeline';
import { formatVietnameseDate } from './utils/date';

const sortEventsAscending = (list: TimelineEvent[]): TimelineEvent[] =>
  [...list].sort((a, b) => a.date.localeCompare(b.date));

const VIEW_MODES: { id: ViewMode; label: string }[] = [
  { id: 'cinema', label: 'Ký Ức' },
  { id: 'grid', label: 'Tất Cả' },
  { id: 'carousel', label: '3D' },
];

export default function App() {
  const [events, setEvents] = useState<TimelineEvent[]>(() =>
    sortEventsAscending(INITIAL_EVENTS)
  );
  const [selectedEventId, setSelectedEventId] = useState<string>(() => {
    const initial = sortEventsAscending(INITIAL_EVENTS);
    return initial[initial.length - 1]?.id || '';
  });

  // Admin session Bearer token kept strictly in React memory (never persisted to localStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);

  const [viewMode, setViewMode] = useState<ViewMode>('cinema');
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [slideDirection, setSlideDirection] = useState(1);
  const [hoveredPhotoId, setHoveredPhotoId] = useState<string | null>(null);

  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [noticeBanner, setNoticeBanner] = useState('');

  const { isFullscreen, isChromeVisible, toggleFullscreen } = useFullscreen();

  // Load persisted events from backend API (/api/events -> local JSON in dev, Cloudflare D1 in prod)
  useEffect(() => {
    let cancelled = false;
    api
      .getEvents()
      .then(({ events: remoteEvents }) => {
        if (cancelled || !Array.isArray(remoteEvents) || remoteEvents.length === 0) {
          return;
        }
        const sorted = sortEventsAscending(remoteEvents);
        setEvents(sorted);
        setSelectedEventId((prev) =>
          sorted.some((e) => e.id === prev) ? prev : sorted[sorted.length - 1].id
        );
      })
      .catch(() => {
        // Keep seeded events visible if API is temporarily unavailable
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const currentEvent = useMemo<TimelineEvent>(() => {
    return (
      events.find((e) => e.id === selectedEventId) ||
      events[events.length - 1] ||
      INITIAL_EVENTS[0]
    );
  }, [events, selectedEventId]);

  const currentPhotos = currentEvent?.photos || [];
  const safePhotoIndex =
    currentPhotos.length > 0 ? activePhotoIndex % currentPhotos.length : 0;

  useEffect(() => {
    setActivePhotoIndex(0);
    setSlideDirection(1);
    setHoveredPhotoId(null);
  }, [selectedEventId]);

  const handleSelectPhotoIndex = useCallback((index: number, dir: number = 1) => {
    setSlideDirection(dir);
    setActivePhotoIndex(index);
  }, []);

  // Keyboard shortcuts: Arrow stepping & 'F' to toggle Fullscreen
  useEffect(() => {
    if (isAdminOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFullscreen();
        return;
      }

      if (lightboxIndex !== null || viewMode === 'grid' || currentPhotos.length <= 1) {
        return;
      }

      if (e.key === 'ArrowRight') {
        handleSelectPhotoIndex((safePhotoIndex + 1) % currentPhotos.length, 1);
      } else if (e.key === 'ArrowLeft') {
        handleSelectPhotoIndex(
          (safePhotoIndex - 1 + currentPhotos.length) % currentPhotos.length,
          -1
        );
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    lightboxIndex,
    isAdminOpen,
    viewMode,
    currentPhotos.length,
    safePhotoIndex,
    handleSelectPhotoIndex,
    toggleFullscreen,
  ]);

  const handleApiError = (err: unknown): never => {
    if (err instanceof ApiError && err.status === 401) {
      setAuthToken(null);
    }
    throw err;
  };

  const handleAddPhotosToEvent = async (payload: AddPhotosPayload) => {
    if (!authToken) {
      throw new ApiError('Vui lòng xác thực OTP trước khi lưu ảnh.', 401);
    }
    try {
      const { events: updated, targetEventId } = await api.addPhotosToEvent(
        payload,
        authToken
      );
      const sorted = sortEventsAscending(updated);
      setEvents(sorted);
      setSelectedEventId(targetEventId);
      setNoticeBanner('');
    } catch (err) {
      handleApiError(err);
    }
  };

  const handleUpdatePhotoUrl = async (
    eventId: string,
    photoId: string,
    newUrl: string
  ) => {
    if (!authToken) {
      throw new ApiError('Vui lòng xác thực OTP trước khi chỉnh sửa ảnh.', 401);
    }
    try {
      const { events: updated } = await api.updatePhotoUrl(
        eventId,
        photoId,
        newUrl,
        authToken
      );
      setEvents(sortEventsAscending(updated));
      setNoticeBanner('');
    } catch (err) {
      handleApiError(err);
    }
  };

  const handleDeletePhoto = async (eventId: string, photoId: string) => {
    if (!authToken) return;
    try {
      const { events: updated } = await api.deletePhoto(
        eventId,
        photoId,
        authToken
      );
      const sorted = sortEventsAscending(updated);
      setEvents(sorted);
      if (!sorted.some((e) => e.id === selectedEventId)) {
        setSelectedEventId(sorted[sorted.length - 1]?.id || '');
      } else if (eventId === currentEvent.id) {
        const remainingCount =
          sorted.find((e) => e.id === eventId)?.photos.length ?? 1;
        setActivePhotoIndex((prev) =>
          Math.min(prev, Math.max(0, remainingCount - 1))
        );
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setAuthToken(null);
      } else if (err instanceof Error) {
        setNoticeBanner(err.message);
      }
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    if (!authToken || events.length <= 1) return;
    try {
      const { events: updated } = await api.deleteEvent(eventId, authToken);
      const sorted = sortEventsAscending(updated);
      setEvents(sorted);
      if (selectedEventId === eventId) {
        setSelectedEventId(sorted[sorted.length - 1]?.id || '');
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setAuthToken(null);
      } else if (err instanceof Error) {
        setNoticeBanner(err.message);
      }
    }
  };

  const handleResetDefault = async () => {
    if (!authToken) return;
    try {
      const { events: updated } = await api.resetEvents(authToken);
      const sorted = sortEventsAscending(updated);
      setEvents(sorted);
      setSelectedEventId(sorted[sorted.length - 1]?.id || '');
      setNoticeBanner('');
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setAuthToken(null);
      } else if (err instanceof Error) {
        setNoticeBanner(err.message);
      }
    }
  };

  // Subtle ambient photo glow for Grid and 3D modes
  const ambientPhoto = useMemo(() => {
    if (hoveredPhotoId) {
      const hovered = currentPhotos.find((p) => p.id === hoveredPhotoId);
      if (hovered) return hovered;
    }
    return currentPhotos[safePhotoIndex] || currentPhotos[0];
  }, [hoveredPhotoId, currentPhotos, safePhotoIndex]);

  return (
    <div className="min-h-screen bg-black text-zinc-100 relative overflow-x-hidden selection:bg-white selection:text-black">
      {/* Live ambient photo glow behind Grid & 3D modes */}
      {viewMode !== 'cinema' && (
        <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
          <AnimatePresence mode="sync">
            {ambientPhoto && (
              <motion.img
                key={`ambient-${ambientPhoto.id}`}
                src={ambientPhoto.url}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.24 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.9 }}
                className="absolute inset-0 w-full h-full object-cover blur-[80px] scale-110 saturate-150"
              />
            )}
          </AnimatePresence>
          <div className="absolute inset-0 bg-black/68" />
        </div>
      )}

      {/* Whisper-quiet iOS / visionOS Floating Top Bar (auto-hides gracefully in Fullscreen) */}
      <motion.header
        animate={{
          opacity: isChromeVisible || isAdminOpen ? 1 : 0,
          y: isChromeVisible || isAdminOpen ? 0 : -16,
        }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="fixed top-0 inset-x-0 z-30 pointer-events-none"
      >
        <div className="max-w-[1680px] mx-auto px-4 sm:px-8 pt-4 sm:pt-5 flex items-center justify-between gap-4">
          {/* Zone 1: Clean single-line wordmark */}
          <a
            href="#stage"
            onClick={(e) => {
              e.preventDefault();
              setViewMode('cinema');
            }}
            className="pointer-events-auto text-sm sm:text-base font-semibold tracking-tight text-white/90 hover:text-white transition-colors drop-shadow whitespace-nowrap shrink-0"
          >
            Timeline Showcase
          </a>

          {/* Zone 2: Single sleek iOS frosted glass mode switcher */}
          <nav
            aria-label="Chế độ xem"
            className="pointer-events-auto inline-flex items-center p-1 rounded-full ios-glass"
          >
            {VIEW_MODES.map((item) => {
              const active = viewMode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setViewMode(item.id)}
                  className={`relative px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-medium transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-zinc-950 font-semibold'
                      : 'text-white/75 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="ios-mode-thumb"
                      transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                      className="absolute inset-0 rounded-full bg-white shadow-sm -z-10"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Minimal floating glass actions (Fullscreen + Admin) */}
          <div className="pointer-events-auto flex items-center gap-2 shrink-0">
            <button
              type="button"
              title={
                isFullscreen ? 'Thoát toàn màn hình (Esc)' : 'Toàn màn hình (F)'
              }
              aria-label={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
              onClick={toggleFullscreen}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full ios-glass flex items-center justify-center text-white/90 hover:text-white hover:scale-105 active:scale-95 transition-all cursor-pointer"
            >
              {isFullscreen ? (
                <Minimize2 className="w-4 h-4" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              title="Quản trị ảnh"
              aria-label="Quản trị ảnh"
              onClick={() => setIsAdminOpen(true)}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full ios-glass flex items-center justify-center text-white/90 hover:text-white hover:scale-105 active:scale-95 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>

        {noticeBanner && (
          <div className="max-w-lg mx-auto mt-3 px-4">
            <div className="pointer-events-auto px-4 py-2 rounded-full ios-glass text-amber-200 text-xs text-center">
              {noticeBanner}
            </div>
          </div>
        )}
      </motion.header>

      {/* Main Content Stage */}
      <main id="stage" className="relative z-10 w-full">
        <AnimatePresence mode="wait">
          {viewMode === 'cinema' && (
            <motion.div
              key={`cinema-${currentEvent.id}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            >
              <CinemaReelStage
                event={currentEvent}
                photos={currentPhotos}
                activeIndex={safePhotoIndex}
                direction={slideDirection}
                onSelectIndex={handleSelectPhotoIndex}
                onOpenLightbox={(idx) => setLightboxIndex(idx)}
              />
            </motion.div>
          )}

          {viewMode === 'grid' && (
            <motion.div
              key={`grid-${currentEvent.id}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-[1640px] mx-auto px-4 sm:px-8 lg:px-10 pt-24 pb-28 space-y-6"
            >
              {/* Quiet editorial heading */}
              <div className="space-y-1 max-w-3xl">
                <p className="text-xs sm:text-[13px] text-white/60">
                  {formatVietnameseDate(currentEvent.date)}
                  <span className="mx-2 text-white/30">·</span>
                  <span>{currentEvent.location}</span>
                </p>
                <h1 className="font-cinema-display text-2xl sm:text-4xl font-semibold text-white leading-tight">
                  {currentEvent.title}
                </h1>
              </div>

              {/* Airy Apple Photos Bento Grid */}
              <div
                className={`grid gap-4 sm:gap-5 ${
                  currentPhotos.length === 1
                    ? 'grid-cols-1'
                    : currentPhotos.length === 2
                      ? 'grid-cols-1 lg:grid-cols-2'
                      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 auto-rows-[minmax(250px,1fr)]'
                }`}
              >
                {currentPhotos.map((photo, idx) => (
                  <PhotoCard3D
                    key={photo.id}
                    photo={photo}
                    event={currentEvent}
                    index={idx}
                    featured={idx === 0 && currentPhotos.length >= 3}
                    isHovered={hoveredPhotoId === photo.id}
                    anyHovered={hoveredPhotoId !== null}
                    onHoverStart={() => setHoveredPhotoId(photo.id)}
                    onHoverEnd={() => setHoveredPhotoId(null)}
                    onClick={() => setLightboxIndex(idx)}
                  />
                ))}
              </div>
            </motion.div>
          )}

          {viewMode === 'carousel' && (
            <motion.div
              key={`carousel-${currentEvent.id}`}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            >
              <CoverflowStage3D
                event={currentEvent}
                photos={currentPhotos}
                activeIndex={safePhotoIndex}
                onSelectIndex={handleSelectPhotoIndex}
                onOpenLightbox={(idx) => setLightboxIndex(idx)}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Airy iPhone-Style Floating Bottom Timeline Pill (auto-hides gracefully in Fullscreen) */}
      <motion.div
        animate={{
          opacity: isChromeVisible || isAdminOpen ? 1 : 0,
          y: isChromeVisible || isAdminOpen ? 0 : 20,
        }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className={isChromeVisible || isAdminOpen ? '' : 'pointer-events-none'}
      >
        <InteractiveBottomTimeline
          events={events}
          selectedEventId={currentEvent.id}
          onSelectEvent={(id) => setSelectedEventId(id)}
        />
      </motion.div>

      {/* Fullscreen Swipeable Lightbox */}
      <AnimatePresence>
        {lightboxIndex !== null && (
          <FullscreenLightbox
            photos={currentPhotos}
            event={currentEvent}
            initialIndex={lightboxIndex}
            isFullscreen={isFullscreen}
            onToggleFullscreen={toggleFullscreen}
            onClose={() => setLightboxIndex(null)}
          />
        )}
      </AnimatePresence>

      {/* Authenticator-Protected Admin Drawer */}
      <AdminDrawer
        isOpen={isAdminOpen}
        onClose={() => setIsAdminOpen(false)}
        events={events}
        authToken={authToken}
        onAuthTokenChange={setAuthToken}
        onAddPhotosToEvent={handleAddPhotosToEvent}
        onUpdatePhotoUrl={handleUpdatePhotoUrl}
        onDeletePhoto={handleDeletePhoto}
        onDeleteEvent={handleDeleteEvent}
        onResetDefault={handleResetDefault}
      />
    </div>
  );
}
