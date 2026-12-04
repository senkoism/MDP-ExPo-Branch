# MDP-Expo: Agent Project Guide

> **Read this file fully before writing any code.**
> This file is the source of truth for scope. If a request, idea, or "improvement" is not covered here, **do not build it. Ask first.**

---

## 1. What this project is

**MDP-Expo** is a **web platform for sharing student works (karya) among students of Universitas MDP**. Students upload apps, photos, videos, and papers. Other users browse, search by tags and title, like, comment, share, and save them. Projects have collaboration-style features inspired by Instagram and GitHub.

There are **two versions** of the platform:

- **Internal**: MDP students. Can upload and edit their own posts.
- **External**: outside visitors. **View only.** Must register first to like, comment, or share.

Scale: small student project. **Prefer simple, readable code over clever or scalable architecture.**

---

## 2. Tech stack (fixed)

| Layer | Decision |
|---|---|
| Frontend | **React (Vite) + TypeScript** + React Router, Axios, TanStack Query (optional) |
| UI | **Tailwind CSS + shadcn/ui** |
| Backend | **Express.js**, RESTful API |
| Auth | **JWT + bcrypt**. OTP via **Nodemailer** (with resend OTP) |
| Validation | **Zod** (backend for every request) |
| File upload | **Multer** → **Cloudinary** (photo, video, paper PDF) |
| Database | **MongoDB + Mongoose** (MongoDB Atlas) |
| 3rd-party APIs | **Gemini API** (AI tag/description suggestion), **Nodemailer/SMTP** (OTP and notifications), **GitHub API** (repo info on Post Detail; repo must be public) |
| Deployment | **Vercel** (frontend), **Railway/Render** (backend), **MongoDB Atlas** (DB) |

**Do not swap or add major technology.** No Next.js, Redux, Prisma, PostgreSQL, Firebase, Supabase, Socket.io, or GraphQL unless approved. The **client is TypeScript**; the **server stays JavaScript** (see §9).

### Dependency rule
- **Client allowed by default:** `react`, `react-dom`, `react-router-dom`, `axios`, `@tanstack/react-query` (optional), `tailwindcss`, shadcn/ui and its own dependencies (`lucide-react`, `class-variance-authority`, `clsx`, `tailwind-merge`), `zod` (optional, for forms). **TypeScript tooling (dev):** `typescript`, `@types/react`, `@types/react-dom`, `@types/node`, `typescript-eslint`.
- **Server allowed by default:** `express`, `mongoose`, `zod`, `jsonwebtoken`, `bcrypt`, `multer`, `cloudinary`, `nodemailer`, `cors`, `helmet`, `express-rate-limit`, `dotenv`, `nodemon` (dev).
- **Fonts and icons:** fonts come from a Google Fonts link in `client/index.html` (Bricolage Grotesque, DM Sans). Icons come from `lucide-react` only. No other icon or font library.
- **Do not add any other package without asking.** If you think you need one, state which one and why, then wait for approval.

---

## 3. Scope

### ✅ IN SCOPE (build these)

| # | Feature | Acceptance criteria |
|---|---|---|
| F1 | **Auth** | Register, verify OTP (email), **resend OTP** (60s cooldown), login, logout. Passwords hashed with bcrypt. JWT for sessions. Only verified users can log in. |
| F2 | **Home** | Shows **all posts uploaded by users**, newest first, paginated. Post card shows media preview, title, author, tags. Has prodi tag filter chips. |
| F3 | **Search** | Search by **tags and title** only. Case-insensitive. Shows result count and an empty-result state. Can combine with prodi tag chips. |
| F4 | **Create / edit / delete post** | **Internal users only.** Post types: `app`, `photo`, `video`, `paper`. Upload media or PDF to Cloudinary. Fields: title, description, tags, optional GitHub repo URL, optional collaborators. Only the owner can edit or delete. |
| F5 | **Post Detail** | Shows media, title, description, tags, author, collaborators, GitHub repo info (if public), like/comment/share/save actions, and comments list. |
| F6 | **Interactions** | **Like (toggle), comment, share (count).** Requires login. External users must register first. Guests get a login/register prompt. |
| F7 | **Saved** | Toggle save on a post. Saved page lists the user's saved posts. Empty state required. |
| F8 | **Profile** | Public profile with the user's posts. Owner can edit name, bio, prodi, avatar. |
| F9 | **Notifications** | Created on like, comment, and collaborator invite. List, mark one as read, mark all as read, unread badge. |
| F10 | **AI suggestion (Gemini)** | Internal users can click "Suggest with AI" to get suggested tags and description. User can edit the result. Fails gracefully if Gemini is down. |
| F11 | **Collaboration** | Owner can tag **internal** users as collaborators on a post. Collaborators appear on Post Detail and their profiles, and receive a notification. Plus GitHub repo info on Post Detail (see F5). |

