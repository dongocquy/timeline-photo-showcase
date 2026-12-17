import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Crop,
  Loader2,
  RotateCcw,
  RotateCw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

interface AspectPreset {
  id: string;
  label: string;
  ratio: number | null; // null = original photo aspect ratio
}

const ASPECT_PRESETS: AspectPreset[] = [
  { id: 'original', label: 'Gốc', ratio: null },
  { id: '16:9', label: '16:9', ratio: 16 / 9 },
  { id: '3:2', label: '3:2', ratio: 3 / 2 },
  { id: '4:3', label: '4:3', ratio: 4 / 3 },
  { id: '1:1', label: '1:1', ratio: 1 },
  { id: '4:5', label: '4:5', ratio: 4 / 5 },
];

const MAX_OUTPUT_EDGE = 1920;

export interface ImageCropModalProps {
  imageSrc: string;
  title?: string;
  allowSkipOriginal?: boolean;
  onCancel: () => void;
  onSkipOriginal?: () => void;
  onConfirm: (blob: Blob) => Promise<void> | void;
}

export const ImageCropModal: React.FC<ImageCropModalProps> = ({
  imageSrc,
  title = 'Cắt & căn chỉnh ảnh',
  allowSkipOriginal = false,
  onCancel,
  onSkipOriginal,
  onConfirm,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragStartRef = useRef<{
    pointerX: number;
    pointerY: number;
    startOffsetX: number;
    startOffsetY: number;
  } | null>(null);

  const [stageSize, setStageSize] = useState({ width: 640, height: 440 });
  const [naturalSize, setNaturalSize] = useState({ width: 0, height: 0 });
  const [aspectId, setAspectId] = useState<string>('16:9');
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0); // 0 | 90 | 180 | 270
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [exportError, setExportError] = useState('');

  // Track responsive stage viewport dimensions
  useEffect(() => {
    const updateSize = () => {
      if (!stageRef.current) return;
      const rect = stageRef.current.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize({ width: rect.width, height: rect.height });
      }
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    if (stageRef.current) {
      observer.observe(stageRef.current);
    }
    return () => observer.disconnect();
  }, []);

  // Close on Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !exporting) {
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [exporting, onCancel]);

  // Compute rotated natural dimensions & active crop box
  const geometry = useMemo(() => {
    const isSwapped = rotation % 180 !== 0;
    const rotW = isSwapped ? naturalSize.height : naturalSize.width;
    const rotH = isSwapped ? naturalSize.width : naturalSize.height;

    const padX = Math.min(48, stageSize.width * 0.12);
    const padY = Math.min(48, stageSize.height * 0.12);
    const availW = Math.max(120, stageSize.width - padX * 2);
    const availH = Math.max(120, stageSize.height - padY * 2);

    const preset = ASPECT_PRESETS.find((p) => p.id === aspectId);
    const ratio =
      preset?.ratio ?? (rotW > 0 && rotH > 0 ? rotW / rotH : 16 / 9);

    let cropW = availW;
    let cropH = availW / ratio;
    if (cropH > availH) {
      cropH = availH;
      cropW = availH * ratio;
    }

    const baseScale =
      rotW > 0 && rotH > 0 ? Math.max(cropW / rotW, cropH / rotH) : 1;
    const totalScale = baseScale * zoom;
    const dispW = rotW * totalScale;
    const dispH = rotH * totalScale;

    const maxOffsetX = Math.max(0, (dispW - cropW) / 2);
    const maxOffsetY = Math.max(0, (dispH - cropH) / 2);

    return {
      rotW,
      rotH,
      cropW,
      cropH,
      baseScale,
      totalScale,
      maxOffsetX,
      maxOffsetY,
    };
  }, [naturalSize, rotation, stageSize, aspectId, zoom]);

  const clampOffset = useCallback(
    (nextX: number, nextY: number) => ({
      x: Math.max(-geometry.maxOffsetX, Math.min(geometry.maxOffsetX, nextX)),
      y: Math.max(-geometry.maxOffsetY, Math.min(geometry.maxOffsetY, nextY)),
    }),
    [geometry.maxOffsetX, geometry.maxOffsetY]
  );

  // Re-clamp offset whenever zoom, aspect, rotation, or stage size changes
  useEffect(() => {
    setOffset((prev) => clampOffset(prev.x, prev.y));
  }, [clampOffset]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (naturalSize.width === 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      startOffsetX: offset.x,
      startOffsetY: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.pointerX;
    const dy = e.clientY - dragStartRef.current.pointerY;
    setOffset(
      clampOffset(
        dragStartRef.current.startOffsetX + dx,
        dragStartRef.current.startOffsetY + dy
      )
    );
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartRef.current) {
      dragStartRef.current = null;
      setIsDragging(false);
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Already released
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = -e.deltaY * 0.0015;
    setZoom((prev) => Math.max(1, Math.min(3, Number((prev + delta).toFixed(3)))));
  };

  const handleReset = () => {
    setZoom(1);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
    setExportError('');
  };

  const handleApplyCrop = async () => {
    const img = imgRef.current;
    if (!img || naturalSize.width === 0 || exporting) return;

    setExporting(true);
    setExportError('');
    try {
      const { cropW, cropH, totalScale } = geometry;
      const srcCropW = cropW / totalScale;
      const srcCropH = cropH / totalScale;
      const outRatio = Math.min(
        1,
        MAX_OUTPUT_EDGE / Math.max(srcCropW, srcCropH)
      );

      const outW = Math.max(1, Math.round(srcCropW * outRatio));
      const outH = Math.max(1, Math.round(srcCropH * outRatio));

      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Trình duyệt không hỗ trợ xử lý ảnh Canvas.');
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, outW, outH);

      ctx.translate(
        outW / 2 + (offset.x / totalScale) * outRatio,
        outH / 2 + (offset.y / totalScale) * outRatio
      );
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.scale(outRatio, outRatio);
      ctx.drawImage(
        img,
        -naturalSize.width / 2,
        -naturalSize.height / 2,
        naturalSize.width,
        naturalSize.height
      );

      const blob = await new Promise<Blob>((resolve, reject) => {
        try {
          canvas.toBlob(
            (b) => {
              if (!b) {
                reject(new Error('Không thể xuất ảnh đã cắt.'));
                return;
              }
              resolve(b);
            },
            'image/jpeg',
            0.88
          );
        } catch {
          reject(
            new Error(
              'Máy chủ ảnh ngoài không cho phép cắt trực tiếp (CORS). Hãy tải ảnh từ máy tính để cắt.'
            )
          );
        }
      });

      await onConfirm(blob);
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : 'Không thể cắt ảnh này. Vui lòng thử lại.'
      );
    } finally {
      setExporting(false);
    }
  };

  // Use anonymous CORS for external http(s) URLs so Unsplash & CDN images can be exported cleanly
  const isExternalHttp =
    imageSrc.startsWith('https://') || imageSrc.startsWith('http://');

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[70] bg-black/92 backdrop-blur-2xl flex flex-col select-none"
      >
        {/* Top bar */}
        <div className="px-4 sm:px-6 py-4 border-b border-white/10 flex items-center justify-between gap-3 bg-black/50 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-white shrink-0">
              <Crop className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-white truncate">
                {title}
              </h3>
              <p className="text-[11px] text-zinc-400">
                Kéo để di chuyển khung hình · Cuộn hoặc kéo thanh trượt để phóng to
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={exporting}
            onClick={onCancel}
            aria-label="Đóng trình cắt ảnh"
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Interactive Darkroom Crop Canvas */}
        <div
          ref={stageRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
          className={`relative flex-1 overflow-hidden touch-none flex items-center justify-center bg-zinc-950 ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          {loadError ? (
            <div className="max-w-sm px-5 py-4 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-center space-y-2">
              <p className="text-xs text-rose-200">{loadError}</p>
            </div>
          ) : (
            <>
              {/* Source image positioned & scaled */}
              <img
                ref={imgRef}
                src={imageSrc}
                alt=""
                crossOrigin={isExternalHttp ? 'anonymous' : undefined}
                referrerPolicy="no-referrer"
                draggable={false}
                onLoad={(e) => {
                  const target = e.currentTarget;
                  setNaturalSize({
                    width: target.naturalWidth,
                    height: target.naturalHeight,
                  });
                  setLoadError('');
                }}
                onError={() => {
                  setLoadError(
                    'Không thể tải ảnh vào trình cắt (có thể do máy chủ ảnh chặn truy cập trực tiếp).'
                  );
                }}
                style={{
                  width:
                    naturalSize.width > 0
                      ? `${naturalSize.width * geometry.totalScale}px`
                      : 'auto',
                  height:
                    naturalSize.height > 0
                      ? `${naturalSize.height * geometry.totalScale}px`
                      : 'auto',
                  maxWidth: 'none',
                  maxHeight: 'none',
                  transform: `translate3d(${offset.x}px, ${offset.y}px, 0) rotate(${rotation}deg)`,
                  opacity: naturalSize.width > 0 ? 1 : 0,
                }}
                className="pointer-events-none select-none will-change-transform"
              />

              {/* Translucent dark mask + crisp Apple Photos crop frame */}
              {naturalSize.width > 0 && (
                <div
                  style={{
                    width: `${geometry.cropW}px`,
                    height: `${geometry.cropH}px`,
                    boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.72)',
                  }}
                  className="pointer-events-none absolute border border-white/85 transition-[width,height] duration-150 ease-out"
                >
                  {/* Rule of thirds grid */}
                  <div className="absolute inset-0 grid grid-cols-3 grid-rows-3">
                    <div className="border-r border-b border-white/25" />
                    <div className="border-r border-b border-white/25" />
                    <div className="border-b border-white/25" />
                    <div className="border-r border-b border-white/25" />
                    <div className="border-r border-b border-white/25" />
                    <div className="border-b border-white/25" />
                    <div className="border-r border-white/25" />
                    <div className="border-r border-white/25" />
                    <div />
                  </div>

                  {/* Tactile corner L-brackets */}
                  <span className="absolute -top-[2px] -left-[2px] w-5 h-5 border-t-[3px] border-l-[3px] border-white" />
                  <span className="absolute -top-[2px] -right-[2px] w-5 h-5 border-t-[3px] border-r-[3px] border-white" />
                  <span className="absolute -bottom-[2px] -left-[2px] w-5 h-5 border-b-[3px] border-l-[3px] border-white" />
                  <span className="absolute -bottom-[2px] -right-[2px] w-5 h-5 border-b-[3px] border-r-[3px] border-white" />
                </div>
              )}

              {naturalSize.width === 0 && !loadError && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <Loader2 className="w-6 h-6 text-white/70 animate-spin" />
                </div>
              )}
            </>
          )}
        </div>

        {/* Bottom Controls Dock */}
        <div className="px-4 sm:px-6 py-4 border-t border-white/10 bg-black/80 backdrop-blur-xl space-y-4 shrink-0">
          {exportError && (
            <p className="max-w-xl mx-auto text-xs text-rose-300 bg-rose-500/15 border border-rose-500/30 rounded-xl px-3.5 py-2 text-center">
              {exportError}
            </p>
          )}

          {/* Row 1: Aspect ratio presets + Rotate/Reset */}
          <div className="max-w-2xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.05] border border-white/10 overflow-x-auto">
              {ASPECT_PRESETS.map((preset) => {
                const active = aspectId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setAspectId(preset.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-white text-zinc-950 font-semibold'
                        : 'text-zinc-300 hover:text-white'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setRotation((r) => (r + 90) % 360)}
                title="Xoay 90°"
                className="px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/15 border border-white/10 text-xs text-zinc-200 flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5" /> Xoay
              </button>
              <button
                type="button"
                onClick={handleReset}
                title="Đặt lại"
                className="px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/15 border border-white/10 text-xs text-zinc-200 flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Đặt lại
              </button>
            </div>
          </div>

          {/* Row 2: Zoom slider + Action buttons */}
          <div className="max-w-2xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="w-full sm:w-64 flex items-center gap-2.5">
              <ZoomOut className="w-4 h-4 text-zinc-400 shrink-0" />
              <input
                type="range"
                min={1}
                max={3}
                step={0.02}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                aria-label="Mức phóng to"
                className="flex-1 accent-white cursor-pointer"
              />
              <ZoomIn className="w-4 h-4 text-zinc-400 shrink-0" />
              <span className="font-cinema-mono text-[11px] text-zinc-400 w-9 text-right">
                {zoom.toFixed(1)}x
              </span>
            </div>

            <div className="w-full sm:w-auto flex items-center justify-end gap-2">
              {allowSkipOriginal && onSkipOriginal && (
                <button
                  type="button"
                  disabled={exporting}
                  onClick={onSkipOriginal}
                  className="px-4 py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/15 border border-white/12 text-xs sm:text-sm font-medium text-white transition-colors cursor-pointer disabled:opacity-40 whitespace-nowrap"
                >
                  Dùng ảnh gốc
                </button>
              )}

              <button
                type="button"
                disabled={exporting || naturalSize.width === 0 || Boolean(loadError)}
                onClick={() => void handleApplyCrop()}
                className="px-5 py-2.5 rounded-xl bg-white hover:bg-zinc-200 disabled:opacity-40 text-zinc-950 font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
              >
                {exporting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Check className="w-4 h-4 stroke-[2.5]" />
                )}
                {exporting ? 'Đang lưu ảnh...' : 'Áp dụng cắt'}
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
