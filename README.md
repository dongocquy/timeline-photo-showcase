# Timeline Photo Showcase

A minimalist, full-bleed cinematic photo timeline built with **React**, **Vite**, **TypeScript**, **Tailwind CSS**, and **Motion**. Inspired by the effortless, fluid feel of iPhone Photos Memories — putting photography front and center with frosted-glass controls, swipe gestures, and automatically choreographed cinema transitions.

## Features

- **Full-Bleed Memory Reel (`Ký Ức`)**: Edge-to-edge `100dvh` showcase with automatic Ken Burns camera drift, swipe/drag navigation, and 5 seamlessly alternating cinema transitions (focus pull, dolly breathe, silk slide, curtain reveal, and horizon fade).
- **Editorial Bento Gallery (`Tất Cả`)**: Asymmetric Bento grid featuring a dominant lead frame, subtle 3D tilt on hover, and live ambient photo lighting.
- **Fluid 3D Coverflow (`3D`)**: Full-height draggable 3D perspective stage with spring-driven depth transitions.
- **Floating Frosted-Glass Timeline**: Minimal bottom glass pill for tapping, dragging, or wheel-scrolling across event dates, complete with floating thumbnail previews.
- **Swipeable Fullscreen Lightbox**: Distraction-free photo viewer with keyboard navigation (`←` / `→`, `Space` to play/pause, `Esc` to close) and drag-down to dismiss.
- **Built-in Photo Manager**: Slide-over drawer to add photos by date via multi-file upload (automatically compressed via Canvas), image URLs, or quick samples, with `localStorage` persistence.

## Tech Stack

- [React 19](https://react.dev/) & [TypeScript](https://www.typescriptlang.org/)
- [Vite](https://vite.dev/)
- [Tailwind CSS v4](https://tailwindcss.com/)
- [Motion](https://motion.dev/)
- [Lucide Icons](https://lucide.dev/)

## Getting Started

```bash
# Install dependencies
npm install

# Start development server (http://localhost:3000)
npm run dev

# Type-check with TypeScript
npm run lint

# Build for production
npm run build
```

## Project Structure

```text
src/
├── components/
│   ├── AdminDrawer.tsx               # Slide-over event & photo manager
│   ├── CinemaReelStage.tsx           # Full-bleed 100dvh memory reel with swipe gestures
│   ├── CoverflowStage3D.tsx          # Draggable 3D perspective coverflow stage
│   ├── FullscreenLightbox.tsx        # Swipeable fullscreen photo viewer & slideshow
│   ├── InteractiveBottomTimeline.tsx # Floating frosted-glass date scrubber pill
│   └── PhotoCard3D.tsx               # Bento gallery card with subtle 3D tilt
├── data/
│   └── initialEvents.ts              # Sample 2026 event timeline & quick samples
├── types/
│   └── timeline.ts                   # TypeScript interfaces
├── utils/
│   ├── cinematicEffects.ts           # Auto-choreographed cinema transitions & Ken Burns
│   └── date.ts                       # Date formatting & safe image URL validation
├── App.tsx                           # Main application shell & floating glass navigation
├── index.css                         # Tailwind CSS v4, frosted glass & cinema keyframes
└── main.tsx                          # React entry point
```

## License

Released under the [MIT License](./LICENSE).
