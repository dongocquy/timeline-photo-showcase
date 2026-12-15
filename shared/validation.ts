export type UserRole = 'admin' | 'editor';

export interface PublicUser {
  id: string;
  username: string;
  role: UserRole;
  createdAt: string;
}

export const normalizeUsername = (raw: unknown): string => {
  if (typeof raw !== 'string') return '';
  return raw.trim().toLowerCase();
};

export const validateUsername = (
  raw: unknown
): { ok: true; username: string } | { ok: false; error: string } => {
  const normalized = normalizeUsername(raw);
  if (!/^[a-z0-9._-]{2,32}$/.test(normalized)) {
    return {
      ok: false,
      error:
        'Tên đăng nhập dài 2–32 ký tự, chỉ gồm chữ thường không dấu, số và . _ -',
    };
  }
  return { ok: true, username: normalized };
};

export interface SharedPhoto {
  id: string;
  url: string;
  caption: string;
}

export interface SharedEvent {
  id: string;
  date: string;
  title: string;
  location: string;
  themeColor: string;
  photos: SharedPhoto[];
}

export interface AddPhotosInput {
  date: string;
  title: string;
  location: string;
  themeColor: string;
  photos: SharedPhoto[];
}

export const INITIAL_EVENTS_SEED: SharedEvent[] = [
  {
    id: 'evt-2026-01-15',
    date: '2026-01-15',
    title: 'Lễ Khởi Động Dự Án Chiến Lược 2026',
    location: 'Trung Tâm Hội Nghị Quốc Gia, Hà Nội',
    themeColor: '#38bdf8',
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
    themeColor: '#a855f7',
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
    themeColor: '#10b981',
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
    themeColor: '#f59e0b',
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

const SAFE_DATA_IMAGE_PREFIX = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;
const MAX_SINGLE_PHOTO_URL_LEN = 1_500_000;
const MAX_TOTAL_PHOTOS_PAYLOAD_LEN = 10_000_000;

const isValidCalendarDate = (dateStr: string): boolean => {
  if (!DATE_REGEX.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  if (y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
};

export const isValidPhotoUrl = (raw: unknown): raw is string => {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_SINGLE_PHOTO_URL_LEN) return false;
  if (/[\u0000-\u001f\u007f]/.test(trimmed)) return false;
  if (SAFE_DATA_IMAGE_PREFIX.test(trimmed)) return true;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.startsWith('/\\')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

export const validateAddPhotosPayload = (
  body: unknown
): { ok: true; data: AddPhotosInput } | { ok: false; error: string } => {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Dữ liệu gửi lên không hợp lệ.' };
  }
  const obj = body as Record<string, unknown>;
  const date = typeof obj.date === 'string' ? obj.date.trim() : '';
  if (!isValidCalendarDate(date)) {
    return { ok: false, error: 'Ngày sự kiện không hợp lệ (định dạng YYYY-MM-DD).' };
  }

  const title =
    typeof obj.title === 'string' && obj.title.trim()
      ? obj.title.trim().slice(0, 160)
      : `Sự Kiện Ngày ${date}`;

  const location =
    typeof obj.location === 'string' && obj.location.trim()
      ? obj.location.trim().slice(0, 160)
      : 'Việt Nam';

  const themeColor =
    typeof obj.themeColor === 'string' && HEX_COLOR_REGEX.test(obj.themeColor)
      ? obj.themeColor
      : '#38bdf8';

  if (!Array.isArray(obj.photos) || obj.photos.length === 0) {
    return { ok: false, error: 'Vui lòng cung cấp ít nhất một ảnh hợp lệ.' };
  }
  if (obj.photos.length > 30) {
    return { ok: false, error: 'Tối đa 30 ảnh trong một lần lưu.' };
  }

  const sanitizedPhotos: SharedPhoto[] = [];
  let totalUrlLength = 0;

  for (let i = 0; i < obj.photos.length; i++) {
    const item = obj.photos[i] as Record<string, unknown>;
    if (!item || !isValidPhotoUrl(item.url)) {
      return {
        ok: false,
        error: 'Một trong các đường dẫn ảnh không hợp lệ hoặc không được hỗ trợ.',
      };
    }
    const cleanUrl = item.url.trim();
    totalUrlLength += cleanUrl.length;
    if (totalUrlLength > MAX_TOTAL_PHOTOS_PAYLOAD_LEN) {
      return {
        ok: false,
        error: 'Tổng dung lượng ảnh trong một lần lưu vượt quá giới hạn cho phép.',
      };
    }

    const caption =
      typeof item.caption === 'string'
        ? item.caption.trim().slice(0, 280)
        : 'Khoảnh khắc sự kiện';
    const rawId =
      typeof item.id === 'string' && /^[a-zA-Z0-9_-]{3,80}$/.test(item.id)
        ? item.id
        : `p-${Date.now()}-${i}`;
    sanitizedPhotos.push({
      id: rawId,
      url: cleanUrl,
      caption,
    });
  }

  return {
    ok: true,
    data: {
      date,
      title,
      location,
      themeColor,
      photos: sanitizedPhotos,
    },
  };
};
