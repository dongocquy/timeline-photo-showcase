# Timeline Photo Showcase

A minimalist, full-bleed cinematic photo timeline built with **React**, **Vite**, **TypeScript**, **Tailwind CSS**, and **Motion** — with dual-runtime storage (**Local JSON** in development, **Cloudflare D1** in production) and built-in **TOTP Authenticator (OTP)** admin protection.

## Features

- **Full-Bleed Memory Reel (`Ký Ức`)**: Edge-to-edge `100dvh` showcase with automatic Ken Burns camera drift, swipe/drag navigation, and 5 seamlessly alternating cinema transitions.
- **Editorial Bento Gallery (`Tất Cả`)**: Asymmetric Bento grid featuring a dominant lead frame, subtle 3D tilt on hover, and live ambient photo lighting.
- **Fluid 3D Coverflow (`3D`)**: Full-height draggable 3D perspective stage with spring-driven depth transitions.
- **Floating Frosted-Glass Timeline**: Minimal bottom glass pill for tapping, dragging, or wheel-scrolling across event dates, complete with floating thumbnail previews.
- **True Fullscreen Presentation Mode**: Native browser fullscreen (`F` shortcut or top-right glass toggle) with auto-hiding floating chrome after idle so only the photography remains on screen.
- **Authenticator (TOTP) Multi-User Admin & Editor Access**:
  - **First-run Admin setup**: Automatically detects when no admin authenticator is configured and guides you through scanning a locally generated QR code (Google Authenticator, Apple Passwords, Authy, 1Password) and verifying a 6-digit OTP.
  - **Editor provisioning with QR codes**: Admins can add Editor accounts, each receiving a one-time locally rendered Authenticator QR code and manual secret key. Editors can upload and organize photos, while only Admins can manage users or reset sample data.
  - **Hardened sessions & login**: Enforces OTP replay protection, per-account and per-IP brute-force lockout, uniform login error responses, in-memory Bearer tokens, and instant server-side revocation on logout or editor removal.
- **Dual-Environment Persistence**: Uses a local JSON store (`data/timeline-db.json`, owner-only permissions) via Express during local development and seamlessly runs on **Cloudflare Pages Functions + Cloudflare D1 (SQLite)** in production.

## Tech Stack

- [React 19](https://react.dev/) & [TypeScript](https://www.typescriptlang.org/)
- [Vite](https://vite.dev/) & [Express](https://expressjs.com/) (local dev server)
- [Cloudflare Pages Functions & D1](https://developers.cloudflare.com/d1/) (production deployment)
- [Tailwind CSS v4](https://tailwindcss.com/) & [Motion](https://motion.dev/)
- [Lucide Icons](https://lucide.dev/) & [qrcode](https://www.npmjs.com/package/qrcode)

## Local Development

```bash
# Install dependencies
npm install

# Start full-stack dev server with local JSON store (http://localhost:3000)
npm run dev

# Type-check with TypeScript
npm run lint

# Build production bundle
npm run build
```

Local data is stored automatically in `data/timeline-db.json` (gitignored). To reset your local Authenticator setup during development, delete `data/timeline-db.json` and restart.

## Deploy to Cloudflare Workers + D1 + R2

1. **Create a D1 database** (tables are also auto-initialized on first request):
   ```bash
   npx wrangler d1 create timeline-photo-db
   ```
2. **Create an R2 bucket** for uploaded Full HD photos:
   ```bash
   npx wrangler r2 bucket create timeline-photo-media
   ```
3. **Update `wrangler.toml`** with your `database_id` (and `bucket_name` if customized).
4. *(Optional)* Pre-apply the SQL schema:
   ```bash
   npx wrangler d1 execute timeline-photo-db --remote --file=./schema.sql
   ```
5. **Build and deploy** via Cloudflare Workers Builds (GitHub integration) or CLI:
   - **Build command**: `npm run build`
   - **Deploy command**: `npx wrangler deploy`
   ```bash
   npm run build
   npx wrangler deploy
   ```
6. *(Recommended)* Set a strong `SESSION_SECRET` (32+ random characters) via `npx wrangler secret put SESSION_SECRET` or Cloudflare **Settings → Variables and Secrets**, then open the Admin panel (`+`) once to claim your Authenticator QR setup before sharing publicly.

## Project Structure

```text
├── worker/index.ts                   # Cloudflare Worker entry point (Static Assets + API)
├── functions/api/[[route]].ts        # Shared Cloudflare D1 + R2 API router
├── server/localStore.ts              # Local JSON & disk uploads adapter for development
├── server.ts                         # Express + Vite dev/production server
├── shared/
│   ├── media.ts                      # Image magic-byte validation & R2/local key helpers
│   ├── totp.ts                       # Web Crypto RFC 6238 TOTP & HMAC-SHA256 tokens
│   └── validation.ts                 # Shared payload validation & initial event seed
├── schema.sql                        # SQLite / Cloudflare D1 database schema
├── wrangler.toml                     # Cloudflare Workers + Static Assets + D1 + R2 config
└── src/
    ├── components/
    │   ├── AdminAuthGate.tsx         # First-run QR setup & 6-digit OTP login UI
    │   ├── AdminDrawer.tsx           # Role-aware event, photo & editor drawer
    │   ├── EditorManagerPanel.tsx    # Admin-only Editor provisioning + QR code UI
    │   ├── CinemaReelStage.tsx       # Full-bleed 100dvh memory reel
    │   ├── CoverflowStage3D.tsx      # Draggable 3D coverflow stage
    │   ├── FullscreenLightbox.tsx    # Swipeable fullscreen lightbox
    │   ├── InteractiveBottomTimeline.tsx # Floating frosted-glass timeline pill
    │   └── PhotoCard3D.tsx           # Bento gallery card
    ├── hooks/useFullscreen.ts        # Native Fullscreen API + idle chrome auto-hide
    ├── services/api.ts               # Typed REST API client
    └── App.tsx                       # Main application shell
```

## License

Released under the [MIT License](./LICENSE).
