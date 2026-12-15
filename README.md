# Timeline Photo Showcase

Ứng dụng triển lãm ảnh sự kiện tương tác 3D theo dòng thời gian, xây dựng bằng **React + Vite + TypeScript + Tailwind CSS + Motion**.

## Tính năng chính

- **Hai chế độ hiển thị**:
  - **Triển lãm lưới (Grid)**: Hover để phóng to nổi bật thẻ ảnh với hiệu ứng nghiêng 3D, ánh sáng phản chiếu theo con trỏ và tự động làm dịu các ảnh xung quanh.
  - **Sân khấu 3D (Carousel)**: Trình diễn ảnh tiêu điểm trung tâm cùng hai thẻ xem trước hai bên.
- **Thanh dòng thời gian tương tác (Bottom Timeline Scrubber)**: Kéo trượt, cuộn chuột hoặc rê chuột qua từng mốc ngày (hiệu ứng phóng to kiểu macOS Dock kèm ảnh xem trước).
- **Trình xem toàn màn hình (Fullscreen Lightbox)**: Hỗ trợ phím mũi tên, `Esc`, dải thumbnail thu nhỏ và chế độ trình chiếu tự động (Autoplay).
- **Ngăn kéo Quản trị ảnh (Admin Drawer)**:
  - Thêm ảnh mới theo ngày bằng cách tải nhiều file từ máy tính (tự nén qua Canvas), dán URL ảnh hoặc chọn nhanh ảnh mẫu.
  - Quản lý, lọc theo mốc ngày, xóa từng ảnh, xóa cả mốc ngày hoặc khôi phục dữ liệu mẫu.
  - Tự động lưu trữ cục bộ bằng `localStorage`.

## Công nghệ sử dụng

- [React 19](https://react.dev/) & [TypeScript](https://www.typescriptlang.org/)
- [Vite](https://vite.dev/)
- [Tailwind CSS v4](https://tailwindcss.com/)
- [Motion](https://motion.dev/)
- [Lucide Icons](https://lucide.dev/)

## Cài đặt và chạy dự án

```bash
# Cài đặt thư viện
npm install

# Chạy môi trường phát triển (http://localhost:3000)
npm run dev

# Kiểm tra TypeScript
npm run lint

# Build bản production
npm run build
```

## Cấu trúc thư mục

```text
src/
├── components/
│   ├── AdminDrawer.tsx              # Ngăn kéo quản trị thêm/xóa ảnh theo ngày
│   ├── FullscreenLightbox.tsx       # Trình xem ảnh toàn màn hình + slideshow
│   ├── InteractiveBottomTimeline.tsx # Thanh kéo dòng thời gian ở đáy màn hình
│   ├── MagneticButton.tsx           # Nút bấm hiệu ứng nam châm
│   └── PhotoCard3D.tsx              # Thẻ ảnh 3D tương tác theo chuột
├── data/
│   └── initialEvents.ts             # Dữ liệu sự kiện mẫu và bảng màu
├── types/
│   └── timeline.ts                  # Định nghĩa kiểu TypeScript
├── utils/
│   └── date.ts                      # Định dạng ngày tiếng Việt & kiểm tra URL ảnh
├── App.tsx                          # Thành phần chính của ứng dụng
├── index.css                        # Cấu hình Tailwind CSS & giao diện nền tối
└── main.tsx                         # Điểm khởi chạy React
```

## Giấy phép

Dự án được phát hành theo giấy phép [MIT](./LICENSE).