### Prodi tags (fixed)
`#SI` `#TE` `#DKV` `#IF` `#MJ` `#AK`

Posts are categorized per prodi using these tags. Free hashtags are allowed too, but **do not add new prodi tags**.

### ⛔ OUT OF SCOPE (do NOT build, suggest, or scaffold)

- **Direct messaging / chat** (the "message" feature is local-only, a suggestion, and **backlog only**)
- **Faculty division** (Fakultas Ekonomi & Bisnis / Fakultas Ilmu Komputer & Rekayasa). Future planning only. No faculty models, routes, filters, or UI.
- Post types other than `app`, `photo`, `video`, `paper`
- Prodi tags other than the six listed above
- Any backend other than Express, any database other than MongoDB
- Admin panel, CMS, moderation tools
- Payments, ads, analytics, or e-commerce
- Native mobile apps (this is a web project)
- Multi-language switching
- Any feature **not listed in the IN SCOPE table**

### 🟡 Optional extras (implement LAST, only after F1 to F11 are done and working)

| Item | Rule |
|---|---|
| TanStack Query | May be used for data fetching and caching. Use it consistently or not at all. |
| Share button behavior | Copy the post link to the clipboard and increment `shareCount`. No social media SDKs. |
| Light/Dark theme toggle | Define the tokens for **both** themes from Phase 1. Build the moon/sun toggle button LAST. Persist the choice in `localStorage` (key `mdp-theme`), default to the system preference. |

---

## 4. Roles and permissions

| Role | How assigned | Can do |
|---|---|---|
| **Guest** | Not logged in | View Home, Search, Post Detail, Profile |
| **External** | Registered, email domain **not** in `INTERNAL_EMAIL_DOMAINS` | Guest + like, comment, share, save, notifications, edit own profile |
| **Internal** | Registered, email domain **is** in `INTERNAL_EMAIL_DOMAINS` | External + create, edit, delete **own** posts, AI suggestion, be tagged as collaborator |

**Rules**
- Enforce permissions on the **backend**. Frontend checks are only for UX.
- External users must never get upload or edit rights.
- Only the post owner can edit or delete a post.

---

## 5. Screens

Navigation (4 items, from the UI kit): **Home · Search · Saved · Profile**. Desktop and tablet use the top `Navbar`. Phones (below 720px) use the bottom `TabBar`. **Notifications** is a bell icon button in the header with an unread badge. Guests see only Home and Search plus Login/Register buttons; Saved and Profile appear after login. No page mockups are provided, so build every layout from the UI kit components in the design system below. Keep layouts simple, consistent, and responsive.

| # | Screen | Route | Access | Required elements |
|---|---|---|---|---|
| 1 | **Login** | `/login` | public | Email, password, Login button, link to Register |
| 2 | **Register** | `/register` | public | Name, email, password (min. 8), Register button, link to Login |
| 3 | **Verify OTP** | `/verify-otp` | public | OTP input, Verify button, **Resend OTP** with cooldown timer |
| 4 | **Home** | `/` | public | All posts feed, prodi tag chips, pagination or load more, empty state |
| 5 | **Search** | `/search` | public | Search input, prodi tag chips, result count, result list, empty state |
| 6 | **Post Detail** | `/post/:id` | public | Media, title, description, tags, author, collaborators, GitHub repo info, like/comment/share/save, comments |
| 7 | **Create Post** | `/post/new` | internal | Type select, file upload, title, description + "Suggest with AI", tags, optional repo URL, optional collaborators |
| 8 | **Edit Post** | `/post/:id/edit` | owner | Same form as Create, prefilled |
| 9 | **Saved** | `/saved` | auth | Saved posts list, empty state |
| 10 | **Notifications** | `/notifications` | auth | Notification list, mark read, mark all read, empty state |
| 11 | **Profile** | `/profile/:id` | public | Avatar, name, prodi, bio, user's posts |
| 12 | **Edit Profile** | `/profile/edit` | auth | Name, bio, prodi, avatar, Save button |

