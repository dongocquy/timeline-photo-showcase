import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';
import {
  Calendar,
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  X,
  Play,
  Pause,
  ShieldCheck,
  Sparkles,
  Image as ImageIcon,
  Upload,
  Link as LinkIcon,
  RotateCcw,
  Layers,
  Grid,
  MapPin,
  Clock,
  Check,
  FolderPlus,
  Eye,
} from 'lucide-react';

// ============================================================================
// 1. DỮ LIỆU MẪU KHỞI TẠO (NĂM 2026 - CÁC MỐC SỰ KIỆN TIÊU BIỂU)
// ============================================================================
const INITIAL_EVENTS = [
  {
    id: 'evt-2026-01-15',
    date: '2026-01-15',
    title: 'Lễ Khởi Động Dự Án Chiến Lược 2026',
    location: 'Trung Tâm Hội Nghị Quốc Gia, Hà Nội',
    themeColor: '#38bdf8', // Sky Blue
    photos: [
      {
        id: 'p-101',
        url: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1400&q=85',
        caption: 'Toàn cảnh hội trường lễ ra quân đầu năm với hơn 500 thành viên',
      },
      {
        id: 'p-102',
        url: 'https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=1400&q=85',
        caption: 'Ban lãnh đạo công bố tầm nhìn công nghệ và mục tiêu tăng trưởng',
      },
      {
        id: 'p-103',
        url: 'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1400&q=85',
        caption: 'Các trưởng nhóm ký cam kết hoàn thành lộ trình chuyển đổi số',
      },
      {
        id: 'p-104',
        url: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1400&q=85',
        caption: 'Phiên thảo luận chuyên sâu giữa các khối kỹ thuật và vận hành',
      },
    ],
  },
  {
    id: 'evt-2026-04-22',
    date: '2026-04-22',
    title: 'Hội Nghị Công Nghệ AI & Chuyển Đổi Số',
    location: 'Gem Center, TP. Hồ Chí Minh',
    themeColor: '#a855f7', // Purple Neon
    photos: [
      {
        id: 'p-201',
        url: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1400&q=85',
        caption: 'Sân khấu chính trình diễn giải pháp Trí tuệ nhân tạo thế hệ mới',
      },
      {
        id: 'p-202',
        url: 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=1400&q=85',
        caption: 'Khu vực trải nghiệm tương tác thực tế ảo và tự động hóa thông minh',
      },
      {
        id: 'p-203',
        url: 'https://images.unsplash.com/photo-1591115765373-5207764f72e7?auto=format&fit=crop&w=1400&q=85',
        caption: 'Tọa đàm cùng các chuyên gia đầu ngành về bảo mật dữ liệu lớn',
      },
      {
        id: 'p-204',
        url: 'https://images.unsplash.com/photo-1551818255-e6e10975bc17?auto=format&fit=crop&w=1400&q=85',
        caption: 'Giao lưu kết nối đối tác công nghệ chiến lược khu vực Đông Nam Á',
      },
    ],
  },
  {
    id: 'evt-2026-08-10',
    date: '2026-08-10',
    title: 'Hành Trình Kết Nối & Team Building Mùa Hè',
    location: 'Vinpearl Resort & Spa, Đà Nẵng',
    themeColor: '#10b981', // Emerald
    photos: [
      {
        id: 'p-301',
        url: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1400&q=85',
        caption: 'Tinh thần đồng đội bùng nổ trong chuỗi thử thách sáng tạo',
      },
      {
        id: 'p-302',
        url: 'https://images.unsplash.com/photo-1528605248644-14dd04022da1?auto=format&fit=crop&w=1400&q=85',
        caption: 'Khoảnh khắc gắn kết và chia sẻ năng lượng tích cực của đại gia đình',
      },
      {
        id: 'p-303',
        url: 'https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=1400&q=85',
        caption: 'Đêm lửa trại bên bờ biển với những giai điệu đầy cảm xúc',
      },
    ],
  },
  {
    id: 'evt-2026-11-28',
    date: '2026-11-28',
    title: 'Lễ Kỷ Niệm 23 Năm Thành Lập & Gala Dinner',
    location: 'JW Marriott Hotel, Hà Nội',
    themeColor: '#f59e0b', // Amber Gold
    photos: [
      {
        id: 'p-401',
        url: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1400&q=85',
        caption: 'Không gian Gala Dinner sang trọng chào mừng cột mốc 23 năm phát triển',
      },
      {
        id: 'p-402',
        url: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1400&q=85',
        caption: 'Màn trình diễn ánh sáng nghệ thuật mở màn đêm hội tri ân',
      },
      {
        id: 'p-403',
        url: 'https://images.unsplash.com/photo-1531058020387-3be344556be6?auto=format&fit=crop&w=1400&q=85',
        caption: 'Vinh danh các cá nhân và tập thể xuất sắc cống hiến trong năm 2026',
      },
      {
        id: 'p-404',
        url: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=1400&q=85',
        caption: 'Khoảnh khắc nâng ly chúc mừng hành trình vươn tầm quốc tế',
      },
      {
        id: 'p-405',
        url: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1400&q=85',
        caption: 'Bữa tiệc âm nhạc sôi động khép lại một năm rực rỡ thành công',
      },
    ],
  },
];

// Kho ảnh mẫu nhanh trong trang Admin để người dùng 1-click thêm ngay
const QUICK_SAMPLE_PHOTOS = [
  {
    url: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1400&q=85',
    caption: 'Không gian làm việc sáng tạo và đổi mới công nghệ',
  },
  {
    url: 'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&w=1400&q=85',
    caption: 'Lễ ký kết hợp tác chiến lược toàn diện',
  },
  {
    url: 'https://images.unsplash.com/photo-1560439514-4e9645039924?auto=format&fit=crop&w=1400&q=85',
    caption: 'Diễn giả chia sẻ tầm nhìn tại diễn đàn lãnh đạo',
  },
  {
    url: 'https://images.unsplash.com/photo-1519671482749-fd09be7ccebf?auto=format&fit=crop&w=1400&q=85',
    caption: 'Khoảnh khắc chúc mừng thành công rực rỡ của đội ngũ',
  },
];

const THEME_PALETTE = ['#38bdf8', '#a855f7', '#10b981', '#f59e0b', '#f43f5e', '#06b6d4'];
const STORAGE_KEY = 'timeline_photo_showcase_v1';

// Định dạng ngày hiển thị đẹp tiếng Việt
const formatVietnameseDate = (dateStr) => {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
};

const formatShortDate = (dateStr) => {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-');
  return `${d} Th${parseInt(m, 10)}, ${y}`;
};

