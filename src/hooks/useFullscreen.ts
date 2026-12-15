import { useCallback, useEffect, useRef, useState } from 'react';

interface WebkitDocument extends Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

interface WebkitElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

const getNativeFullscreenElement = (): Element | null => {
  const doc = document as WebkitDocument;
  return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
};

export const useFullscreen = () => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isChromeVisible, setIsChromeVisible] = useState(true);
  const hideTimerRef = useRef<number | null>(null);

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const scheduleAutoHide = useCallback(() => {
    clearHideTimer();
    setIsChromeVisible(true);
    hideTimerRef.current = window.setTimeout(() => {
      setIsChromeVisible(false);
    }, 2600);
  }, [clearHideTimer]);

  const enterFullscreen = useCallback(async () => {
    const el = document.documentElement as WebkitElement;
    try {
      if (el.requestFullscreen) {
        await el.requestFullscreen();
      } else if (el.webkitRequestFullscreen) {
        await el.webkitRequestFullscreen();
      }
    } catch {
      // Fallback gracefully to immersive viewport presentation mode if iframe restricts native fullscreen
    }
    setIsFullscreen(true);
  }, []);

  const exitFullscreen = useCallback(async () => {
    const doc = document as WebkitDocument;
    try {
      if (getNativeFullscreenElement()) {
        if (doc.exitFullscreen) {
          await doc.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
      }
    } catch {
      // Ignore exit errors
    }
    setIsFullscreen(false);
    setIsChromeVisible(true);
    clearHideTimer();
  }, [clearHideTimer]);

  const toggleFullscreen = useCallback(() => {
    if (isFullscreen) {
      void exitFullscreen();
    } else {
      void enterFullscreen();
    }
  }, [isFullscreen, enterFullscreen, exitFullscreen]);

  // Sync with native browser Escape / fullscreen exit events
  useEffect(() => {
    const handleNativeChange = () => {
      const active = Boolean(getNativeFullscreenElement());
      setIsFullscreen(active);
      if (!active) {
        setIsChromeVisible(true);
        clearHideTimer();
      }
    };

    document.addEventListener('fullscreenchange', handleNativeChange);
    document.addEventListener('webkitfullscreenchange', handleNativeChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleNativeChange);
      document.removeEventListener('webkitfullscreenchange', handleNativeChange);
    };
  }, [clearHideTimer]);

  // Auto-hide floating chrome after idle while in fullscreen, and exit fallback mode on Escape
  useEffect(() => {
    if (!isFullscreen) {
      setIsChromeVisible(true);
      clearHideTimer();
      return;
    }

    scheduleAutoHide();

    const handleActivity = () => {
      scheduleAutoHide();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !getNativeFullscreenElement()) {
        void exitFullscreen();
      } else {
        scheduleAutoHide();
      }
    };

    window.addEventListener('mousemove', handleActivity, { passive: true });
    window.addEventListener('touchstart', handleActivity, { passive: true });
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearHideTimer();
      window.removeEventListener('mousemove', handleActivity);
      window.removeEventListener('touchstart', handleActivity);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFullscreen, scheduleAutoHide, clearHideTimer, exitFullscreen]);

  return {
    isFullscreen,
    isChromeVisible,
    toggleFullscreen,
    exitFullscreen,
  };
};