### Design system (source: `design/MDP_ExPo_UI_Kit.html`)

The UI kit is the **visual reference**. When in doubt, match the kit. Do not invent new colors, fonts, radii, or component styles.

#### Palette (6 colors)

| Name | Hex | Notes |
|---|---|---|
| Black | `#000000` | Dark theme background, text on orange |
| Navy | `#0F2A4A` | Light theme text, dark theme surface |
| Blue | `#11488B` | Light theme primary |
| Orange | `#FF9200` | Light theme accent, dark theme primary |
| Peach | `#F4D4AD` | Soft tint (light), dark theme accent |
| Paper | `#FAF9F6` | Light theme background, dark theme text |

The same six colors do different jobs in each theme.

#### Color tokens (semantic)

| Token | Role | Light | Dark |
|---|---|---|---|
| `--bg` | Page background | `#FAF9F6` | `#000000` |
| `--surface` | Cards, inputs, tab bar | `#FFFFFF` | `#0F2A4A` |
| `--soft` | Hover and selected tint | `rgba(244,212,173,.45)` | `rgba(244,212,173,.10)` |
| `--text` | Main text | `#0F2A4A` | `#FAF9F6` |
| `--muted` | Secondary text, placeholders | `#4B607C` | `#B4C1D3` |
| `--line` | Borders and dividers | `rgba(15,42,74,.18)` | `rgba(250,249,246,.18)` |
| `--hi` | **Primary** (buttons, active nav, active toggles) | `#11488B` | `#FF9200` |
| `--on-hi` | Text/icon on primary | `#FAF9F6` | `#000000` |
| `--alt` | **Accent** (secondary button, badge, avatar) | `#FF9200` | `#F4D4AD` |
| `--on-alt` | Text/icon on accent | `#000000` | `#000000` |
| `--ring` | Focus ring | `#11488B` | `#FF9200` |
| `--shadow` | Card and tab bar shadow | `0 1px 2px rgba(15,42,74,.08), 0 8px 24px -12px rgba(15,42,74,.25)` | `0 1px 2px rgba(0,0,0,.5), 0 8px 24px -12px rgba(0,0,0,.8)` |

Put these tokens in `client/src/index.css`. Keep the token names above so the code can be compared with the kit.

```css
:root {
  --bg: #FAF9F6;  --surface: #FFFFFF;  --soft: rgba(244,212,173,.45);
  --text: #0F2A4A;  --muted: #4B607C;  --line: rgba(15,42,74,.18);
  --hi: #11488B;  --on-hi: #FAF9F6;
  --alt: #FF9200; --on-alt: #000000;
  --ring: #11488B;
  --shadow: 0 1px 2px rgba(15,42,74,.08), 0 8px 24px -12px rgba(15,42,74,.25);
  --r-sm: 8px;  --r-md: 12px;  --r-pill: 999px;
  --font-h: "Bricolage Grotesque", "Trebuchet MS", system-ui, sans-serif;
  --font-b: "DM Sans", system-ui, -apple-system, "Segoe UI", sans-serif;
  color-scheme: light;
}
/* Dark: system preference, unless the user forced light */
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --bg: #000000;  --surface: #0F2A4A;  --soft: rgba(244,212,173,.10);
    --text: #FAF9F6;  --muted: #B4C1D3;  --line: rgba(250,249,246,.18);
    --hi: #FF9200;  --on-hi: #000000;  --alt: #F4D4AD;  --on-alt: #000000;
    --ring: #FF9200;
    --shadow: 0 1px 2px rgba(0,0,0,.5), 0 8px 24px -12px rgba(0,0,0,.8);
    color-scheme: dark;
  }
}
/* Dark: user forced dark */
:root[data-theme="dark"] {
  --bg: #000000;  --surface: #0F2A4A;  --soft: rgba(244,212,173,.10);
  --text: #FAF9F6;  --muted: #B4C1D3;  --line: rgba(250,249,246,.18);
  --hi: #FF9200;  --on-hi: #000000;  --alt: #F4D4AD;  --on-alt: #000000;
  --ring: #FF9200;
  --shadow: 0 1px 2px rgba(0,0,0,.5), 0 8px 24px -12px rgba(0,0,0,.8);
  color-scheme: dark;
}
```