// ============================================================================
// 2. CÁC COMPONENT HIỆU ỨNG VẬT LÝ CHUYÊN BIỆT (MAGNETIC, 3D TILT, TACTILE)
// ============================================================================

/**
 * Nút bấm Nam Châm (Magnetic Button) - Hút nhẹ về phía con trỏ chuột
 */
const MagneticButton = ({ children, onClick, className = '', title = '', disabled = false }) => {
  const ref = useRef(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const springX = useSpring(x, { stiffness: 250, damping: 18 });
  const springY = useSpring(y, { stiffness: 250, damping: 18 });

  const handleMouseMove = (e) => {
    if (disabled || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    x.set((e.clientX - centerX) * 0.28);
    y.set((e.clientY - centerY) * 0.28);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.button
      ref={ref}
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ x: springX, y: springY }}
      whileHover={{ scale: disabled ? 1 : 1.07 }}
      whileTap={{ scale: disabled ? 1 : 0.93 }}
      className={className}
    >
      {children}
    </motion.button>
  );
};

/**
 * Thẻ Ảnh 3D Tương Tác Mạnh (PhotoCard3D)
 * - Khi hover vào: Phóng to vượt trội, nâng cao trục Z, nghiêng 3D theo chuột, phát sáng viền rực rỡ.
 * - Khi một thẻ khác đang được hover: Tự động thu nhỏ nhẹ, giảm sáng và làm mờ nhẹ để nhường sân khấu.
 */
const PhotoCard3D = ({
  photo,
  event,
  index,
  isHovered,
  anyHovered,
  onHoverStart,
  onHoverEnd,
  onClick,
  viewMode,
  isCenterInCarousel = false,
}) => {
  const cardRef = useRef(null);

  // Giá trị xoay 3D theo tọa độ chuột trên thẻ
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [10, -10]), {
    stiffness: 260,
    damping: 22,
  });
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-10, 10]), {
    stiffness: 260,
    damping: 22,
  });

  // Vị trí đốm sáng phản chiếu trên bề mặt ảnh
  const [glarePos, setGlarePos] = useState({ x: 50, y: 50 });

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const normX = (e.clientX - rect.left) / rect.width - 0.5;
    const normY = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(normX);
    mouseY.set(normY);
    setGlarePos({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    });
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
    onHoverEnd();
  };

  // Trạng thái làm mờ & thu nhỏ các thẻ không được chỉ chuột vào
  const isDimmed = anyHovered && !isHovered;
  const accent = event.themeColor || '#38bdf8';

  return (
    <motion.div
      ref={cardRef}
      layout
      initial={{ opacity: 0, y: 35, scale: 0.92 }}
      animate={{
        opacity: isDimmed ? 0.42 : 1,
        y: isHovered ? -14 : 0,
        scale: isHovered
          ? viewMode === 'carousel'
            ? 1.13
            : 1.09
          : isDimmed
          ? 0.94
          : 1,
        filter: isDimmed ? 'blur(1.5px) brightness(0.75)' : 'blur(0px) brightness(1)',
      }}
      exit={{ opacity: 0, scale: 0.85, y: 20 }}
      transition={{
        type: 'spring',
        stiffness: 290,
        damping: 24,
        mass: 0.85,
      }}
      style={{
        rotateX: isHovered ? rotateX : 0,
        rotateY: isHovered ? rotateY : 0,
        transformPerspective: 1100,
        transformStyle: 'preserve-3d',
        zIndex: isHovered ? 40 : isCenterInCarousel ? 20 : 10,
        boxShadow: isHovered
          ? `0 28px 65px -12px rgba(0,0,0,0.85), 0 0 38px -4px ${accent}99, inset 0 0 0 2px ${accent}`
          : '0 14px 32px -10px rgba(0,0,0,0.65), inset 0 0 0 1px rgba(255,255,255,0.1)',
      }}
      onMouseEnter={onHoverStart}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      className="group relative cursor-pointer rounded-2xl overflow-hidden bg-slate-900/90 select-none will-change-transform"
    >
      {/* Khung tỷ lệ ảnh */}
      <div
        className={`relative w-full overflow-hidden ${
          viewMode === 'carousel'
            ? 'h-[310px] sm:h-[370px] md:h-[420px]'
            : 'aspect-[4/3]'
        }`}
      >
        <motion.img
          src={photo.url}
          alt={photo.caption || event.title}
          loading="lazy"
          animate={{ scale: isHovered ? 1.08 : 1 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="w-full h-full object-cover"
          onError={(e) => {
            e.currentTarget.src =
              'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80';
          }}
        />

        {/* Lớp phủ ánh sáng phản chiếu (Glare) đi theo con trỏ chuột khi hover */}
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: isHovered ? 0.45 : 0,
            background: `radial-gradient(circle 240px at ${glarePos.x}% ${glarePos.y}%, rgba(255,255,255,0.45), transparent 80%)`,
          }}
        />

        {/* Lớp phủ Gradient tối phía dưới để chữ luôn sắc nét */}
        <div
          className={`absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/35 to-transparent transition-opacity duration-300 ${
            isHovered ? 'opacity-95' : 'opacity-75'
          }`}
        />

        {/* Huy hiệu góc trên: Số thứ tự & Ngày */}
        <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between pointer-events-none">
          <span
            className="px-2.5 py-1 rounded-full text-[11px] font-semibold tracking-wider uppercase backdrop-blur-md border border-white/15 text-white shadow-lg"
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.7)' }}
          >
            #{String(index + 1).padStart(2, '0')} • {formatVietnameseDate(event.date)}
          </span>

          <motion.div
            animate={{
              scale: isHovered ? 1 : 0.85,
              opacity: isHovered ? 1 : 0,
            }}
            className="w-9 h-9 rounded-full flex items-center justify-center text-slate-950 shadow-lg"
            style={{ backgroundColor: accent }}
          >
            <Maximize2 className="w-4 h-4 stroke-[2.5]" />
          </motion.div>
        </div>

        {/* Thông tin trượt mượt từ dưới lên khi chỉ chuột vào */}
        <motion.div
          animate={{
            y: isHovered ? 0 : 8,
          }}
          transition={{ type: 'spring', stiffness: 300, damping: 25 }}
          className="absolute bottom-0 inset-x-0 p-4 sm:p-5 flex flex-col justify-end"
        >
          <div className="flex items-center gap-2 mb-1.5">
            <span
              className="w-2 h-2 rounded-full animate-pulse"
              style={{ backgroundColor: accent }}
            />
            <span
              className="text-xs font-semibold uppercase tracking-wider truncate"
              style={{ color: accent }}
            >
              {event.title}
            </span>
          </div>

          <p className="text-white font-medium text-sm sm:text-base leading-snug line-clamp-2 drop-shadow">
            {photo.caption || 'Khoảnh khắc đáng nhớ tại sự kiện'}
          </p>

          <motion.div
            initial={false}
            animate={{
              height: isHovered ? 'auto' : 0,
              opacity: isHovered ? 1 : 0,
              marginTop: isHovered ? 10 : 0,
            }}
            className="overflow-hidden flex items-center justify-between text-xs text-slate-300 border-t border-white/15 pt-2"
          >
            <span className="flex items-center gap-1 truncate">
              <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: accent }} />
              <span className="truncate">{event.location || 'Sự kiện nội bộ'}</span>
            </span>
            <span
              className="font-semibold shrink-0 ml-2 flex items-center gap-1"
              style={{ color: accent }}
            >
              <Eye className="w-3.5 h-3.5" /> Phóng to
            </span>
          </motion.div>
        </motion.div>
      </div>
    </motion.div>
  );
};

