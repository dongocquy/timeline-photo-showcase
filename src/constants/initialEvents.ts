import type { QuickSamplePhoto, TimelineEvent } from '../types/timeline';

export const STORAGE_KEY = 'timeline_photo_showcase_v1';

export const FALLBACK_PHOTO_URL =
  'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80';

export const THEME_PALETTE: string[] = [
  '#38bdf8',
  '#a855f7',
  '#10b981',
  '#f59e0b',
  '#f43f5e',
  '#06b6d4',
];

export const INITIAL_EVENTS: TimelineEvent[] = [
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

export const QUICK_SAMPLE_PHOTOS: QuickSamplePhoto[] = [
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