**Wiring rules**
- The theme is the `data-theme="light" | "dark"` attribute on `<html>`. With no saved choice, follow the system preference.
- Expose the tokens to Tailwind as semantic colors: `bg`, `surface`, `soft`, `text`, `muted`, `line`, `primary` (`var(--hi)`), `primary-foreground` (`var(--on-hi)`), `accent` (`var(--alt)`), `accent-foreground` (`var(--on-alt)`), `ring`. (Tailwind v3: `theme.extend.colors`. Tailwind v4: `@theme inline`.)
- Map the shadcn/ui variables to the kit tokens so every shadcn component follows the theme:

| shadcn variable | Kit token |
|---|---|
| `--background` | `var(--bg)` |
| `--foreground`, `--card-foreground`, `--popover-foreground`, `--secondary-foreground` | `var(--text)` |
| `--card`, `--popover` | `var(--surface)` |
| `--primary` | `var(--hi)` |
| `--primary-foreground` | `var(--on-hi)` |
| `--secondary`, `--muted` | `var(--soft)` |
| `--muted-foreground` | `var(--muted)` |
| `--accent` | `var(--alt)` |
| `--accent-foreground` | `var(--on-alt)` |
| `--border`, `--input` | `var(--line)` |
| `--ring` | `var(--ring)` |
| `--radius` | `12px` |

- **No hard-coded colors inside pages or components.** Use the tokens only.
- **Destructive/error color is not in the kit.** Do not add a new color. Show destructive actions (delete post, delete comment) as an outline button plus a confirmation dialog, and ask the owner for a danger color (see §9).

#### Typography

| Use | Font | Spec |
|---|---|---|
| Headings, brand, avatar initials | **Bricolage Grotesque** (600, 700, 800) | `line-height: 1.1`, `letter-spacing: -0.01em` |
| Body, buttons, inputs, labels | **DM Sans** (400, 500, 600) | body `16px / 1.55` |

Sizes: page title `clamp(36px, 6vw, 60px)`, section title `26px`, card title `20px`, body `16px`, small text `14px`, badge `13px`. Load the fonts with the Google Fonts link (`family=Bricolage+Grotesque:wght@600;700;800&family=DM+Sans:wght@400;500;600&display=swap`).

#### Shape, spacing, motion
- **Radii:** `8px` small, `12px` buttons/inputs, `16px` cards, `20px` mobile tab bar, `999px` pills (badges, actions, search, tabs, nav items).
- **Layout:** content container `max-width: 1040px`, side padding `20px`. Post grid: `repeat(auto-fit, minmax(260px, 1fr))` with `20px` gap.
- **Focus:** every interactive element shows `outline: 3px solid var(--ring)` with `2px` offset on `:focus-visible`.
- **Motion:** short transitions (`.12s` to `.25s`). Like/save icon uses a `pop` animation (`.35s`, scale 1 → 1.35 → 1). Respect `prefers-reduced-motion` (disable animation and transitions).
- **Mobile:** `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">` and respect `env(safe-area-inset-top/bottom)`.

#### Icons
Use **Lucide** (`lucide-react`), `20px`, stroke width `2`. Icons used in the kit: `layers` (brand mark), `house`, `compass`/`search`, `bookmark`, `user`, `heart`, `message-circle`, `share-2`, `bell`, `plus`, `check`, `download`, `settings`, `mail`, `star`, `moon`, `sun`, `arrow-right`. Post type fallback icons (derived, not in the kit): `app` → `app-window`, `photo` → `image`, `video` → `video`, `paper` → `file-text`. Icon-only buttons must have an `aria-label`.

#### Components (build once, reuse everywhere)