// ============================================================================
// 3. THANH TIMELINE TƯƠNG TÁC Ở ĐÁY MÀN HÌNH (MACOS DOCK + SCRUBBER)
// ============================================================================
const InteractiveBottomTimeline = ({
  events,
  selectedEventId,
  onSelectEvent,
}) => {
  const trackRef = useRef(null);
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  const selectedIndex = useMemo(
    () => Math.max(0, events.findIndex((e) => e.id === selectedEventId)),
    [events, selectedEventId]
  );

  // Tính toán sự kiện gần nhất với vị trí kéo chuột/chạm trên thanh timeline
  const selectByPointerClientX = (clientX) => {
    if (!trackRef.current || events.length === 0) return;
    const rect = trackRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const targetIdx = Math.round(ratio * (events.length - 1));
    if (events[targetIdx] && events[targetIdx].id !== selectedEventId) {
      onSelectEvent(events[targetIdx].id);
    }
  };

  useEffect(() => {
    if (!isDragging) return;
    const handleMove = (e) => {
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      selectByPointerClientX(clientX);
    };
    const handleUp = () => setIsDragging(false);

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    window.addEventListener('touchmove', handleMove);
    window.addEventListener('touchend', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
      window.removeEventListener('touchmove', handleMove);
      window.removeEventListener('touchend', handleUp);
    };
  }, [isDragging, events, selectedEventId]);

  // Hỗ trợ cuộn con lăn chuột trên thanh timeline để lướt qua các ngày
  const handleWheel = (e) => {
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
        {/* Hàng trên: Điều hướng nhanh & Nhãn dòng thời gian */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Clock className="w-3.5 h-3.5" style={{ color: accent }} />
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
              className="p-1.5 rounded-xl bg-white/5 hover:bg-white/15 disabled:opacity-30 text-slate-200 border border-white/10 transition-colors"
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
              className="p-1.5 rounded-xl bg-white/5 hover:bg-white/15 disabled:opacity-30 text-slate-200 border border-white/10 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </MagneticButton>
          </div>
        </div>

        {/* Trục Timeline Scrubber chính */}
        <div className="relative pt-2 pb-1 px-3 sm:px-6 select-none">
          <div
            ref={trackRef}
            onMouseDown={(e) => {
              setIsDragging(true);
              selectByPointerClientX(e.clientX);
            }}
            onTouchStart={(e) => {
              setIsDragging(true);
              selectByPointerClientX(e.touches[0].clientX);
            }}
            className="relative h-10 flex items-center cursor-pointer"
          >
            {/* Đường ray nền */}
            <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden relative">
              {/* Thanh tiến trình phát sáng */}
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

            {/* Các điểm mốc ngày trên trục (hiệu ứng phóng to kiểu macOS Dock khi rê chuột) */}
            <div className="absolute inset-x-0 flex items-center justify-between">
              {events.map((evt, idx) => {
                const isSelected = evt.id === selectedEventId;
                const isHovered = hoveredIdx === idx;
                const distance =
                  hoveredIdx !== null ? Math.abs(hoveredIdx - idx) : 99;

                // Tính độ phóng to hình sin dựa trên khoảng cách tới con trỏ
                const dockScale = isHovered
                  ? 1.55
                  : distance === 1
                  ? 1.25
                  : isSelected
                  ? 1.3
                  : 1;

                const nodeColor = evt.themeColor || '#38bdf8';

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
                    {/* Thẻ xem trước (Preview Tooltip) bật nổi khi hover mốc ngày */}
                    <AnimatePresence>
                      {isHovered && (
                        <motion.div
                          initial={{ opacity: 0, y: 12, scale: 0.85 }}
                          animate={{ opacity: 1, y: -14, scale: 1 }}
                          exit={{ opacity: 0, y: 8, scale: 0.85 }}
                          transition={{ type: 'spring', stiffness: 380, damping: 24 }}
                          className="absolute bottom-full mb-2 w-52 rounded-2xl bg-slate-900/95 backdrop-blur-xl border border-white/20 p-2 shadow-2xl pointer-events-none z-50"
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

                    {/* Vòng sóng lan tỏa (Pulse Ring) cho mốc đang chọn */}
                    {isSelected && (
                      <motion.span
                        layoutId="timeline-active-ring"
                        className="absolute w-7 h-7 rounded-full animate-ping opacity-35"
                        style={{ backgroundColor: nodeColor }}
                      />
                    )}

                    {/* Điểm Node tròn vật lý */}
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

                    {/* Nhãn ngày bên dưới mốc */}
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
                        <span className="ml-1.5 px-1.5 py-0.2 rounded bg-white/10 text-[9px] uppercase tracking-wider text-amber-300">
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

// ============================================================================
// 4. LIGHTBOX TOÀN MÀN HÌNH (PHÓNG TO ẢNH + SLIDESHOW TỰ ĐỘNG)
// ============================================================================
const FullscreenLightbox = ({
  photos,
  event,
  initialIndex,
  onClose,
}) => {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [isPlaying, setIsPlaying] = useState(false);

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % photos.length);
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + photos.length) % photos.length);
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'ArrowLeft') handlePrev();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [photos.length]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(handleNext, 3200);
    return () => clearInterval(timer);
  }, [isPlaying, photos.length]);

  const currentPhoto = photos[currentIndex];
  const accent = event?.themeColor || '#38bdf8';

  if (!currentPhoto) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-2xl flex flex-col justify-between p-4 sm:p-8"
    >
      {/* Thanh công cụ trên cùng */}
      <div className="flex items-center justify-between gap-4 z-10">
        <div>
          <span
            className="text-xs font-bold uppercase tracking-widest"
            style={{ color: accent }}
          >
            {formatVietnameseDate(event.date)} • {event.title}
          </span>
          <p className="text-slate-400 text-xs mt-0.5">
            Ảnh {currentIndex + 1} / {photos.length}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <MagneticButton
            onClick={() => setIsPlaying(!isPlaying)}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-2 border border-white/15"
          >
            {isPlaying ? (
              <>
                <Pause className="w-4 h-4 text-amber-400" /> Dừng trình chiếu
              </>
            ) : (
              <>
                <Play className="w-4 h-4 text-emerald-400" /> Tự động chạy
              </>
            )}
          </MagneticButton>

          <MagneticButton
            onClick={onClose}
            className="p-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500 text-rose-200 hover:text-white border border-rose-500/40 transition-colors"
          >
            <X className="w-5 h-5" />
          </MagneticButton>
        </div>
      </div>

      {/* Khu vực ảnh chính giữa */}
      <div className="relative flex-1 flex items-center justify-center my-4 overflow-hidden">
        <MagneticButton
          onClick={handlePrev}
          className="absolute left-2 sm:left-6 z-20 p-3.5 rounded-full bg-slate-900/80 hover:bg-white/20 text-white border border-white/20 shadow-2xl"
        >
          <ChevronLeft className="w-6 h-6" />
        </MagneticButton>

        <AnimatePresence mode="wait">
          <motion.div
            key={currentPhoto.id}
            initial={{ opacity: 0, scale: 0.88, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 1.05, y: -15 }}
            transition={{ type: 'spring', stiffness: 280, damping: 24 }}
            className="max-w-5xl max-h-[72vh] flex flex-col items-center"
          >
            <img
              src={currentPhoto.url}
              alt={currentPhoto.caption}
              className="max-h-[64vh] w-auto object-contain rounded-2xl shadow-[0_25px_70px_rgba(0,0,0,0.9)] border border-white/15"
            />
            <p className="mt-4 text-center text-white text-sm sm:text-base font-medium max-w-2xl px-4">
              {currentPhoto.caption}
            </p>
          </motion.div>
        </AnimatePresence>

        <MagneticButton
          onClick={handleNext}
          className="absolute right-2 sm:right-6 z-20 p-3.5 rounded-full bg-slate-900/80 hover:bg-white/20 text-white border border-white/20 shadow-2xl"
        >
          <ChevronRight className="w-6 h-6" />
        </MagneticButton>
      </div>

      {/* Dải thumbnail thu nhỏ bên dưới */}
      <div className="flex items-center justify-center gap-2.5 overflow-x-auto py-2">
        {photos.map((p, idx) => (
          <motion.button
            key={p.id}
            type="button"
            whileHover={{ scale: 1.15, y: -4 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setCurrentIndex(idx)}
            className={`relative w-16 h-12 rounded-lg overflow-hidden shrink-0 border-2 transition-all ${
              idx === currentIndex
                ? 'scale-110 shadow-lg'
                : 'opacity-45 hover:opacity-90 border-transparent'
            }`}
            style={{
              borderColor: idx === currentIndex ? accent : 'transparent',
            }}
          >
            <img src={p.url} alt="" className="w-full h-full object-cover" />
          </motion.button>
        ))}
      </div>
    </motion.div>
  );
};

// ============================================================================
// 5. BẢNG QUẢN TRỊ ADMIN (THÊM/XÓA ẢNH THEO NGÀY & SỰ KIỆN)
// ============================================================================
const AdminDrawer = ({
  isOpen,
  onClose,
  events,
  onAddPhotosToEvent,
  onDeletePhoto,
  onDeleteEvent,
  onResetDefault,
}) => {
  // Mặc định chọn ngày hôm nay hoặc ngày mới nhất
  const [dateInput, setDateInput] = useState('2026-12-15');
  const [eventTitle, setEventTitle] = useState('');
  const [eventLocation, setEventLocation] = useState('');
  const [selectedColor, setSelectedColor] = useState('#38bdf8');
  const [urlInput, setUrlInput] = useState('');
  const [captionInput, setCaptionInput] = useState('');
  const [stagedPhotos, setStagedPhotos] = useState([]);
  const [saveFeedback, setSaveFeedback] = useState('');
  const [manageDateFilter, setManageDateFilter] = useState('ALL');

  // Tự động điền thông tin sự kiện nếu ngày đã tồn tại trong hệ thống
  useEffect(() => {
    const existing = events.find((e) => e.date === dateInput);
    if (existing) {
      setEventTitle(existing.title);
      setEventLocation(existing.location || '');
      setSelectedColor(existing.themeColor || '#38bdf8');
    } else {
      setEventTitle('');
      setEventLocation('');
    }
  }, [dateInput, events]);

  // Nén ảnh tải lên từ máy tính qua Canvas để tránh vượt giới hạn localStorage
  const compressImageFile = (file) =>
    new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_W = 1100;
          const scale = Math.min(1, MAX_W / img.width);
          canvas.width = img.width * scale;
          canvas.height = img.height * scale;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.78));
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });

  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const processed = await Promise.all(
      files.map(async (file, idx) => {
        const dataUrl = await compressImageFile(file);
        const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
        return {
          id: `temp-${Date.now()}-${idx}`,
          url: dataUrl,
          caption: captionInput || cleanName || 'Khoảnh khắc sự kiện',
        };
      })
    );
    setStagedPhotos((prev) => [...prev, ...processed]);
    e.target.value = '';
  };

  const handleAddUrl = () => {
    if (!urlInput.trim()) return;
    const urls = urlInput
      .split('\n')
      .map((u) => u.trim())
      .filter(Boolean);

    const newItems = urls.map((u, i) => ({
      id: `temp-url-${Date.now()}-${i}`,
      url: u,
      caption: captionInput.trim() || 'Hình ảnh sự kiện nổi bật',
    }));

    setStagedPhotos((prev) => [...prev, ...newItems]);
    setUrlInput('');
    setCaptionInput('');
  };

  const handleSaveAll = () => {
    if (!dateInput || stagedPhotos.length === 0) return;
    onAddPhotosToEvent({
      date: dateInput,
      title: eventTitle.trim() || `Sự Kiện Ngày ${formatVietnameseDate(dateInput)}`,
      location: eventLocation.trim() || 'Việt Nam',
      themeColor: selectedColor,
      photos: stagedPhotos,
    });
    setStagedPhotos([]);
    setSaveFeedback('Đã lưu thành công và cập nhật lên Timeline!');
    setTimeout(() => setSaveFeedback(''), 3000);
  };

  const filteredEvents =
    manageDateFilter === 'ALL'
      ? [...events].reverse()
      : events.filter((e) => e.id === manageDateFilter);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Lớp nền mờ */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm"
          />

          {/* Ngăn kéo Admin trượt từ phải sang */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 280, damping: 28 }}
            className="fixed top-0 right-0 bottom-0 z-50 w-full max-w-2xl bg-slate-900/95 backdrop-blur-2xl border-l border-white/15 shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header Admin */}
            <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between bg-slate-950/60">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">
                    Quản Trị Dòng Thời Gian & Sự Kiện
                  </h2>
                  <p className="text-xs text-slate-400">
                    Thêm ảnh theo ngày, tự động đồng bộ lên Timeline trình chiếu
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={onResetDefault}
                  title="Khôi phục dữ liệu mẫu ban đầu"
                  className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/15 text-xs font-medium text-slate-300 border border-white/10 flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Dữ liệu mẫu
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.08, rotate: 90 }}
                  whileTap={{ scale: 0.92 }}
                  onClick={onClose}
                  className="p-2 rounded-xl bg-white/10 hover:bg-rose-500 text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </motion.button>
              </div>
            </div>

            {/* Nội dung cuộn bên trong Admin */}
            <div className="flex-1 overflow-y-auto p-6 space-y-7">
              {/* PHẦN 1: FORM THÊM ẢNH MỚI THEO NGÀY */}
              <div className="rounded-2xl bg-slate-950/70 border border-white/10 p-5 space-y-4">
                <div className="flex items-center gap-2 text-amber-400 font-bold text-sm uppercase tracking-wider">
                  <FolderPlus className="w-4 h-4" />
                  <span>1. Nhập Ngày & Thông Tin Sự Kiện</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Chọn ngày diễn ra sự kiện *
                    </label>
                    <input
                      type="date"
                      value={dateInput}
                      onChange={(e) => setDateInput(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-white/15 text-white text-sm focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-400/25 transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Màu ánh sáng chủ đạo sự kiện
                    </label>
                    <div className="flex items-center gap-2.5 h-[42px]">
                      {THEME_PALETTE.map((color) => (
                        <button
                          key={color}
                          type="button"
                          onClick={() => setSelectedColor(color)}
                          className={`w-7 h-7 rounded-full transition-transform ${
                            selectedColor === color
                              ? 'scale-125 ring-2 ring-white'
                              : 'opacity-70 hover:opacity-100'
                          }`}
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Tên sự kiện trong ngày *
                    </label>
                    <input
                      type="text"
                      placeholder="VD: Lễ Ra Mắt Sản Phẩm Mới..."
                      value={eventTitle}
                      onChange={(e) => setEventTitle(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-white/15 text-white text-sm focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-400/25 transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Địa điểm tổ chức
                    </label>
                    <input
                      type="text"
                      placeholder="VD: Trung tâm Hội nghị..."
                      value={eventLocation}
                      onChange={(e) => setEventLocation(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-white/15 text-white text-sm focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-400/25 transition-all"
                    />
                  </div>
                </div>

                {/* Khu vực nạp nhiều ảnh */}
                <div className="pt-2 border-t border-white/10 space-y-3">
                  <label className="block text-xs font-semibold text-slate-300">
                    Thêm nhiều ảnh vào sự kiện này (Tải từ máy hoặc dán URL)
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Nút tải file từ máy tính */}
                    <label className="cursor-pointer rounded-xl border-2 border-dashed border-sky-400/40 hover:border-sky-400 bg-sky-500/10 hover:bg-sky-500/15 p-4 flex flex-col items-center justify-center text-center transition-all group">
                      <Upload className="w-6 h-6 text-sky-400 mb-1.5 group-hover:-translate-y-1 transition-transform" />
                      <span className="text-xs font-bold text-white">
                        Chọn nhiều ảnh từ máy tính
                      </span>
                      <span className="text-[11px] text-slate-400 mt-0.5">
                        Hỗ trợ JPG, PNG, WEBP (tự tối ưu dung lượng)
                      </span>
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>

                    {/* Nhập URL ảnh */}
                    <div className="rounded-xl bg-slate-900/90 border border-white/10 p-3 flex flex-col justify-between gap-2">
                      <input
                        type="text"
                        placeholder="Chú thích cho ảnh..."
                        value={captionInput}
                        onChange={(e) => setCaptionInput(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-white/10 text-xs text-white focus:outline-none focus:border-sky-400"
                      />
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Dán link URL ảnh (https://...)"
                          value={urlInput}
                          onChange={(e) => setUrlInput(e.target.value)}
                          className="flex-1 px-3 py-1.5 rounded-lg bg-slate-950 border border-white/10 text-xs text-white focus:outline-none focus:border-sky-400"
                        />
                        <button
                          type="button"
                          onClick={handleAddUrl}
                          className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs flex items-center gap-1 shrink-0"
                        >
                          <LinkIcon className="w-3.5 h-3.5" /> Thêm
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Chọn nhanh từ kho ảnh mẫu 1-click */}
                  <div>
                    <span className="text-[11px] text-slate-400 block mb-1.5">
                      Hoặc bấm chọn nhanh ảnh mẫu chất lượng cao:
                    </span>
                    <div className="grid grid-cols-4 gap-2">
                      {QUICK_SAMPLE_PHOTOS.map((sample, idx) => (
                        <motion.button
                          key={idx}
                          type="button"
                          whileHover={{ scale: 1.06, y: -2 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() =>
                            setStagedPhotos((prev) => [
                              ...prev,
                              {
                                id: `sample-${Date.now()}-${idx}`,
                                url: sample.url,
                                caption: captionInput.trim() || sample.caption,
                              },
                            ])
                          }
                          className="relative h-14 rounded-lg overflow-hidden border border-white/15 group"
                        >
                          <img
                            src={sample.url}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                            <Plus className="w-5 h-5 text-white" />
                          </div>
                        </motion.button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Danh sách ảnh đang chờ lưu */}
                {stagedPhotos.length > 0 && (
                  <div className="pt-3 border-t border-white/10 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-emerald-400">
                        Ảnh chuẩn bị thêm ({stagedPhotos.length} ảnh):
                      </span>
                      <button
                        type="button"
                        onClick={() => setStagedPhotos([])}
                        className="text-xs text-rose-400 hover:underline"
                      >
                        Xóa danh sách chờ
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-48 overflow-y-auto pr-1">
                      {stagedPhotos.map((item, idx) => (
                        <div
                          key={item.id}
                          className="relative rounded-xl overflow-hidden bg-slate-900 border border-white/15 group"
                        >
                          <img
                            src={item.url}
                            alt=""
                            className="w-full h-20 object-cover"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setStagedPhotos((prev) =>
                                prev.filter((_, i) => i !== idx)
                              )
                            }
                            className="absolute top-1.5 right-1.5 p-1 rounded-full bg-rose-600 text-white shadow"
                          >
                            <X className="w-3 h-3" />
                          </button>
                          <input
                            type="text"
                            value={item.caption}
                            onChange={(e) => {
                              const val = e.target.value;
                              setStagedPhotos((prev) =>
                                prev.map((p, i) =>
                                  i === idx ? { ...p, caption: val } : p
                                )
                              );
                            }}
                            className="w-full px-2 py-1 text-[11px] bg-slate-950 text-slate-200 border-t border-white/10 focus:outline-none"
                          />
                        </div>
                      ))}
                    </div>

                    {/* Nút Lưu 3D Tactile Push */}
                    <motion.button
                      type="button"
                      whileHover={{ y: -2 }}
                      whileTap={{ y: 4 }}
                      onClick={handleSaveAll}
                      className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-extrabold text-sm shadow-[0_5px_0_#9a3412] active:shadow-none transition-all flex items-center justify-center gap-2"
                    >
                      <Check className="w-5 h-5 stroke-[2.5]" />
                      Lưu {stagedPhotos.length} Ảnh Vào Ngày{' '}
                      {formatVietnameseDate(dateInput)}
                    </motion.button>
                  </div>
                )}

                {saveFeedback && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-3 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-semibold text-center"
                  >
                    {saveFeedback}
                  </motion.div>
                )}
              </div>

              {/* PHẦN 2: QUẢN LÝ & XÓA ẢNH HIỆN CÓ THEO NGÀY */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-sky-400" />
                    2. Kho Ảnh Theo Mốc Ngày ({events.length} ngày)
                  </h3>

                  <select
                    value={manageDateFilter}
                    onChange={(e) => setManageDateFilter(e.target.value)}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 border border-white/15 text-xs text-white focus:outline-none"
                  >
                    <option value="ALL">Tất cả các ngày</option>
                    {[...events].reverse().map((e) => (
                      <option key={e.id} value={e.id}>
                        {formatVietnameseDate(e.date)} - {e.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-4">
                  {filteredEvents.map((evt) => (
                    <div
                      key={evt.id}
                      className="rounded-2xl bg-slate-950/60 border border-white/10 p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full"
                              style={{ backgroundColor: evt.themeColor }}
                            />
                            <span className="text-xs font-bold text-amber-300">
                              {formatVietnameseDate(evt.date)}
                            </span>
                            <span className="text-xs text-slate-500">
                              ({evt.photos.length} ảnh)
                            </span>
                          </div>
                          <h4 className="text-sm font-bold text-white mt-0.5">
                            {evt.title}
                          </h4>
                        </div>

                        {events.length > 1 && (
                          <motion.button
                            type="button"
                            whileHover={{ scale: 1.05, rotate: [-1, 1, -1, 0] }}
                            whileTap={{ scale: 0.94 }}
                            onClick={() => onDeleteEvent(evt.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/30 text-xs font-semibold flex items-center gap-1 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Xóa ngày
                          </motion.button>
                        )}
                      </div>

                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                        {evt.photos.map((photo) => (
                          <div
                            key={photo.id}
                            className="relative group rounded-xl overflow-hidden aspect-[4/3] bg-slate-900 border border-white/10"
                          >
                            <img
                              src={photo.url}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                            <motion.button
                              type="button"
                              whileHover={{ scale: 1.15 }}
                              whileTap={{ scale: 0.9 }}
                              onClick={() => onDeletePhoto(evt.id, photo.id)}
                              title="Xóa ảnh này"
                              className="absolute top-1.5 right-1.5 p-1.5 rounded-lg bg-rose-600/90 hover:bg-rose-500 text-white opacity-90 sm:opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </motion.button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};

// ============================================================================
// 6. COMPONENT CHÍNH: APP (TIMELINE PHOTO SHOWCASE)
// ============================================================================
export default function App() {
  // Khởi tạo dữ liệu từ localStorage hoặc dữ liệu mẫu, luôn sắp xếp từ cũ -> mới
  const [events, setEvents] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.sort((a, b) => a.date.localeCompare(b.date));
        }
      }
    } catch (err) {
      console.error('Lỗi đọc dữ liệu localStorage:', err);
    }
    return [...INITIAL_EVENTS].sort((a, b) => a.date.localeCompare(b.date));
  });

  // Mặc định khi mở trang: Luôn chọn mốc ngày GẦN NHẤT (phần tử cuối cùng sau khi sort tăng dần)
  const [selectedEventId, setSelectedEventId] = useState(() => {
    const sorted = [...events].sort((a, b) => a.date.localeCompare(b.date));
    return sorted[sorted.length - 1]?.id || '';
  });

  // Chế độ hiển thị: 'grid' (Triển lãm toàn bộ ảnh trong ngày) hoặc 'carousel' (Sân khấu 3D tiêu điểm)
  const [viewMode, setViewMode] = useState('grid');
  const [carouselIndex, setCarouselIndex] = useState(0);

  // Theo dõi thẻ ảnh nào đang được chỉ chuột vào để phóng to nổi bật & làm mờ các ảnh khác
  const [hoveredPhotoId, setHoveredPhotoId] = useState(null);

  // Trạng thái mở bảng Admin & Lightbox toàn màn hình
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(null);

  // Đồng bộ vào localStorage mỗi khi dữ liệu thay đổi
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
    } catch (err) {
      console.error('Không thể lưu vào localStorage:', err);
    }
  }, [events]);

  // Sự kiện đang hiển thị
  const currentEvent = useMemo(() => {
    return (
      events.find((e) => e.id === selectedEventId) ||
      events[events.length - 1] ||
      INITIAL_EVENTS[0]
    );
  }, [events, selectedEventId]);

  // Đặt lại vị trí slide carousel về 0 khi đổi ngày sự kiện
  useEffect(() => {
    setCarouselIndex(0);
    setHoveredPhotoId(null);
  }, [selectedEventId]);

  // Các thao tác quản trị (Thêm ảnh, Xóa ảnh, Xóa ngày, Khôi phục mặc định)
  const handleAddPhotosToEvent = ({ date, title, location, themeColor, photos }) => {
    setEvents((prev) => {
      const existingIdx = prev.findIndex((e) => e.date === date);
      let updated;
      let targetId;

      if (existingIdx > -1) {
        targetId = prev[existingIdx].id;
        updated = prev.map((evt, i) =>
          i === existingIdx
            ? {
                ...evt,
                title: title || evt.title,
                location: location || evt.location,
                themeColor: themeColor || evt.themeColor,
                photos: [...evt.photos, ...photos],
              }
            : evt
        );
      } else {
        targetId = `evt-${date}-${Date.now()}`;
        updated = [
          ...prev,
          {
            id: targetId,
            date,
            title,
            location,
            themeColor,
            photos,
          },
        ];
      }

      const sorted = updated.sort((a, b) => a.date.localeCompare(b.date));
      setSelectedEventId(targetId);
      return sorted;
    });
  };

  const handleDeletePhoto = (eventId, photoId) => {
    setEvents((prev) => {
      const updated = prev
        .map((evt) =>
          evt.id === eventId
            ? { ...evt, photos: evt.photos.filter((p) => p.id !== photoId) }
            : evt
        )
        .filter((evt) => evt.photos.length > 0);

      if (updated.length === 0) return prev;
      if (!updated.some((e) => e.id === selectedEventId)) {
        setSelectedEventId(updated[updated.length - 1].id);
      }
      return updated;
    });
  };

  const handleDeleteEvent = (eventId) => {
    setEvents((prev) => {
      if (prev.length <= 1) return prev;
      const filtered = prev.filter((e) => e.id !== eventId);
      if (selectedEventId === eventId) {
        setSelectedEventId(filtered[filtered.length - 1].id);
      }
      return filtered;
    });
  };

  const handleResetDefault = () => {
    const sorted = [...INITIAL_EVENTS].sort((a, b) => a.date.localeCompare(b.date));
    setEvents(sorted);
    setSelectedEventId(sorted[sorted.length - 1].id);
    localStorage.removeItem(STORAGE_KEY);
  };

  const accentColor = currentEvent?.themeColor || '#38bdf8';
  const currentPhotos = currentEvent?.photos || [];

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100 relative overflow-x-hidden pb-36 selection:bg-sky-400 selection:text-slate-950">
      {/* ====================================================================
          LỚP NỀN AMBIENT GLOW & LƯỚI CHẤM CHUYỂN MÀU THEO SỰ KIỆN
         ==================================================================== */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        {/* Quầng sáng trung tâm đổi màu mượt mà theo từng mốc sự kiện */}
        <motion.div
          animate={{
            backgroundColor: accentColor,
          }}
          transition={{ duration: 1.1 }}
          className="absolute -top-40 left-1/2 -translate-x-1/2 w-[780px] h-[460px] rounded-full opacity-20 blur-[140px]"
        />
        <motion.div
          animate={{
            backgroundColor: accentColor,
          }}
          transition={{ duration: 1.3 }}
          className="absolute bottom-10 right-10 w-[450px] h-[350px] rounded-full opacity-15 blur-[130px]"
        />
        {/* Họa tiết lưới chấm mờ tạo chiều sâu */}
        <div
          className="absolute inset-0 opacity-[0.18]"
          style={{
            backgroundImage: 'radial-gradient(#94a3b8 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
      </div>

      {/* ====================================================================
          HEADER: THÔNG TIN SỰ KIỆN HIỆN TẠI & NÚT ADMIN NỔI KHỐI 3D
         ==================================================================== */}
      <header className="relative z-20 max-w-7xl mx-auto px-4 sm:px-8 pt-6 pb-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          {/* Cột trái: Ngày tháng & Tên sự kiện với hiệu ứng chuyển cảnh mượt */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <motion.span
                key={`date-${currentEvent.id}`}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-extrabold tracking-wider uppercase border shadow-lg"
                style={{
                  color: accentColor,
                  borderColor: `${accentColor}55`,
                  backgroundColor: `${accentColor}15`,
                }}
              >
                <Calendar className="w-3.5 h-3.5" />
                {formatVietnameseDate(currentEvent.date)}
              </motion.span>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-white/5 border border-white/10 text-slate-300">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                {currentEvent.location}
              </span>

              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-white/5 text-slate-300">
                <Sparkles className="w-3 h-3 text-amber-400" />
                {currentPhotos.length} khoảnh khắc
              </span>
            </div>

            <AnimatePresence mode="wait">
              <motion.h1
                key={`title-${currentEvent.id}`}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                className="text-2xl sm:text-4xl font-black tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent"
              >
                {currentEvent.title}
              </motion.h1>
            </AnimatePresence>
          </div>

          {/* Cột phải: Bộ chuyển chế độ xem (Animated Pill Tabs) + Nút Admin Tactile 3D */}
          <div className="flex flex-wrap items-center gap-3 self-start lg:self-center">
            {/* Pill Tabs chuyển đổi Triển lãm Lưới / Sân khấu 3D */}
            <div className="p-1 rounded-2xl bg-slate-900/90 border border-white/15 backdrop-blur-xl flex items-center relative">
              {[
                { id: 'grid', label: 'Triển Lãm', icon: Grid },
                { id: 'carousel', label: 'Sân Khấu 3D', icon: Layers },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = viewMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setViewMode(tab.id)}
                    className={`relative px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors z-10 ${
                      active ? 'text-slate-950' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.div
                        layoutId="view-mode-pill"
                        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                        className="absolute inset-0 rounded-xl -z-10"
                        style={{ backgroundColor: accentColor }}
                      />
                    )}
                    <Icon className="w-3.5 h-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Nút Quản Trị Admin dạng Tactile 3D Push Button */}
            <motion.button
              type="button"
              whileHover={{ y: -2, scale: 1.03 }}
              whileTap={{ y: 4, scale: 0.98 }}
              onClick={() => setIsAdminOpen(true)}
              className="relative px-4 py-2.5 rounded-2xl bg-gradient-to-b from-amber-300 via-amber-400 to-amber-500 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center gap-2 shadow-[0_5px_0_#92400e,0_12px_25px_rgba(245,158,11,0.35)] active:shadow-none transition-all cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 stroke-[2.5]" />
              <span>Quản Trị Ảnh</span>
              <span className="px-1.5 py-0.5 rounded-md bg-slate-950/15 text-[10px] font-black">
                + Thêm
              </span>
            </motion.button>
          </div>
        </div>
      </header>

      {/* ====================================================================
          KHU VỰC HIỂN THỊ ẢNH CHÍNH (HERO STAGE)
         ==================================================================== */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 pt-3 pb-10">
        <AnimatePresence mode="wait">
          {viewMode === 'grid' ? (
            /* CHẾ ĐỘ 1: LƯỚI TRIỂN LÃM TƯƠNG TÁC (HOVER PHÓNG TO CỰC ĐẠI, CÁC ẢNH KHÁC MỜ ĐI) */
            <motion.div
              key={`grid-${currentEvent.id}`}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.35 }}
              className={`grid gap-5 sm:gap-6 ${
                currentPhotos.length === 1
                  ? 'grid-cols-1 max-w-3xl mx-auto'
                  : currentPhotos.length === 2
                  ? 'grid-cols-1 md:grid-cols-2'
                  : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
              }`}
            >
              {currentPhotos.map((photo, idx) => (
                <PhotoCard3D
                  key={photo.id}
                  photo={photo}
                  event={currentEvent}
                  index={idx}
                  viewMode="grid"
                  isHovered={hoveredPhotoId === photo.id}
                  anyHovered={hoveredPhotoId !== null}
                  onHoverStart={() => setHoveredPhotoId(photo.id)}
                  onHoverEnd={() => setHoveredPhotoId(null)}
                  onClick={() => setLightboxIndex(idx)}
                />
              ))}
            </motion.div>
          ) : (
            /* CHẾ ĐỘ 2: SÂN KHẤU 3D COVERFLOW / SPOTLIGHT CAROUSEL */
            <motion.div
              key={`carousel-${currentEvent.id}`}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative py-4"
            >
              <div className="flex items-center justify-center gap-4 sm:gap-6">
                {/* Nút lùi slide nam châm */}
                <MagneticButton
                  onClick={() =>
                    setCarouselIndex(
                      (prev) => (prev - 1 + currentPhotos.length) % currentPhotos.length
                    )
                  }
                  className="hidden sm:flex p-3.5 rounded-full bg-slate-900/90 hover:bg-white/15 text-white border border-white/15 shadow-xl shrink-0 z-30"
                >
                  <ChevronLeft className="w-6 h-6" />
                </MagneticButton>

                {/* Hiển thị 3 thẻ: Trái - Trung Tâm - Phải */}
                <div className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                  {currentPhotos.length > 1 && (
                    <div className="hidden md:block md:col-span-3 opacity-80 hover:opacity-100 transition-opacity">
                      {(() => {
                        const prevIdx =
                          (carouselIndex - 1 + currentPhotos.length) %
                          currentPhotos.length;
                        const prevPhoto = currentPhotos[prevIdx];
                        return (
                          <PhotoCard3D
                            photo={prevPhoto}
                            event={currentEvent}
                            index={prevIdx}
                            viewMode="grid"
                            isHovered={hoveredPhotoId === prevPhoto.id}
                            anyHovered={hoveredPhotoId !== null}
                            onHoverStart={() => setHoveredPhotoId(prevPhoto.id)}
                            onHoverEnd={() => setHoveredPhotoId(null)}
                            onClick={() => setCarouselIndex(prevIdx)}
                          />
                        );
                      })()}
                    </div>
                  )}

                  {/* Ảnh trung tâm sân khấu */}
                  <div
                    className={
                      currentPhotos.length > 1 ? 'md:col-span-6' : 'md:col-span-12 max-w-3xl mx-auto w-full'
                    }
                  >
                    {currentPhotos[carouselIndex] && (
                      <PhotoCard3D
                        photo={currentPhotos[carouselIndex]}
                        event={currentEvent}
                        index={carouselIndex}
                        viewMode="carousel"
                        isCenterInCarousel={true}
                        isHovered={
                          hoveredPhotoId === currentPhotos[carouselIndex].id
                        }
                        anyHovered={hoveredPhotoId !== null}
                        onHoverStart={() =>
                          setHoveredPhotoId(currentPhotos[carouselIndex].id)
                        }
                        onHoverEnd={() => setHoveredPhotoId(null)}
                        onClick={() => setLightboxIndex(carouselIndex)}
                      />
                    )}
                  </div>

                  {currentPhotos.length > 2 && (
                    <div className="hidden md:block md:col-span-3 opacity-80 hover:opacity-100 transition-opacity">
                      {(() => {
                        const nextIdx = (carouselIndex + 1) % currentPhotos.length;
                        const nextPhoto = currentPhotos[nextIdx];
                        return (
                          <PhotoCard3D
                            photo={nextPhoto}
                            event={currentEvent}
                            index={nextIdx}
                            viewMode="grid"
                            isHovered={hoveredPhotoId === nextPhoto.id}
                            anyHovered={hoveredPhotoId !== null}
                            onHoverStart={() => setHoveredPhotoId(nextPhoto.id)}
                            onHoverEnd={() => setHoveredPhotoId(null)}
                            onClick={() => setCarouselIndex(nextIdx)}
                          />
                        );
                      })()}
                    </div>
                  )}
                </div>

                {/* Nút tiến slide nam châm */}
                <MagneticButton
                  onClick={() =>
                    setCarouselIndex((prev) => (prev + 1) % currentPhotos.length)
                  }
                  className="hidden sm:flex p-3.5 rounded-full bg-slate-900/90 hover:bg-white/15 text-white border border-white/15 shadow-xl shrink-0 z-30"
                >
                  <ChevronRight className="w-6 h-6" />
                </MagneticButton>
              </div>

              {/* Chấm chỉ báo slide trong ngày */}
              <div className="flex items-center justify-center gap-2 mt-6">
                {currentPhotos.map((p, idx) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setCarouselIndex(idx)}
                    className={`h-2 rounded-full transition-all ${
                      idx === carouselIndex ? 'w-8' : 'w-2 bg-slate-600 hover:bg-slate-400'
                    }`}
                    style={{
                      backgroundColor:
                        idx === carouselIndex ? accentColor : undefined,
                    }}
                  />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* ====================================================================
          THANH TIMELINE KÉO TRƯỢT TƯƠNG TÁC Ở DƯỚI ĐÁY MÀN HÌNH
         ==================================================================== */}
      <InteractiveBottomTimeline
        events={events}
        selectedEventId={currentEvent.id}
        onSelectEvent={(id) => setSelectedEventId(id)}
      />

      {/* ====================================================================
          LIGHTBOX XEM ẢNH TOÀN MÀN HÌNH
         ==================================================================== */}
      <AnimatePresence>
        {lightboxIndex !== null && (
          <FullscreenLightbox
            photos={currentPhotos}
            event={currentEvent}
            initialIndex={lightboxIndex}
            onClose={() => setLightboxIndex(null)}
          />
        )}
      </AnimatePresence>

      {/* ====================================================================
          NGĂN KÉO QUẢN TRỊ ADMIN (THÊM/XÓA ẢNH THEO NGÀY)
         ==================================================================== */}
      <AdminDrawer
        isOpen={isAdminOpen}
        onClose={() => setIsAdminOpen(false)}
        events={events}
        onAddPhotosToEvent={handleAddPhotosToEvent}
        onDeletePhoto={handleDeletePhoto}
        onDeleteEvent={handleDeleteEvent}
        onResetDefault={handleResetDefault}
      />
    </div>
  );
}