| Component | File | Spec from the kit |
|---|---|---|
| **Button** | `components/ui/button.tsx` | Variants: `primary` (`--hi` / `--on-hi`), `accent` (`--alt` / `--on-alt`), `outline` (transparent, `2px` border `--text`), `ghost`. Sizes: `sm` 36px, `md` 44px (default), `lg` 52px. `icon` variant is square (44 / 36px). Radius 12px, font DM Sans 600 15px, gap 8px, press scale `.97`, disabled opacity `.4`. **One primary button per view.** |
| **ActionButton** (like, save, comment, share) | `components/ActionButton.tsx` | Pill, height 40px, `1.5px` border `--line`, surface background, font 600 14px. Toggle buttons use `aria-pressed`. Pressed state: border and text `--hi`, background `--soft`, icon filled. Variant `solid` (like): pressed background `--hi` with `--on-hi` text. Shows a count when given. Runs the `pop` animation on toggle. |
| **Input** / **SearchInput** | `components/ui/input.tsx` | Height 46px, radius 12px, `1.5px` border `--line`, surface background, leading Lucide icon, label above (14px, 500). Focus: border `--ring` plus `0 0 0 3px` ring at 25% opacity. `SearchInput` is the same with pill radius. |
| **Switch** | `components/ui/switch.tsx` | Track 48x28, knob 22px. On state uses `--hi`. Visible focus ring. |
| **Tabs** | `components/ui/tabs.tsx` | Pill group on `--soft` background, 4px padding. Tab height 36px, 14px 600. Selected tab: surface background, `--text`, shadow. Use `role="tablist"` / `role="tab"` / `aria-selected`. Use for type filter (All, App, Photo, Video, Paper) and profile sections. |
| **Badge** | `components/ui/badge.tsx` | Pill, height 26px, 13px 600. Variants: `hi`, `alt`, `soft` (soft has a `--line` border). Optional 14px icon. Use `alt` for post type on the card media, `soft` for tags. |
| **TagChip** (derived) | `components/TagChip.tsx` | Selectable prodi/hashtag chip. Off: `Badge soft`. On: `Badge hi`. Used for the prodi filter on Home and Search. |
| **UserAvatar** | `components/UserAvatar.tsx` | 44px circle, `--alt` background, `--on-alt` initials in Bricolage Grotesque 700 16px. Shows the avatar image when `avatarUrl` exists. Optional status dot. |
| **PostCard** | `components/PostCard.tsx` | Card: surface, `1px` border `--line`, radius 16px, `--shadow`. **Media area** 140px high (shows the cover image/preview; fallback uses `--hi` background and the type icon, 48px), post type `Badge alt` at top-left. **Body**: title (Bricolage 20px), short description (muted, 15px), tags. **Footer**: like `ActionButton`, spacer, small `Button` "Open". Whole card is keyboard accessible. |
| **Navbar** (desktop/tablet) | `components/Navbar.tsx` | Sticky top, height 64px, bg `--bg`, bottom border `--line`. Left: brand (`layers` icon in a 32px rounded `--hi` square + "MDP ExPo", Bricolage 800 20px). Right: nav pills (icon + label, 8px 12px padding, pill radius, muted text). Hover: `--soft`. Active (`aria-current="page"`): `--hi` background and `--on-hi` text. Then notification bell and theme toggle (icon `ghost` buttons). |
| **TabBar** (phone) | `components/TabBar.tsx` | 4 equal columns, max width 420px, surface background, `1px` border, radius 20px, `--shadow`, 6px padding. Item: icon above 12px label, muted. Active: `--hi` pill with `--on-hi`. Items: Home, Search, Saved, Profile. |
| **Toast** | `components/ui/toast.tsx` | Fixed bottom center (24px above the safe area), background `--text`, text `--bg`, radius 12px, check icon, `role="status"`, hides after about 2s. Use for success messages ("Changes saved", "Link copied"). |
| **ThemeToggle** (optional, last) | `components/ThemeToggle.tsx` | Ghost icon button, moon in light and sun in dark. Sets `data-theme` on `<html>` and saves `mdp-theme`. Wrap storage access in try/catch. |
| **EmptyState** (derived) | `components/EmptyState.tsx` | Centered Lucide icon, title (Bricolage), muted helper text, optional primary `Button`. Built only from kit tokens. |

**Not in the kit** (dialog, textarea, select, file upload, comment item, skeleton, pagination): use the matching shadcn/ui component, style it only with the tokens above, and keep the same radii, borders, focus ring, and fonts. Do not introduce new colors.

#### Accessibility (from the kit)
- Toggle buttons use `aria-pressed`. Current nav item uses `aria-current="page"`. Toast uses `role="status"`. Tabs use `role="tablist"`.
- Icon-only buttons have an `aria-label`.
- Focus ring visible in both themes. Text contrast stays readable in both themes (use `--text` / `--muted` on `--bg` / `--surface`; `--on-hi` on `--hi`; `--on-alt` on `--alt`).

### UX rules
- Show clear **loading, empty, and error states** on every page.
- When a guest or external user tries a forbidden action, show a login/register prompt or a "students only" message. **Never fail silently.**

---

## 6. Data model

### Mongoose models

| Model | Fields |
|---|---|
| `User` | `name`, `email` (unique), `passwordHash`, `role` (`internal` \| `external`), `prodi` (one of SI, TE, DKV, IF, MJ, AK; optional), `avatarUrl`, `bio`, `isVerified`, `otp` (`codeHash`, `expiresAt`, `lastSentAt`), `savedPosts` ([Post]), timestamps |
| `Post` | `author` (User), `type` (`app` \| `photo` \| `video` \| `paper`), `title`, `description`, `tags` ([String], lowercase, no `#`), `media` ([{ `url`, `publicId`, `resourceType` }]), `repoUrl` (optional, public GitHub only), `collaborators` ([User]), `likes` ([User]), `shareCount`, timestamps |
| `Comment` | `post` (Post), `author` (User), `text`, timestamps |
| `Notification` | `recipient` (User), `actor` (User), `type` (`like` \| `comment` \| `collab_invite`), `post` (Post), `isRead`, timestamps |

**Indexes:** text index on `Post.title` and `Post.tags`; index on `Post.author`, `Post.createdAt`.

**Rules**
- Never return `passwordHash` or `otp` from the API.
- Tags are stored lowercase without `#` and displayed with `#`.
- OTP: 6 digits, stored hashed, expires in 10 minutes, resend cooldown 60 seconds.
- Deleting a post deletes its Cloudinary assets, comments, and related notifications.
- Paginate every list endpoint (default `limit=12`, max `50`).

### API endpoints
Base path `/api`. Response shape: `{ success, data?, message? }`. All errors go through one central `errorHandler`.

| Area | Method + Path | Access |
|---|---|---|
| Auth | `POST /auth/register`, `/auth/verify-otp`, `/auth/resend-otp`, `/auth/login` | public |
| Auth | `GET /auth/me` | auth |
| Posts | `GET /posts`, `GET /posts/search?q=&tags=&type=`, `GET /posts/:id`, `GET /posts/:id/repo` | public |
| Posts | `POST /posts`, `POST /posts/ai-suggest` | internal |
| Posts | `PATCH /posts/:id`, `DELETE /posts/:id` | owner |
| Interactions | `POST /posts/:id/like`, `/posts/:id/comments`, `/posts/:id/share`, `/posts/:id/save` | auth |
| Interactions | `GET /posts/:id/comments` | public |
| Interactions | `DELETE /comments/:id` | comment owner |
| Saved | `GET /saved` | auth |
| Users | `GET /users/:id` | public |
| Users | `PATCH /users/me` | auth |
| Notifications | `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all` | auth |
| Health | `GET /health` | public |

---

## 7. Architecture and conventions

### Folder structure
```text
mdp-expo/
├── client/                        # React + Vite + TypeScript
│   ├── tsconfig.json              # strict mode ON
│   └── src/
│       ├── api/                   # axios instance + typed API functions (the ONLY place calling axios)
│       ├── components/            # Navbar, TabBar, PostCard, ActionButton, TagChip, UserAvatar, EmptyState, ThemeToggle (.tsx)
│       │   └── ui/                # shadcn/ui themed with the tokens (button, input, switch, tabs, badge, toast, ...)
│       ├── context/               # AuthContext.tsx
│       ├── hooks/                 # useX.ts
│       ├── pages/                 # one .tsx file per screen in §5
│       ├── routes/                # router, ProtectedRoute, InternalRoute
│       ├── types/                 # shared types: user.ts, post.ts, comment.ts, notification.ts, api.ts
│       ├── lib/                   # utils, constants (tags, post types, strings)
│       ├── index.css              # design tokens (light + dark), Tailwind base, font setup
│       ├── vite-env.d.ts          # typing for import.meta.env (VITE_API_URL)
│       └── main.tsx
├── server/                        # Express
│   └── src/
│       ├── config/                # env.js, db.js, cloudinary.js, mailer.js
│       ├── models/                # User, Post, Comment, Notification
│       ├── routes/                # auth, posts, comments, users, notifications
│       ├── controllers/           # thin: parse request, call service, send response
│       ├── services/              # otp, github, gemini, notification, upload
│       ├── middleware/            # requireAuth, requireRole, validate, upload, errorHandler
│       ├── validators/            # Zod schemas
│       ├── app.js
│       └── server.js
├── design/
│   └── MDP_ExPo_UI_Kit.html       # visual reference for colors and components (do not ship)
└── mdp-expo.md                    # this file
```

### Environment variables
**`server/.env`**
```text
PORT=5000
MONGODB_URI=
JWT_SECRET=
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASS=
MAIL_FROM=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
GEMINI_API_KEY=
GITHUB_TOKEN=               # optional, raises GitHub rate limit
INTERNAL_EMAIL_DOMAINS=     # comma-separated, ASK OWNER
```
**`client/.env`**
```text
VITE_API_URL=http://localhost:5000/api
```
Never hard-code secrets. Never commit `.env`. Provide `.env.example` files.

### Coding rules
- **Language:** **Client: TypeScript** (`.ts` / `.tsx`, `strict: true`). **Server: JavaScript** (ES modules). Code, identifiers, and comments in **English**.
- **Types (client):** define shared types in `src/types/` (`User`, `Post`, `Comment`, `Notification`, `ApiResponse<T>`, `Role`, `PostType`, `ProdiTag`) so they mirror the models in §6. Type all props, hooks, context values, and API function return values.
- **No shortcuts:** no `any`, no `@ts-ignore`, no non-null `!` assertions without a clear reason. Use `unknown` and narrow it. Use union types for fixed values (e.g. `type PostType = 'app' | 'photo' | 'video' | 'paper'`).
- **Separation:** pages do not call axios directly. Pages → hooks/api → backend. On the server: routes → controllers → services → models.
- **Validation:** every request body, query, and param is validated with Zod before reaching the controller.
- **Security:** hash passwords with bcrypt, protect routes with JWT middleware, use `helmet`, restrict CORS to `CLIENT_URL`, rate-limit auth routes.
- **Reuse components:** build `PostCard`, `TagChip`, `EmptyState`, etc. once and reuse. Don't copy-paste UI.
- **Responsive:** works on mobile, tablet, and desktop. No fixed-pixel page layouts.
- **States:** every list needs loading and empty states. Every image/video needs a fallback.
- **No dead code, no TODO spam, no unused packages.**
- **Small, focused files.** If a file passes about 300 lines, split it.

---

## 8. Commands

```bash
# server
cd server
npm install                    # install dependencies
npm run dev                    # start API with nodemon
npm start                      # start API (production)

# client
cd client
npm install                    # install dependencies
npm run dev                    # start Vite dev server
npm run typecheck              # tsc --noEmit, must pass with no errors
npm run lint                   # must pass with no errors
npm run build                  # type-check + production build → client/dist/
npm run preview                # preview production build
```

---

## 9. Open decisions (defaults the agent must follow until told otherwise)

| Topic | Default |
|---|---|
| **Internal vs external** | Decided by email domain at registration using `INTERNAL_EMAIL_DOMAINS` (env var). Do not hard-code a domain. Ask the owner for the value. |
| **Collaboration (F11)** | Implemented as **tagged collaborators + GitHub repo info**. No follow system, no pull requests, no in-app code hosting. |
| **Prodi tag names** | Show the tag codes only (`#SI`, `#TE`, ...) until the owner provides full prodi names. |
| **Guest visibility** | Guests can see Post Detail including comments and repo info. Actions are blocked. |
| **Saved / Notifications access** | Available to all **logged-in** users (internal and external). |
| **UI language** | Indonesian for user-facing text, kept in one constants file. Code and comments in English. |
| **Navigation items** | The UI kit has 4 nav slots, so use **Home · Search · Saved · Profile**. The kit's sample labels ("Explore", "Liked", "Following", "Popular") are not features. Do not build a Liked page or a follow system. |
| **Danger/error color** | Not defined in the kit. Do not add one. Use outline button + confirmation dialog for destructive actions until the owner provides a color. |
| **TypeScript** | **Client uses TypeScript (strict).** Server stays plain JavaScript. If the owner wants the server in TypeScript too, ask first and migrate as a separate task. |

If a decision here changes, the team updates this table. **Do not silently deviate.**

---

## 10. Build order (follow the phases)

1. **Phase 1: Foundation.** Monorepo setup, client from the **Vite React + TypeScript template** (strict mode, `src/types/`), Tailwind + shadcn/ui, **design tokens (light + dark) in `index.css`, Google Fonts, and the base kit components from §5 (Button, ActionButton, Input, Badge, UserAvatar, Navbar, TabBar, Toast)**, Express app, MongoDB connection, `/health`, error handler, Zod `validate` middleware, folder structure, `.env.example`.
2. **Phase 2: Auth (F1).** User model, register, verify OTP, resend OTP, login, `me`, role assignment, `requireAuth` / `requireRole`, AuthContext, route guards, auth pages.
3. **Phase 3: Posts and Catalog (F2, F4, F5).** Post model, Multer + Cloudinary, create/read/update/delete, Home feed, Post Detail, Create/Edit pages.
4. **Phase 4: Search (F3).** Search endpoint, prodi tag chips, Search page.
5. **Phase 5: Interactions and Saved (F6, F7).** Like, comment, share, save, Saved page, guest prompts.
6. **Phase 6: Profile and Notifications (F8, F9).** Profile pages, notification creation and pages, unread badge.
7. **Phase 7: Collaboration and AI (F10, F11).** Collaborators, GitHub repo info, Gemini suggestion.
8. **Phase 8: Polish and deploy.** Loading/empty/error states, responsiveness, bug fixes, optional extras, manual testing, deploy to Vercel + Railway/Render + Atlas.

Do not start a later phase before the earlier one runs without errors.

---

## 11. Definition of done (per feature)

- [ ] Matches the acceptance criteria in §3 and the screen table in §5
- [ ] Permissions enforced on the **backend** (not only hidden in the UI)
- [ ] All inputs validated with Zod
- [ ] Loading, empty, and error states handled
- [ ] Responsive on mobile and desktop
- [ ] Uses only theme tokens (no hard-coded colors) and the kit components; looks correct in **light and dark**; focus ring is visible
- [ ] Fails gracefully when an external service (Gemini, GitHub, Cloudinary, SMTP) is unavailable
- [ ] `npm run typecheck` passes on the client with **zero errors** and **no `any`**
- [ ] `npm run lint` is clean on client and server
- [ ] No out-of-scope code or packages introduced

### Manual test checklist (Phase 8)
- [ ] Register → receive OTP → verify → login → logout works
- [ ] Resend OTP respects the 60s cooldown; expired OTP is rejected
- [ ] Internal user can upload each type: app, photo, video, paper
- [ ] External user cannot create/edit/delete a post (API returns 403)
- [ ] Guest cannot like/comment/share/save and sees a login prompt
- [ ] Only the owner can edit or delete a post
- [ ] Home shows all users' posts; tag chips filter correctly
- [ ] Search by title and by tag (e.g. `#IF`), plus a no-result case
- [ ] Like toggles; comment appears; share count increments; save toggles
- [ ] Saved page stays in sync; empty state appears when none
- [ ] Notifications are created for like, comment, collaborator invite; mark read works
- [ ] Collaborator tagging works and shows on Post Detail and profiles
- [ ] GitHub repo info shows for a public repo and fails gracefully for private/missing
- [ ] AI suggestion fills tags and description, and stays editable
- [ ] Deleting a post removes its media, comments, and notifications
- [ ] Refresh the page: login persists
- [ ] Production deployment works with env vars set

---

## 12. Agent behavior rules

1. **Stay in scope.** Build only what §3 lists. When unsure whether something is in scope, assume it is **not** and ask.
2. **No surprise dependencies, no surprise architecture changes.**
3. **Follow the screen and route table and the UI kit.** Do not rename routes, add pages, or change flows. Do not invent new colors, fonts, or component styles.
4. **Keep it simple.** This is a student project, so avoid over-engineering (no microservices, no heavy abstractions, no code generation).
5. **Do not build backlog items.** No chat, no faculty features. Do not scaffold or stub them either.
6. **Be honest about gaps.** If something can't be done within scope, say so instead of faking it.
7. **Change only what was asked.** When fixing a bug or building one feature, don't refactor unrelated files.
8. **Report at the end of each task:** what changed, which files, how to run or verify it, and anything that needs a decision.
9. **Never delete or overwrite** existing models, migrations, or user-facing strings in bulk without confirmation.
10. **Ask the owner** about anything marked "ASK OWNER" or listed in §9 before building around it.
