# MDP-Expo: Agent Project Guide

> **Read this file fully before writing any code.**
> This file is the source of truth for scope. If a request, idea, or "improvement" is not covered here, **do not build it. Ask first.**

---

## 1. What this project is

**MDP-Expo** is a **web platform for sharing student works (karya) among students of Universitas Multi Data Palembang (MDP)**. Students post apps, projects, photos, videos, and papers. A post can be as light as a short text plus a GitHub or project link (like a post on X or Threads), so **media is optional**. Other users browse the timeline, explore posts in a masonry grid, search by tags and title, like, comment, share, and save them. Projects have collaboration-style features inspired by Instagram and GitHub.

The UI mixes three references (see §5): **LinkedIn** (page shell and profile header), **X** (timeline, composer, post style, settings), and **Instagram** (Explore-style search grid and profile tab bar). They are **style references only, not feature lists**.

There are **two versions** of the platform:

- **Internal**: MDP students. Can post and edit their own posts.
- **External**: outside visitors. **View only.** Must register first to like, comment, share, or save.

The UI therefore has two views, **Internal** and **External** (plus the logged-out **Guest** state). It is **one app with one set of routes**. The UI adapts to the role (see "Views by role" in §5).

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
| 3rd-party APIs | **Gemini API** (AI post drafting), **Nodemailer/SMTP** (OTP and notifications), **GitHub API** (repo info on Post Detail; repo must be public) |
| Deployment | **Vercel** (frontend), **Railway/Render** (backend), **MongoDB Atlas** (DB) |

**Do not swap or add major technology.** No Next.js, Redux, Prisma, PostgreSQL, Firebase, Supabase, Socket.io, or GraphQL unless approved. **Both client and server use TypeScript** (`strict: true`, see §9).

### Dependency rule
- **Client allowed by default:** `react`, `react-dom`, `react-router-dom`, `axios`, `@tanstack/react-query` (optional), `tailwindcss`, shadcn/ui and its own dependencies (`lucide-react`, `class-variance-authority`, `clsx`, `tailwind-merge`), `zod` (optional, for forms). **TypeScript tooling (dev):** `typescript`, `@types/react`, `@types/react-dom`, `@types/node`, `typescript-eslint`.
- Tambahkan `react-easy-crop` (hanya untuk crop avatar).
- **Server allowed by default:** `express`, `mongoose`, `zod`, `jsonwebtoken`, `bcrypt`, `multer`, `cloudinary`, `nodemailer`, `cors`, `helmet`, `express-rate-limit`, `dotenv`.
- **Server dev tooling:** `typescript`, `tsx`, `@types/node`, `@types/express`, `@types/cors`, `@types/jsonwebtoken`, `@types/bcrypt`, `@types/multer`, `@types/nodemailer`, and `oxlint` (same linter as the client). No HTTP client package on the server: use Node's built-in `fetch` for Gemini and GitHub, and Cloudinary's `upload_stream` with Multer memory storage (no extra storage package).
- **Fonts and icons:** fonts come from a Google Fonts link in `client/index.html` (Bricolage Grotesque, DM Sans). Icons come from `lucide-react` only. No other icon or font library.
- **Do not add any other package without asking.** If you think you need one, state which one and why, then wait for approval.
- **MDP student lookup** (`NPM_LOOKUP_URL`, used only to verify an NPM at internal registration)

---

## 3. Scope

### ✅ IN SCOPE (build these)

| # | Feature | Acceptance criteria |
|---|---|---|
| F1 | **Auth** | Register, verify OTP (email), **resend OTP** (60s cooldown), login, logout. Passwords hashed with bcrypt. JWT for sessions. Only verified users can log in. Internal registrations also need an NPM from the student roster (§6). After login or register the user returns to the page they came from (default Beranda). |
| F2 | **Home (timeline)** | X-style timeline of **all posts uploaded by users**, newest first, loaded with a "load more" button. Each post is a `PostItem` row. Internal users see a composer trigger at the top. Has prodi tag filter chips. Pinned posts get no special treatment on Home. |
| F3 | **Explore (Jelajahi)** | Instagram Explore style: centered search pill, type tabs, prodi chips, and a **masonry grid** of `PostTile`s showing other users' projects, photos, videos, and papers. Search by **tags and title** only, case-insensitive, partial match. An empty query shows the explore feed (all posts, newest first). Shows result count when a query or filter is active, and an empty-result state. Can combine with prodi tag chips. |
| F4 | **Create / edit / delete post** | **Internal users only.** Done in the **Composer dialog** (§5), opened with the **`+` Post button**. No separate route. **The student does not pick a post type.** The type (`app`, `photo`, `video`, `paper`) is **derived automatically** (see `derivePostType` in §6). Fields: title, description (the post text), tags, optional **links** (GitHub, project, or any website; up to 3; all treated as the same kind of link), optional media, optional collaborators. **A post needs a title, a description, and at least one of: media or a link** (a link-only post is valid). **Media rules:** one kind per post: 1 to 4 images, or 1 video, or 1 PDF. Files upload to Cloudinary. Only the owner can edit or delete. In edit mode the media is locked and the type is re-derived (§9). |
| F5 | **Post Detail** | X-style thread view: expanded post, media, title, description, tags, author, collaborators, links (a public GitHub repo link also shows repo info), like/comment/share/save actions, comment box, and comments list. |
| F6 | **Interactions** | **Like (toggle), comment, share (count).** Requires login. External users must register first. Guests get the `LoginPrompt` modal (§5). |
| F7 | **Saved** | Toggle save on any post. Saved posts are listed in the **Saved tab of the user's own profile**. That tab is **private** (only the owner sees it). Empty state required. |
| F8 | **Profile** | Public profile `/profile/:id`. LinkedIn-style header (banner, overlapping avatar, name, headline, prodi, joined date, counts, bio). Tabs: **Posts** (X-style rows, pinned post first), **Saved** (owner only), **Collaboration** (posts where this user is tagged as a collaborator). Owner sees an "Edit profil" button that opens Settings. Which tabs show depends on the role (see "Views by role"). |
| F9 | **Notifications** | Created on like, comment, and collaborator invite. List, mark one as read, mark all as read, unread badge. |
| F10 | **AI draft (Gemini)** | Internal users click the AI button in the Composer, describe their project in a few sentences (the context), and the AI writes a **draft** (title, description, tags) into the form. The student reviews and edits it and **posts it themselves**. The AI never posts, saves, or edits a post by itself, and never attaches files or links. Fails gracefully if Gemini is down. |
| F11 | **Collaboration** | Owner can tag **internal** users as collaborators on a post (picker searches internal users). Collaborators appear on Post Detail and in the **Collaboration tab** of their profile, and receive a notification. Plus GitHub repo info on Post Detail (see F5). |
| F12 | **Pin a post** | An owner can pin **exactly 1** of their own posts to their profile. The pinned post shows first in the Posts tab with a "Disematkan" label. Pinning another post asks for confirmation and replaces the old pin. Owner can unpin. Deleting the pinned post clears the pin. |
| F13 | **Settings** | `/settings` (logged-in users) with two tabs: **Profil** (edit name, bio, avatar; the prodi is shown read-only because it comes from the NPM) and **Akun** (email and role shown read-only, Logout button). Avatar dipotong sebelum disimpan: rasio 1:1, pratinjau bulat, zoom 1 sampai 3. Nothing else. |
| F14 | **Campus info card** | The `RightRail` shows a `CampusCard` below "Jelajahi prodi" with fixed links (mdp.ac.id, simponi.mdp.ac.id, spon.mdp.ac.id), the campus email, and the Facebook, Instagram, and YouTube handles. Static data from constants, links open in a new tab. |
| F15 | **Report post** | Logged-in users (internal/external) can report other users' posts from the `⋯` menu (`POST /api/posts/:id/report`, 1 report per user per post, stored in `reports`). Guests see `LoginPrompt`. |

### Prodi tags (fixed)
`#SI` `#TE` `#DK` `#IF` `#MJ` `#AK`

Posts are categorized per prodi using these tags. Free hashtags are allowed too, but **do not add new prodi tags**.

### ⛔ OUT OF SCOPE (do NOT build, suggest, or scaffold)

- **Direct messaging / chat** (the "message" feature is local-only, a suggestion, and **backlog only**)
- **Faculty division** (Fakultas Ekonomi & Bisnis / Fakultas Ilmu Komputer & Rekayasa). Future planning only. No faculty models, routes, filters, or UI.
- **Follow system** (followers, following, "You might like", feed by following), **@username handles**
- **Features of the reference apps that are not in the table above:** reposts/quotes, polls, GIFs, emoji picker, drafts, scheduled posts, location, view counts/analytics, trending topics, stories, highlights, Reels tab, LinkedIn connections/jobs/endorsements/"Open to work"
- **Custom profile banner upload** (the banner is a fixed token-colored band)
- **Separate apps, routes, or layouts per role.** One app; the UI adapts to Internal / External / Guest.
- **More Settings options:** change password, delete account, notification preferences, privacy options
- Post types other than `app`, `photo`, `video`, `paper`, and any user-chosen post type (the type is derived)
- **AI that posts, saves, or edits a post by itself** (the AI only fills a draft in the form)
- Prodi tags other than the six listed above
- Any backend other than Express, any database other than MongoDB
- Admin panel, CMS, moderation tools
- Payments, ads, analytics, or e-commerce
- Native mobile apps (this is a web project)
- Multi-language switching
- Any feature **not listed in the IN SCOPE table**

### 🟡 Optional extras (implement LAST, only after F1 to F14 are done and working)

| Item | Rule |
|---|---|
| TanStack Query | May be used for data fetching and caching. Use it consistently or not at all. |
| Share button behavior | Copy the post link to the clipboard and increment `shareCount`. No social media SDKs. |
| Light/Dark theme toggle | Define the tokens for **both** themes from Phase 1. Build the moon/sun toggle button LAST (in the sidebar footer on desktop/tablet, and in the Settings title bar on phones). Persist the choice in `localStorage` (key `mdp-theme`), default to the system preference. |

---

## 4. Roles and permissions

| Role | How assigned | Can do |
|---|---|---|
| **Guest** | Not logged in | Read-only: see Beranda, Jelajahi, and Profile pages, and open a shared post link (`/post/:id`). Every action, and opening a post's detail from the app, shows the `LoginPrompt` |
| **External** | Registered, email domain **not** in `INTERNAL_EMAIL_DOMAINS` | Guest + like, comment, share, save, notifications, Settings (edit own profile) |
| **Internal** | Registered, email domain **is** in `INTERNAL_EMAIL_DOMAINS` | External + create, edit, delete, pin **own** posts, AI draft, be tagged as collaborator |

**Rules**
- Enforce permissions on the **backend**. Frontend checks are only for UX.
- External users must never get posting, editing, or pinning rights.
- Only the post owner can edit, delete, or pin a post.
- The Saved tab and `GET /saved` are private to the logged-in owner.
- `prodi` comes from the NPM and **can never be edited**.

---

## 5. Screens

### Reference mix (style only, not features)

| Area | Reference | Take this | Do NOT take |
|---|---|---|---|
| Desktop navigation | **Simponi** (`simponi.mdp.ac.id`, MDP's own system) | Left sidebar of icons, **collapsed by default**, expandable to icon + label, active item as a filled rounded rectangle, toggle button at the top, content area that resizes | Its blue color scheme (use tokens), the top header band, nested sub-menus |
| Page shell, profile header | **LinkedIn** | Left rail with a mini-profile card, right rail, profile banner with overlapping avatar and headline | Top navbar, connections, jobs, endorsements, "Open to", messaging |
| Home timeline, composer, post rows, post detail, notifications, settings | **X** | Flat rows separated by lines, composer dialog, action row, thread-style post detail, settings tabs | Follow system, reposts, polls, GIFs, drafts, scheduling, views, trends, @handles |
| Search, profile tabs, **phone navigation** | **Instagram** | Centered pill search, borderless media tiles with a corner type icon, icon-only underlined tabs, phone header (`+` left, brand center, bell right), icons-only bottom bar | Reels, stories, highlights, DMs, followers |

### Layout and navigation

**Navigation items:** **Beranda · Jelajahi · Notifikasi · Profil · Pengaturan**, plus the **`+` Posting button** (internal view only). Saved is **not** a nav item (it is a profile tab). Guests see Beranda and Jelajahi plus Masuk/Daftar. All labels are Indonesian (see "UI language and names").

**Desktop and tablet (720px and up): `Sidebar`, Simponi style**
- Left, full height, **icons only by default**. A toggle button at the top expands it to icon + label and collapses it back. Collapsed 72px, expanded 240px. The choice persists (`localStorage` key `mdp-sidebar`). The sidebar **pushes** the content area; it does not overlay it.
- **No top navbar** on desktop. The `+` Post button is the first item of the sidebar.

**Phone (below 720px): Instagram style**
- `MobileHeader` (56px, sticky top): `+` on the left (internal only), brand in the center, bell and settings gear on the right.
- `TabBar` (fixed bottom, **icons only**): Home, Search, Profile.
- No sidebar. Page content has bottom padding for the TabBar and the safe area.

**Main region (720px and up):** the area right of the sidebar. It is a size container with side padding `20px` and centered content (`max-width: 1200px`, Search `1040px`). The rails show or hide by the **main region's width**, using plain CSS `@container` queries (no plugin), so expanding the sidebar never breaks the layout:

| Main region width | Home | Post Detail, Profile |
|---|---|---|
| 1200px and up | `LeftRail` (240) + timeline (`minmax(0, 600px)`) + `RightRail` (280), `20px` gaps | timeline + `RightRail` |
| 940px to 1199px | timeline + `RightRail` (`LeftRail` hidden) | timeline + `RightRail` |
| below 940px | timeline only, max 600px, centered | timeline only |

- **Notifications, Settings:** always one centered column, max 600px. **Explore:** full-width container. **Auth pages (Login, Register, Verify OTP) have no app chrome at all:** no Sidebar, no MobileHeader, no TabBar, no rails. Only a centered card (max 420px) on `--bg`, with the brand on top and a muted link "Lanjut sebagai tamu" to `/`.
- Rails use `position: sticky; top: 20px`. Sub-page title bars use the `PageHeader` component (Post Detail, Notifications, Settings): sticky at `top: 0` on desktop and directly under the `MobileHeader` on phones, never overlapping it.
- **Timeline column (720px and up):** `1px --line` border on the left and right, no radius, no shadow. Rows are separated by `1px --line`. On phones the column is full width with no side borders.

No page mockups are provided, so build every layout from the components in the design system below. Keep layouts simple, consistent, and responsive.

| # | Screen | Route | Access | Layout | Required elements |
|---|---|---|---|---|---|
| 1 | **Login** | `/login` | public | auth card, no app chrome | Email, password, Login button, link to Register |
| 2 | **Register** | `/register` | public | auth card, no app chrome | Name, email, password (min. 8), **NPM (appears only when the email domain is internal)**, Register button, link to Login |
| 3 | **Verify OTP** | `/verify-otp` | public | auth card, no app chrome | OTP input, Verify button, **Resend OTP** with cooldown timer |
| 4 | **Home** | `/` | public | timeline + rails | Composer trigger (internal only), prodi tag chips, timeline of `PostItem` rows, load more, empty state |
| 5 | **Explore** | `/explore` | public | Explore | Search pill, type tabs, prodi chips, result count, `MasonryGrid` of `PostTile`, load more, empty state |
| 6 | **Post Detail** | `/post/:id` | public | timeline + right rail | Back bar, expanded post, collaborators, GitHub repo info, link cards, actions, comment box, comments |
| 7 | **Notifications** | `/notifications` | auth | one column | Notification list, mark read, mark all read, empty state |
| 8 | **Profile** | `/profile/:id` | public | timeline + right rail | `ProfileHeader`, `ProfileTabs`, tab content (Posts, Saved, Collaboration) |
| 9 | **Settings** | `/settings` | auth | one column | Tabs **Profil** (name, bio, prodi, avatar, Save) and **Akun** (email, role, Logout) |

**Composer (create + edit post) is a dialog, not a route.** It opens from the `+` button (sidebar on desktop/tablet, `MobileHeader` on phones), the Home composer trigger, and "Edit" in a post's menu. See "Screen specs".

**Removed from the previous version. Do not recreate:** `/post/new`, `/post/:id/edit`, `/saved`, `/profile/edit`.

### UI language and names

**All user-visible text is Indonesian**: menus, buttons, tabs, labels, placeholders, toasts, dialogs, empty states, error messages, `aria-label`s, `title`s, and the temporary dev role switch. Keep every string in one constants file; **no hard-coded text in components**. Exceptions: the brand "MDP ExPo", the word "Paper", and the hashtag codes (`#SI`, ...). Code, identifiers, and comments stay English. Where this guide writes an English name for a screen or nav item (Home, Search, ...), the UI label is the Indonesian one below.

| Route | Page file (no "Page" suffix) | Nav label (sidebar, tab bar) |
|---|---|---|
| `/` | `Home.tsx` | Beranda |
| `/explore` | `Explore.tsx` | Jelajahi |
| `/post/:id` | `PostDetail.tsx` | (title "Postingan") |
| `/notifications` | `Notifications.tsx` | Notifikasi |
| `/profile/:id` | `Profile.tsx` | Profil |
| `/settings` | `Settings.tsx` | Pengaturan |
| `/login`, `/register`, `/verify-otp` | `Login.tsx`, `Register.tsx`, `VerifyOtp.tsx` | Masuk, Daftar |

**Search was renamed to Explore.** The old `/search` route no longer exists. (The backend endpoint `GET /posts/search` keeps its name because it searches.) Other labels: the `+` button "Posting"; theme "Tema" (Terang / Gelap); roles "Internal", "Eksternal", "Tamu" (guest); post types "Aplikasi", "Foto", "Video", "Paper"; sidebar toggle "Perluas menu" / "Ciutkan menu". If a page name clashes with a Lucide icon (`Home`, `Settings`), import the icon under another name (`HomeIcon`, `SettingsIcon`).

### Views by role (Internal, External, Guest)

One app, one set of routes. The UI adapts to a `viewRole` (`internal` | `external` | `guest`, where guest = not logged in), exposed by `AuthContext`. **Hiding UI is only UX. The backend enforces every permission (§4).**

| UI element | Internal | External | Guest |
|---|---|---|---|
| `+` Post button (sidebar / `MobileHeader`) | ✅ | ❌ | ❌ |
| Home composer trigger | ✅ | ❌ | ❌ |
| Like, comment, share, save | ✅ | ✅ | ❌ (`LoginPrompt` modal) |
| Open a post's detail from a tile or row | ✅ | ✅ | ❌ (`LoginPrompt` modal) |
| Open a shared post link (`/post/:id`) directly | ✅ | ✅ | ✅ read-only (every action opens `LoginPrompt`) |
| Beranda (`/`) | ✅ | ✅ | ✅ read-only (actions and detail open the `LoginPrompt`) |
| Post `ellipsis` menu (Edit, Pin, Delete) | owner only | ❌ (owns no posts) | ❌ |
| Composer: AI draft, collaborator picker | ✅ | ❌ | ❌ |
| Can be tagged as collaborator, can pin | ✅ | ❌ | ❌ |
| Notifications (bell) | ✅ | ✅ | ❌ |
| Sidebar items | Posting, Beranda, Jelajahi, Notifikasi, Profil, Pengaturan | Beranda, Jelajahi, Notifikasi, Profil, Pengaturan | Beranda, Jelajahi, Masuk, Daftar |
| Phone `TabBar` | Beranda, Jelajahi, Profil | Beranda, Jelajahi, Profil | Beranda, Jelajahi |
| `LeftRail` card | MiniProfileCard | MiniProfileCard | JoinCard |
| Own profile tabs | Posts, Saved, Collaboration | Saved only | n/a |
| Someone else's profile tabs | internal user: Posts, Collaboration | external user: no tabs, `EmptyState` "Pengguna eksternal belum memiliki postingan" | same as logged in |
| Profile headline | `#PRODI · Universitas Multi Data Palembang` | "Pengunjung eksternal" | n/a |
| Settings (`/settings`) | Profil (name, bio, avatar; prodi **read-only** from the NPM) + Akun (with NPM) | Profil (name, bio, avatar, no prodi row) + Akun | redirect to `/login` |
| Settings > Akun role label | "Internal" | "Eksternal" | n/a |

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
| `--ok` / `--on-ok` | **Green**, only for the "Ya" button of `ConfirmDialog` (proposed values, the owner may change them) | `#157F3B` / `#FAF9F6` | `#4ADE80` / `#000000` |
| `--bad` / `--on-bad` | **Red**, only for the "Tidak" button of `ConfirmDialog` (proposed values) | `#C62828` / `#FAF9F6` | `#FF6B6B` / `#000000` |
| `--shadow` | Card and tab bar shadow | `0 1px 2px rgba(15,42,74,.08), 0 8px 24px -12px rgba(15,42,74,.25)` | `0 1px 2px rgba(0,0,0,.5), 0 8px 24px -12px rgba(0,0,0,.8)` |

Put these tokens in `client/src/index.css`. Keep the token names above so the code can be compared with the kit.

```css
:root {
  --bg: #FAF9F6;  --surface: #FFFFFF;  --soft: rgba(244,212,173,.45);
  --text: #0F2A4A;  --muted: #4B607C;  --line: rgba(15,42,74,.18);
  --hi: #11488B;  --on-hi: #FAF9F6;
  --alt: #FF9200; --on-alt: #000000;
  --ring: #11488B;
  --ok: #157F3B;  --on-ok: #FAF9F6;  --bad: #C62828;  --on-bad: #FAF9F6;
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
  --ok: #4ADE80;  --on-ok: #000000;  --bad: #FF6B6B;  --on-bad: #000000;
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
  --ok: #4ADE80;  --on-ok: #000000;  --bad: #FF6B6B;  --on-bad: #000000;
  --shadow: 0 1px 2px rgba(0,0,0,.5), 0 8px 24px -12px rgba(0,0,0,.8);
  color-scheme: dark;
}
```

**Wiring rules**
- The theme is the `data-theme="light" | "dark"` attribute on `<html>`. With no saved choice, follow the system preference.
- Expose the tokens to Tailwind as semantic colors: `bg`, `surface`, `soft`, `text`, `muted`, `line`, `primary` (`var(--hi)`), `primary-foreground` (`var(--on-hi)`), `accent` (`var(--alt)`), `accent-foreground` (`var(--on-alt)`), `ring`, `ok` / `ok-foreground`, `bad` / `bad-foreground`. (Tailwind v3: `theme.extend.colors`. Tailwind v4: `@theme inline`.)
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
- **Green and red exist only for confirmations.** `--ok` (green) and `--bad` (red) are used **only** by the buttons of `ConfirmDialog` ("Ya" = green, "Tidak" = red). Nowhere else (no red error banners, no green success text). Destructive actions (delete post, delete comment) stay outline buttons that open a `ConfirmDialog`. No other new colors.

#### Typography

| Use | Font | Spec |
|---|---|---|
| Headings, brand, avatar initials | **Bricolage Grotesque** (600, 700, 800) | `line-height: 1.1`, `letter-spacing: -0.01em` |
| Body, buttons, inputs, labels | **DM Sans** (400, 500, 600) | body `16px / 1.55` |

Sizes: page title `clamp(36px, 6vw, 60px)`, section title `26px`, card title `20px`, body `16px`, small text `14px`, badge `13px`. Load the fonts with the Google Fonts link (`family=Bricolage+Grotesque:wght@600;700;800&family=DM+Sans:wght@400;500;600&display=swap`).

#### Shape, spacing, motion
- **Radii:** `8px` small, `12px` buttons/inputs, `16px` cards, `20px` mobile tab bar, `999px` pills (badges, actions, search, tabs, nav items).
- **Layout:** see "Layout and navigation" above. Shell pages use a `max-width: 1200px` container, Search uses `max-width: 1040px`, side padding `20px`. The old card grid (`auto-fit, minmax(260px, 1fr)`) is replaced by the timeline column and `MasonryGrid`.
- **Focus:** every interactive element shows `outline: 3px solid var(--ring)` with `2px` offset on `:focus-visible`.
- **Motion:** short transitions (`.12s` to `.25s`). Like/save icon uses a `pop` animation (`.35s`, scale 1 → 1.35 → 1). Respect `prefers-reduced-motion` (disable animation and transitions).
- **Mobile:** `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">` and respect `env(safe-area-inset-top/bottom)`.

#### Icons
Use **Lucide** (`lucide-react`), `20px`, stroke width `2`. Icons used in the kit: `layers` (brand mark), `house`, `compass`/`search`, `bookmark`, `user`, `heart`, `message-circle`, `share-2`, `bell`, `plus`, `check`, `download`, `settings`, `mail`, `star`, `moon`, `sun`, `arrow-right`. Post type fallback icons (derived, not in the kit): `app` → `app-window`, `photo` → `image`, `video` → `video`, `paper` → `file-text`. Other derived icons: `arrow-left`, `x`, `ellipsis`, `pin`, `paperclip`, `git-branch` (repo), `link` (project), `external-link`, `hash`, `user-plus`, `sparkles` (AI), `play`, `images`, `layout-list`, `users`, `calendar`, `check-check`, `lock`, `globe`, `mail`, `zoom-in`, `zoom-out`. **Do not use brand icons** (no GitHub/Instagram/X logos). If a Lucide name does not exist in the installed version, pick the closest icon and report it. Icon-only buttons must have an `aria-label`.

#### Components (build once, reuse everywhere)

| Component | File | Spec from the kit |
|---|---|---|
| **Button** | `components/ui/button.tsx` | Variants: `primary` (`--hi` / `--on-hi`), `accent` (`--alt` / `--on-alt`), `outline` (transparent, `2px` border `--text`), `ghost`. Sizes: `sm` 36px, `md` 44px (default), `lg` 52px. `icon` variant is square (44 / 36px). Radius 12px, font DM Sans 600 15px, gap 8px, press scale `.97`, disabled opacity `.4`. **One primary button per view.** |
| **ActionButton** (like, save, comment, share) | `components/ActionButton.tsx` | Pill, height 40px, `1.5px` border `--line`, surface background, font 600 14px. Toggle buttons use `aria-pressed`. Pressed state: border and text `--hi`, background `--soft`, icon filled. Variant `solid` (like): pressed background `--hi` with `--on-hi` text. Variant **`bare`** (derived, used in `PostItem` and Post Detail action rows, X style): no border, no background, `--muted` icon and count, hover `--soft`, pressed = icon and count `--hi` with filled icon. Shows a count when given. Runs the `pop` animation on toggle. |
| **Input** / **SearchInput** | `components/ui/input.tsx` | Height 46px, radius 12px, `1.5px` border `--line`, surface background, leading Lucide icon, label above (14px, 500). Focus: border `--ring` plus `0 0 0 3px` ring at 25% opacity. `SearchInput` is the same with pill radius. |
| **Switch** | `components/ui/switch.tsx` | Track 48x28, knob 22px. On state uses `--hi`. Visible focus ring. |
| **Tabs** | `components/ui/tabs.tsx` | Pill group on `--soft` background, 4px padding. Tab height 36px, 14px 600. Selected tab: surface background, `--text`, shadow. Use `role="tablist"` / `role="tab"` / `aria-selected`. Use for the type filter on Search (All, App, Photo, Video, Paper) and the Settings tabs. **Not** used for profile tabs (see `ProfileTabs`). |
| **Badge** | `components/ui/badge.tsx` | Pill, height 26px, 13px 600. Variants: `hi`, `alt`, `soft` (soft has a `--line` border). Optional 14px icon. Use `alt` for post type on the card media, `soft` for tags. |
| **TagChip** (derived) | `components/TagChip.tsx` | Selectable prodi/hashtag chip. Off: `Badge soft`. On: `Badge hi`. Used for the prodi filter on Home and Search. |
| **UserAvatar** | `components/UserAvatar.tsx` | Circle, `--alt` background, `--on-alt` initials in Bricolage Grotesque 700. Shows the avatar image when `avatarUrl` exists. Sizes: `sm` 32px, `md` 44px (default, timeline), `lg` 56px (mini-profile card), `xl` 96px phone / 120px ≥720px (profile header). Optional status dot. |
| **PostItem** (derived, X style) | `components/PostItem.tsx` | Timeline row, **not a card**: padding `16px 20px`, bottom border `1px --line`, hover `--soft`, no shadow. `UserAvatar md` on the left, content column on the right (12px gap). **Optional label line** (profile only, pinned): `pin` icon 14px + "Disematkan", muted 13px. **Header line:** author name (DM Sans 600 15px), `#PRODI` muted 14px, "·", relative time (muted; use `Intl.RelativeTimeFormat('id')`), and on the far right an `ellipsis` ghost icon button with a dropdown **for the owner only** (Edit, Sematkan/Lepas sematan, Hapus; Hapus uses outline + `ConfirmDialog`). **Body, in order:** title (Bricolage 20px) → description (DM Sans 16px/1.55, `white-space: pre-wrap`, clamped to 6 lines with a "Selengkapnya" link to Post Detail) → tags row (`Badge alt` with the type icon and label first, then `Badge soft` tags that link to `/explore?tags=`) → media → `LinkCard`s (repo, then project) → action row. **Media:** 1 image = full width, max-height 420px; 2 images = 2 columns; 3 to 4 images = 2x2 grid; radius 16px, `1px --line` border, `object-fit: cover`. Video = `<video controls preload="metadata">`. Paper = a `LinkCard`-style row with `file-text` icon, title, "PDF" and opens the file in a new tab. Every media has a fallback (`--hi` background + 48px type icon). **Action row** (`ActionButton bare`): comment (count, goes to Post Detail), like (`heart`, count), share (`share-2`, count), and save (`bookmark`, pushed to the right). The title is a real `Link` to `/post/:id`; clicking empty row space also navigates (mouse only). Description and all user text render as **plain text, never as HTML**. **Guests:** like, comment, share, save, the title link, and a click on the row open the `LoginPrompt` (action-specific) instead of acting or navigating. |
| **PostTile** (derived, Instagram style) | `components/PostTile.tsx` | Borderless link tile for the masonry grid, radius `12px`, overflow hidden. **Cover:** first image, `object-fit: cover`, `aspect-ratio` = media width / height **clamped to 0.6 to 1.5** (unknown = 1). Video with no poster uses the Cloudinary video URL with a `.jpg` extension. **Fallback (no image, e.g. link-only `app` or `paper`):** `--hi` background, `--on-hi` text, type icon 48px, title in Bricolage 20px clamped to 4 lines, padding 16px; aspect `1 / 1` for `app` and `3 / 4` for `paper`. **Corner icon** (top-right, 8px inset, `Badge alt` icon-only): video → `play`, 2+ images → `images`, paper → `file-text`, `app` → `app-window`, single photo → none. **Hover/focus-visible overlay (desktop):** background `color-mix(in srgb, var(--bg) 85%, transparent)`, title (Bricolage 16px, 2 lines), and `heart` + `message-circle` counts. No overlay on touch. Whole tile is a `Link` to `/post/:id` with `aria-label` = title. For guests a click opens the `LoginPrompt` ("detail") and does not navigate. |
| **MasonryGrid** | `components/MasonryGrid.tsx` | Generic, **no masonry package**. Columns depend on the **grid container's own width** (use `ResizeObserver`, not the viewport, because the sidebar changes the available width): **2** below 560px, **3** from 560px to 899px, **4** from 900px. Gap `8px`. Items are placed **in order, each into the currently shortest column**, using an estimated height of `1 / aspect` (`getAspect(item)` prop, same clamp as `PostTile`). Appending a page must not move earlier items. Each column is a flex column. |
| **LinkCard** (derived) | `components/LinkCard.tsx` | Whole card is an `<a target="_blank" rel="noopener noreferrer">`. Border `1px --line`, radius 16px, padding 12px, surface background. Left: 36px rounded `--soft` square with an icon (`git-branch` when the URL is a GitHub repo `https://github.com/<owner>/<repo>`, otherwise `link`). Middle: primary line (GitHub repo = `owner/name`, any other link = hostname) 15px 600, secondary line = URL, muted 14px, truncated. Right: `external-link` icon 16px. **No network call** (no API, no scraping). The richer GitHub info (stars, forks, language, description, updated) shows only on Post Detail. |
| **Sidebar** (≥720px, Simponi style) | `components/Sidebar.tsx` | Left, full viewport height (`position: sticky; top: 0; height: 100dvh`), bg `--surface`, `1px --line` right border, padding 12px. **Collapsed (default) 72px, expanded 240px**, width transition `.2s` (none with reduced motion). State in `localStorage` key `mdp-sidebar` (`collapsed` \| `expanded`), wrapped in try/catch. It pushes the main region. **Top row:** collapsed = only the toggle (ghost icon button, `panel-left-open`, `aria-label` "Perluas menu"); expanded = brand (`layers` icon in a 32px rounded `--hi` square + "MDP ExPo", Bricolage 800 20px) and the toggle (`panel-left-close`, "Ciutkan menu"). The toggle has `aria-expanded`. **Items:** rows 48px high, radius 12px, icon 20px, label DM Sans 600 15px. Collapsed = icon centered, label hidden visually, each item keeps `aria-label` and `title`. Hover `--soft`. Active (`aria-current="page"`) = `--hi` background with `--on-hi` (like Simponi's filled active item). **Order:** `+` **Post** (internal only; `Button accent`, icon `plus`, label "Posting"; a 48px square when collapsed) → Beranda (`house`) → Jelajahi (`search`) → Notifikasi (`bell`, unread `Badge alt`: on the icon's corner when collapsed, at the row end when expanded) → Profil (`user`, to own profile) → Pengaturan (`settings`). **Footer** (pushed to the bottom): optional `ThemeToggle`. **Guests:** only Beranda and Jelajahi, and in the footer "Masuk" (`log-in`, outline) and "Daftar" (`user-plus`, primary). |
| **MobileHeader** (phone) | `components/MobileHeader.tsx` | Below 720px only. Sticky top, height 56px, bg `--bg`, `1px --line` bottom border, side padding 12px, respects `env(safe-area-inset-top)`. Three zones. **Left:** `plus` ghost icon button (`aria-label` "Buat postingan", opens the Composer), **internal only**; otherwise an empty 44px spacer so the brand stays centered. **Center:** brand (`layers` icon in a 28px rounded `--hi` square + "MDP ExPo", Bricolage 800 20px). **Right:** bell (ghost icon, unread `Badge alt`) and settings gear (`settings`, to `/settings`). **Guests:** brand on the left, `Button ghost sm` "Masuk" and `Button primary sm` "Daftar" on the right (no `+`, bell, or gear). |
| **TabBar** (phone, Instagram style) | `components/TabBar.tsx` | Below 720px only. A **flush bottom bar**, not floating: full width, bg `--bg`, `1px --line` top border, height 56px plus `env(safe-area-inset-bottom)`, equal columns. **Icons only** (Lucide **24px**, the one exception to the 20px rule, for touch size), each with an `aria-label`, no text labels. Items: **Beranda** (`house`), **Jelajahi** (`search`), **Profil** (`UserAvatar sm`, 32px). Active (`aria-current="page"`): the icon sits in a `--hi` pill with `--on-hi`; the avatar gets a 2px `--hi` ring. **Guests:** Beranda and Jelajahi only. |
| **LeftRail** | `components/LeftRail.tsx` | Home only, when the main region is 1200px or wider. Logged in: **MiniProfileCard** (surface card, radius 16, `1px --line`, `--shadow`): 56px `--soft` strip on top, `UserAvatar lg` overlapping it, name (Bricolage 20px), headline (muted 14px), `Button ghost sm` "Lihat profil". Guest: **JoinCard** with title "Gabung MDP ExPo", one helper line, `Button accent` "Daftar" and `Button outline` "Masuk". No extra API calls (uses the `me` data). |
| **RightRail** | `components/RightRail.tsx` | When the main region is 940px or wider, on Home, Post Detail, Profile. Two cards, in this order: **"Jelajahi prodi"** (the six prodi `TagChip`s as links to `/explore?tags=<code>`) and, **directly below it**, the **`CampusCard`**; then a small muted footer line "© 2026 MDP ExPo". Nothing else (no trends, no suggestions). |
| **CampusCard** (derived) | `components/CampusCard.tsx` | A card in the `RightRail`, styled like the "Jelajahi prodi" card (surface, radius 16, `1px --line`, `--shadow`, padding 16px), **directly below it**. Title "Kampus MDP" (Bricolage 20px) and a muted line "Universitas Multi Data Palembang, Palembang" (14px). Section "Tautan": three rows with the `globe` icon, label (15px 600), hostname (muted 14px), and an `external-link` icon on the right: **Website MDP** `mdp.ac.id`, **Simponi** `simponi.mdp.ac.id`, **SPON** `spon.mdp.ac.id`. Section "Hubungi dan ikuti": **Email** `kuliah@mdp.ac.id` (`mailto:`), **Facebook** `@MDPUniversity`, **Instagram** `@universitasmdp`, **YouTube** `@MDPTVindonesia`. Text and generic icons only (`mail`, `external-link`), **no brand logos**. Every external link is `<a target="_blank" rel="noopener noreferrer">`, row height 40px, hover `--soft`, visible focus ring. All text and URLs live in `lib/constants.ts` (`CAMPUS`), never hard-coded in the component. URLs: `https://mdp.ac.id`, `https://simponi.mdp.ac.id`, `https://spon.mdp.ac.id`, `https://www.facebook.com/MDPUniversity`, `https://www.instagram.com/universitasmdp`, `https://www.youtube.com/@MDPTVindonesia`. No network calls, no embeds. Hidden together with the rail on narrow screens. |
| **ProfileHeader** | `components/ProfileHeader.tsx` | **Banner:** height 120px phone / 160px ≥720px, `--soft` background, `1px --line` bottom border, not customizable. **Avatar:** `UserAvatar xl`, left aligned, overlapping the banner bottom by half, `4px` ring in `--bg`. **Top-right action:** owner = `Button outline sm` "Edit profil" (to `/settings`); visitors = nothing (no Follow, no Message). **Then:** name (Bricolage 800 26px), headline (muted 15px: internal = `#PRODI · Universitas Multi Data Palembang`, prodi omitted if empty; external = "Pengunjung eksternal"), meta row with `calendar` icon "Bergabung <bulan tahun>" (muted 14px), counts line "**12** Postingan · **3** Kolaborasi", then bio (16px, `pre-wrap`, plain text). |
| **ProfileTabs** (derived, Instagram style) | `components/ProfileTabs.tsx` | Full-width bar, equal columns, height 48px, `1px --line` bottom border. **Icon-only** (Lucide 20px) with `aria-label` and `title`, `role="tablist"` / `role="tab"` / `aria-selected`. Active: icon `--text` and a `2px --hi` underline on the bottom edge. Inactive: `--muted`, hover `--soft`. Order: **Posts** (`layout-list`), **Saved** (`bookmark`, **owner only**, hidden for visitors), **Collaboration** (`users`). Which tabs show depends on the role (see "Views by role"). |
| **ConfirmDialog** (derived) | `components/ConfirmDialog.tsx` | shadcn `Dialog`, max width 400px, radius 16px, surface background, padding 20px. Title (Bricolage 20px) and one muted sentence. Two equal-width buttons, height 44px, radius 12px, font 600 15px, 12px gap: **"Tidak"** (`--bad` background, `--on-bad` text) on the left and **"Ya"** (`--ok` background, `--on-ok` text) on the right. Default focus is on "Tidak". Esc and outside click = "Tidak". Used for **every** confirmation: delete post, delete comment, replace the pinned post, overwrite text with an AI draft, close the Composer with unsaved input. Props: `title`, `description`, `onYes`, `onNo`. |
| **LoginPrompt** (derived, Instagram style) | `components/LoginPrompt.tsx` | Opens **only for guests**. shadcn `Dialog`, max width 420px, radius 16px, surface, padding 24px, centered text, `x` ghost icon button top-right. A 56px rounded `--hi` square with the `layers` icon, a title (Bricolage 24px), one muted sentence, a full-width `Button primary` "Daftar", and under it a text link "Masuk". **Title by action:** like "Suka postingan ini", comment "Komentari postingan ini", save "Simpan postingan ini", share "Bagikan postingan ini", detail "Lihat detail postingan". Sentence: "Tunjukkan dukunganmu untuk postingan <nama penulis>. Daftar atau masuk untuk melanjutkan." (for the other actions only "Daftar atau masuk untuk melanjutkan."). "Daftar" and "Masuk" go to `/register` and `/login` and remember the current page, so the user returns to it after signing in. Props: `action`, `authorName?`. |
| **AuthLayout** | `components/AuthLayout.tsx` | Chrome-less wrapper for Login, Register, and Verify OTP: no Sidebar, MobileHeader, TabBar, or rails. Centered card (max 420px) on `--bg`, brand on top, muted link "Lanjut sebagai tamu" to `/`. |
| **PageHeader** (derived) | `components/PageHeader.tsx` | Title bar for Post Detail, Notifications, and Settings. A flex row, height 56px, side padding 16px, bg `--bg`, `1px --line` bottom border, `position: sticky`. `top: 0` from 720px; below 720px `top` equals the `MobileHeader` height (56px plus `env(safe-area-inset-top)`), with a lower `z-index` than the `MobileHeader`, so it never overlaps it. Left: optional `arrow-left` ghost icon button, then the title (Bricolage 20px, `flex: 1`, `min-width: 0`, truncates). Right: optional action, `flex-shrink: 0`. **Title and action never overlap** (the title truncates first). Notifications action: `Button ghost sm` "Tandai semua dibaca"; below 400px wide it becomes icon-only (`check-check`) with `aria-label` and `title`. Settings action on phones: the optional `ThemeToggle`. |
| **Toast** | `components/ui/toast.tsx` | Fixed bottom center (24px above the safe area), background `--text`, text `--bg`, radius 12px, check icon, `role="status"`, hides after about 2s. Use for success messages ("Changes saved", "Link copied"). |
| **ThemeToggle** (optional, last) | `components/ThemeToggle.tsx` | Ghost icon button, moon in light and sun in dark. Sets `data-theme` on `<html>` and saves `mdp-theme`. Wrap storage access in try/catch. |
| **EmptyState** (derived) | `components/EmptyState.tsx` | Centered Lucide icon, title (Bricolage), muted helper text, optional primary `Button`. Built only from kit tokens. |
| **AvatarCropDialog** | `components/AvatarCropDialog.tsx` | Dialog maks 480px, radius 16px, surface; layar penuh di bawah 720px. Atas: `arrow-left` (`aria-label` "Kembali") + "Edit foto". Area crop 360px (di HP mengisi sisa layar): `cropShape="round"`, `aspect={1}`, `showGrid={false}`. Slider zoom 1 sampai 3 di antara ikon `zoom-out` dan `zoom-in`. Scroll di area crop juga zoom (slider ikut bergerak, halaman tidak ikut scroll). Tombol "Batal" (outline) dan "Terapkan" (primary). Esc = Batal. Tanpa animasi scale. |

**Not in the kit** (dialog, dropdown menu, textarea, select, file upload, comment item, skeleton, pagination/load more): use the matching shadcn/ui component, style it only with the tokens above, and keep the same radii, borders, focus ring, and fonts. Do not introduce new colors.

### Screen specs

#### Home (`/`)
- **Guests** see the feed read-only: like, comment, save, share, and opening a post's detail open the `LoginPrompt`. The composer trigger is hidden, and the `LeftRail` shows the JoinCard.
- Top of the timeline column: **composer trigger** for internal users (a `UserAvatar` + a read-only pill that says "Bagikan proyekmu…" + muted icons `image`, `file-text`, `link`). Clicking anything opens the Composer dialog. It has **no Post button** of its own (the sidebar already has a `+` button). External users and guests do not see it.
- Under it, a horizontally scrollable row of prodi `TagChip`s (single row, "Semua" first). Then `PostItem` rows, newest first, with a "Muat lebih banyak" button. Loading = skeleton rows. Empty = `EmptyState`.

#### Explore (`/explore`)
- Centered `SearchInput` pill (max 640px, `search` icon, placeholder "Cari judul atau tag"), debounced 300ms. Under it: type `Tabs` (Semua, Aplikasi, Foto, Video, Paper) and prodi `TagChip`s (multi-select, matches **any** selected tag).
- State lives in the URL: `/explore?q=&tags=&type=`. Links from `TagChip`s elsewhere use this.
- Below: result count ("24 hasil") **only when a query or filter is active**, then the `MasonryGrid` of `PostTile`s, then "Muat lebih banyak". With no query and no filter it is the explore feed (all posts, newest first). Empty result = `EmptyState`.
- No left or right rail on this page.
- **Guests:** tiles are visible, but a click on a tile opens the `LoginPrompt` ("Lihat detail postingan") instead of navigating.

#### Post Detail (`/post/:id`)
- **Shared link:** `/post/:id` opened directly (for example from a shared link) works for guests, **read-only**: they see the post, comments, and repo info. Every action button and the comment box open the `LoginPrompt`.
- `PageHeader` with `arrow-left` and the title "Postingan".
- Post at full size, X-thread style: author block (avatar, name, `#PRODI`, links to profile) → title → full description (no clamp) → tags → media (full width, not cropped to 420px) → `LinkCard`s → full timestamp (`toLocaleString('id-ID')`) → action row (`ActionButton bare` with counts).
- **Collaborators** row (only if any): `UserAvatar sm` + name chips linking to profiles.
- **GitHub repo info** card (only if one of the links is a public GitHub repo; use the first one): name, description, stars, forks, language, last updated, from `GET /posts/:id/repo`. If private, missing, or rate-limited, show "Info repo tidak tersedia" and keep the plain `LinkCard`. Never crash the page.
- **Comment box:** `UserAvatar` + textarea "Tulis komentar…" + `Button primary sm` "Kirim". For guests the box is replaced by a button "Masuk untuk berkomentar" that opens the `LoginPrompt`.
- **Comments list:** reply-style rows (avatar, name, relative time, plain text). Comment owner gets an `ellipsis` menu with "Hapus" (outline + `ConfirmDialog`). Load more at 12.
- Unknown id = `EmptyState` "Postingan tidak ditemukan".

#### Composer dialog (create + edit)
Modeled on the X composer. shadcn `Dialog`, full-screen on phones.
- **Top row:** `x` ghost icon button (close) on the left. Closing with unsaved input opens a `ConfirmDialog`. **No drafts.**
- **On phones (below 720px) the Composer is a full-screen page, like X:** a 56px top row with `x` on the left and the **`Button primary` "Posting" on the right**; the body scrolls; the **toolbar is docked at the bottom**, directly above the keyboard and the safe area (use `100dvh` and `env(safe-area-inset-bottom)`). From 720px up it stays a dialog and "Posting" sits at the right end of the toolbar row. There is only ever one "Posting" button on screen.
- **Body:** `UserAvatar` on the left; on the right, in order:
  1. `Input` "Judul" (max 100).
  2. Auto-growing textarea "Bagikan proyekmu…" = description (max 1000).
  3. **AI draft panel** (only while open, see "AI draft" below).
  4. Attachment previews with an `x` remove button (when files are chosen).
  5. Optional inputs that appear when their toolbar icon is toggled: links, tags, collaborators.
  6. A read-only **derived type badge** (`Badge alt` with the type icon and label, e.g. "App"), shown once the post has an attachment or a link, so the student sees how it will appear. It is not clickable.

  **There are no type tabs.** The student never picks a type, and no toolbar option is hidden or disabled because of a type.
- **Toolbar row** (ghost icon buttons, 20px, icon color `--hi`, all with `aria-label`): `paperclip` attach (accepts images, one video, or one PDF), `link` links (one icon for GitHub, project, or any website), `hash` tags, `user-plus` collaborators, `sparkles` "Buat draf dengan AI" (F10). All of them are always available. On the right: character counter (muted 14px) and **`Button primary` "Posting"** (the only primary button in the dialog).
- **Links:** the `link` button adds an input row "Tempel link…"; up to 3 rows ("+ Tambah link" while under 3). Any `http` or `https` URL is accepted. A GitHub repo URL is recognized automatically and shown with the repo icon. **There is no separate GitHub field and no separate project field.**
- **Attachments:** one kind per post (up to 4 images, or 1 video, or 1 PDF). Once one kind is attached, choosing another kind is blocked with the hint "Satu jenis lampiran per postingan" until the attachments are removed.
- **Tags:** two kinds. **Prodi tags** (the six codes) and **free hashtags** (up to 5; `a-z`, `0-9`, `_`, max 24 chars, stored lowercase without `#`). **Prodi tags are filled automatically:** the author's prodi tag (from their NPM) plus the prodi tag of **every collaborator**. Example: Si A (IF) posts with Si B (DK), so the post gets `#IF` and `#DK`. These automatic chips are **locked** (`lock` icon, no `x`, hint "Otomatis dari kamu dan kolaborator"). When a collaborator is removed, their chip disappears unless the same prodi still comes from the author or another collaborator, or the student also added it by hand. The student **may also add any other prodi tag by hand** (a picker with the six prodi chips); manual prodi chips can be removed. A prodi code typed as a free hashtag counts as a manual prodi tag. The AI draft never adds or removes prodi tags.
- **Collaborators:** search box using `GET /users/search?q=` (internal users only), each result shows avatar, name, and `#PRODI`; selected users are shown as removable chips. Adding or removing a collaborator updates the automatic prodi chips at once.
- **AI draft (F10):** the `sparkles` button toggles a small panel under the text: a textarea "Ceritakan proyekmu singkat…" (the context, 10 to 500 chars) and a `Button outline sm` "Buat draf". While loading the button is disabled and shows a spinner (no double requests). On success the draft fills **title, description, and tags**. If any of them already has content, ask first in a `ConfirmDialog` ("Timpa isi yang ada?"). Show a muted note "Draf AI. Periksa dulu sebelum posting." The draft is only form state: **nothing is saved or posted**, and the student presses "Posting" themselves. If Gemini fails, show a Toast "AI sedang tidak tersedia" and leave the form untouched. The AI reads only the typed context (and the current title and description), never links or files.
- **Validation** mirrors the backend Zod rules (F4 media rules, URL rules in §6). Submit is disabled while invalid or uploading. Show upload progress. On success: close, Toast "Postingan dibagikan", refresh Home.
- **Edit mode:** same dialog, prefilled. The media is locked (cannot be changed). The type is re-derived if the links change. Newly added collaborators get a notification.

#### Profile (`/profile/:id`)
- `ProfileHeader`, then `ProfileTabs` (tabs by role, see "Views by role"; if no tab is visible, show an `EmptyState`).
- **Posts tab:** the pinned post first (with the "Disematkan" label, shown once), then the user's other posts as `PostItem` rows, newest first, load more. Empty = `EmptyState`.
- **Saved tab (owner only):** the user's saved posts as `PostItem` rows. Empty = `EmptyState` "Belum ada postingan tersimpan".
- **Collaboration tab:** posts by **other** users where this user is a collaborator, as `PostItem` rows. Empty = `EmptyState`.
- Pinning: owner uses the `ellipsis` menu on one of their own posts. If a pin already exists, ask "Ganti postingan yang disematkan?" in a `ConfirmDialog`. Unpin from the same menu.
- Unknown id = `EmptyState` "Profil tidak ditemukan".

#### Notifications (`/notifications`)
- `PageHeader` "Notifikasi" with the action "Tandai semua dibaca" (icon-only below 400px; the title and the action never overlap). Then rows: `UserAvatar`, plain text ("<nama> menyukai postinganmu"), relative time, an unread dot. Clicking a row marks it read and opens the post. Empty = `EmptyState`.

#### Settings (`/settings`)
- `PageHeader` "Pengaturan" (on phones the optional `ThemeToggle` is its right-side action) + `Tabs`: **Profil** and **Akun**.
- **Profil:** avatar upload, name, bio (max 200), and the **prodi shown read-only** (a non-editable field with a `Badge soft` such as `#SI` and the hint "Program studi mengikuti NPM"). The prodi can **never** be edited. External users see no prodi row. `Button primary` "Simpan". Toast "Perubahan disimpan". A new avatar changes **everywhere at once** (see "Single source of truth" in §6).
- **Akun:** email, role (Internal/Eksternal), and for internal users the **NPM**, all read-only, and an outline `Button` "Keluar" (log out, clear token, go to Home). No other options.

**Crop foto profil**
1. Pengguna memilih JPG, PNG, atau WebP, lalu dialog terbuka.
2. **Terapkan:** potong dengan canvas menjadi File PNG 512x512 dan perbarui pratinjau. Belum diunggah.
3. **Batal:** avatar tidak berubah.
4. **Simpan:** unggah lewat `PATCH /users/me` (field `avatar`).
- Input "URL avatar" dihapus.
- Object URL yang tidak dipakai harus di-revoke.

### Accessibility (from the kit)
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
| `User` | `name` (max 60), `email` (unique), `passwordHash`, `role` (`internal` \| `external`), `npm` (internal users only, unique, 10 digits), `prodi` (one of SI, TE, DK, IF, MJ, AK; **derived from `npm`, never taken from the client**), `avatarUrl`, `bio` (max 200), `isVerified`, `otp` (`codeHash`, `expiresAt`, `lastSentAt`), `savedPosts` ([Post]), `pinnedPost` (Post, optional, max 1), timestamps |
| `Student` (roster) | `name`, `npm` (unique). Source of truth for who may register as internal. Filled by `npm run seed` from a local file (`server/data/students.csv`, never committed), and, if `NPM_LOOKUP_URL` is set, by one-off lookups for NPMs not found locally (upsert). |
| `Post` | `author` (User), `type` (derived, never sent by the client: `app` \| `photo` \| `video` \| `paper`), `title` (max 100), `description` (max 1000), `tags` ([String], lowercase, no `#`: up to 5 free hashtags plus up to 6 prodi codes), `manualProdiTags` ([String], the prodi codes the author added by hand), `media` ([{ `url`, `publicId`, `resourceType`, `width`?, `height`? }], 0 to 4 items), `links` ([String], 0 to 3 `http`/`https` URLs), `collaborators` ([User]), `likes` ([User]), `shareCount`, `commentCount`, timestamps |
| `Comment` | `post` (Post), `author` (User), `text`, timestamps |
| `Notification` | `recipient` (User), `actor` (User), `type` (`like` \| `comment` \| `collab_invite`), `post` (Post), `isRead`, timestamps |

**Indexes:** `Post.author`, `Post.createdAt`, `Post.collaborators`, `Post.tags`.

**Rules**
- Never return `passwordHash` or `otp` from the API.
- Tags are stored lowercase without `#` and displayed with `#`.
- **NPM and prodi:** an NPM is 10 digits (e.g. `2428240001`). **Digits 5 and 6 are the prodi code** (`npm.slice(4, 6)`). **Codes (confirmed by the owner): `20` = MJ, `21` = AK, `24` = SI, `25` = IF, `27` = TE, `28` = DK.** One helper `prodiFromNpm(npm)` with the constant table `PRODI_BY_CODE`; an unknown code means no prodi (never guess a code). Internal users must register with an NPM that exists in the `Student` roster; their prodi is set from it and **can never be edited**.
- **Prodi tags on posts:** on every create and edit the server sets the post's prodi tags to the **union** of: the author's prodi (from their NPM), the prodi of **every collaborator**, and the prodi tags the author added by hand (valid codes only, kept in `manualProdiTags`). Removing a collaborator drops their prodi unless it still comes from someone else or was added by hand. A post therefore shows under every involved prodi in the Beranda and Explore filters. Free hashtags are limited to 5.
- **Single source of truth for people:** posts, comments, and notifications store only the **user id**. Name, avatar, and prodi are resolved at read time (`populate` on the server, a users lookup in the mock). **Never copy an avatar, name, or prodi into a post, comment, or notification.** When a user changes their avatar or name, every post, comment, notification, sidebar, and rail shows the new one at once. On the server, delete the old avatar from Cloudinary when it is replaced.
- **Post validation (Zod):**
  - **Media:** one kind per post: 1 to 4 images, or exactly 1 video, or exactly 1 PDF, or none. A post needs **at least one of** media or one entry in `links`.
  - **`type` is never accepted from the client.** The server derives it on every create and edit with `derivePostType` (a small shared helper, mirrored on the client for the composer badge), in this order: 1. a PDF → `paper`; 2. else any entry in `links` → `app`; 3. else a video → `video`; 4. else images → `photo`.
  - `links`: 0 to 3 entries, each a valid `http` or `https` URL (max 300 chars), no duplicates. **Reject every other protocol** (e.g. `javascript:`). A URL matching `https://github.com/<owner>/<repo>` is treated as a GitHub repo link (repo icon, and repo info on Post Detail via `GET /posts/:id/repo`, which uses the first GitHub repo link). There are no separate repo and project fields.
  - `collaborators` must be internal users and cannot include the author.
- **Search:** case-insensitive, partial match using an **escaped** regex (never put raw user input in a regex) on `title` and `tags`. `q` has a leading `#` stripped. `tags=` filters posts that have **any** of the given tags. `q` and `tags` combine with AND.
- **Post responses** never include the raw `likes` array. They include `author` ({ id, name, avatarUrl, prodi }), `likeCount`, `commentCount`, `shareCount`, `likedByMe`, and `savedByMe` (both `false` for guests).
- OTP: 6 digits, stored hashed, expires in 10 minutes, resend cooldown 60 seconds.
- **Deleting a post** deletes its Cloudinary assets, comments, and related notifications, removes it from every user's `savedPosts`, and clears `pinnedPost` if it points to it.
- Paginate every list endpoint (default `limit=12`, max `50`). List data shape: `{ items, page, limit, total }`.

### API endpoints
Base path `/api`. Response shape: `{ success, data?, message? }`. All errors go through one central `errorHandler`. Public read endpoints use `optionalAuth` so logged-in viewers get `likedByMe` and `savedByMe`.

| Area | Method + Path | Access |
|---|---|---|
| Auth | `POST /auth/register`, `/auth/verify-otp`, `/auth/resend-otp`, `/auth/login` | public |
| Auth | `GET /auth/me` | auth |
| Posts | `GET /posts`, `GET /posts/search?q=&tags=&type=`, `GET /posts/:id`, `GET /posts/:id/repo` | public |
| Posts | `POST /posts` (multipart), `POST /posts/ai-draft` | internal |
| Posts | `PATCH /posts/:id`, `DELETE /posts/:id` | owner |
| Posts | `POST /posts/:id/pin`, `DELETE /posts/:id/pin` | owner |
| Interactions | `POST /posts/:id/like`, `/posts/:id/comments`, `/posts/:id/share`, `/posts/:id/save` | auth |
| Interactions | `GET /posts/:id/comments` | public |
| Interactions | `DELETE /comments/:id` | comment owner |
| Saved | `GET /saved` | auth (own only) |
| Users | `GET /users/search?q=` (internal users only, max 10, for the collaborator picker) | internal |
| Users | `GET /users/:id` (includes `postCount`, `collabCount`, and the pinned post id) | public |
| Users | `GET /users/:id/posts` (excludes the pinned post), `GET /users/:id/collaborations` | public |
| Users | `PATCH /users/me` (multipart, for avatar) | auth |
| Notifications | `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all` | auth |
| Health | `GET /health` | public |

**`POST /posts/ai-draft`:** body `{ context, title?, description? }` (`context` 10 to 500 chars). Returns `{ title, description, tags }` as a **draft only**; it never creates or changes a post. The server builds the Gemini prompt with fixed instructions (write in Indonesian, plain text, no markdown), treats `context` as data, asks for JSON, and **validates and trims the reply with Zod** (title max 100, description max 1000, up to 5 tags in the allowed format). On Gemini failure or invalid output, return a clean error.

**Route order:** declare `/posts/search` before `/posts/:id`, and `/users/search` before `/users/:id`.

### API contract details (fixed)
- **IDs:** JSON uses `_id` (Mongoose default) so the client types match.
- **Auth transport:** `Authorization: Bearer <jwt>`. `POST /auth/register` creates an unverified user and sends an OTP; it does not return a token. `POST /auth/verify-otp` returns `{ token, user }` (the user is logged in after verifying). `POST /auth/login` returns `{ token, user }` and rejects unverified users with 403. `GET /auth/me` returns `{ user }`. Register with an email that belongs to an existing unverified user re-sends the OTP instead of failing.
- **Person shape** (used everywhere a user is embedded): `{ _id, name, avatarUrl, prodi }`. This replaces the `{ id, ... }` shorthand used earlier in "Post responses".
- **Post response:** `{ _id, author: Person, type, title, description, tags, manualProdiTags, media, links, collaborators: Person[], likeCount, commentCount, shareCount, likedByMe, savedByMe, createdAt, updatedAt }`.
- **Comment response:** `{ _id, post, author: Person, text, createdAt, updatedAt }`.
- **Notification response:** `{ _id, actor: Person, type, post: { _id, title }, isRead, createdAt, updatedAt }`.
- **Errors:** `{ success: false, message }`, with a `details` array for validation errors (Zod issues mapped to `{ path, message }`). Status codes: 400 validation, 401 not logged in, 403 wrong role or not owner, 404 not found, 409 conflict (duplicate email/NPM), 429 rate limit, 500 unexpected.
- **`POST /posts` and `PATCH /posts/:id` (multipart/form-data):** text fields `title`, `description`; JSON-string fields `freeTags` (string[]), `manualProdiTags` (string[]), `links` (string[]), `collaborators` (user id string[]); file field `media` (repeatable). `PATCH` ignores `media` (locked) and re-derives `type` from `links`.
- **`PATCH /users/me` (multipart):** text fields `name`, `bio`; optional file field `avatar` (JPG/PNG/WebP, 5 MB). Old Cloudinary avatar is deleted when replaced.
- **Notifications:** never notify a user about their own action (own like, own comment, tagging yourself). Liking creates one notification per (actor, post) and unliking does not delete it or create a new one on re-like.
- **Share:** `POST /posts/:id/share` increments `shareCount` and returns the new count.

---

## 7. Architecture and conventions

### Folder structure
```text
mdp-expo/
├── client/                        # React + Vite + TypeScript
│   ├── tsconfig.json              # strict mode ON
│   └── src/
│       ├── api/                   # axios instance + typed API functions (the ONLY place calling axios)
│       ├── components/            # Sidebar, MobileHeader, TabBar, LeftRail, RightRail, PostItem, PostTile, MasonryGrid, LinkCard,
│       │                          # ComposerDialog, ProfileHeader, ProfileTabs, ActionButton, TagChip, UserAvatar,
│       │                          # EmptyState, ThemeToggle (.tsx)
│       │   └── ui/                # shadcn/ui themed with the tokens (button, input, switch, tabs, badge, toast, dialog, dropdown-menu, ...)
│       ├── context/               # AuthContext.tsx
│       ├── hooks/                 # useX.ts (e.g. useColumns, useDebounce, useSidebar)
│       ├── pages/                 # one .tsx file per screen in §5: Home, Explore, PostDetail, Notifications, Profile, Settings, Login, Register, VerifyOtp (no "Page" suffix)
│       ├── routes/                # router, ProtectedRoute
│       ├── types/                 # shared types: user.ts, post.ts, comment.ts, notification.ts, api.ts
│       ├── lib/                   # utils, constants (tags, post types, limits, Indonesian strings)
│       ├── index.css              # design tokens (light + dark), Tailwind base, font setup
│       ├── vite-env.d.ts          # typing for import.meta.env (VITE_API_URL)
│       └── main.tsx
├── server/                        # Express + TypeScript
│   ├── .oxlintrc.json
│   ├── tsconfig.json
│   ├── tsconfig.build.json
│   ├── scripts/
│   │   ├── fetch-roster.ts        # npm run fetch-roster (optional CSV import)
│   │   └── seed.ts                # npm run seed (Student roster)
│   ├── data/                      # students.csv (git-ignored, real roster)
│   └── src/
│       ├── config/                # env.ts, db.ts, cloudinary.ts, mailer.ts
│       ├── models/                # User, Student, Post, Comment, Notification
│       ├── routes/                # auth, posts, comments, users, notifications
│       ├── controllers/           # thin: parse request, call service, send response
│       ├── services/              # otp, github, gemini, notification, upload, studentLookup
│       ├── middleware/            # requireAuth, optionalAuth, requireRole, validate, upload, errorHandler
│       ├── validators/            # Zod schemas
│       ├── types/                 # express.d.ts
│       ├── lib/                   # small helpers: prodi.ts (prodiFromNpm, PRODI_BY_CODE), postType.ts (derivePostType), pagination, regex escape
│       ├── app.ts
│       └── server.ts
├── design/
│   └── MDP_ExPo_UI_Kit_v2.html    # visual reference for colors and components (do not ship)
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
INTERNAL_EMAIL_DOMAINS=mhs.mdp.ac.id     # comma-separated, no @
NPM_LOOKUP_URL=https://apps2.mdp.ac.id/sipenamas/lppm/lookupmhs
```
**`client/.env`**
```text
VITE_API_URL=http://localhost:5000/api
```
Never hard-code secrets. Never commit `.env`. Provide `.env.example` files.

### Coding rules
- **Language:** **Client: TypeScript** (`.ts` / `.tsx`, `strict: true`). **Server: TypeScript** (`.ts`, `strict: true`, ES modules). Code, identifiers, and comments in **English**.
- **Types (client):** define shared types in `src/types/` (`User`, `Post`, `Comment`, `Notification`, `ApiResponse<T>`, `Role`, `ViewRole` (`'internal' | 'external' | 'guest'`), `PostType`, `ProdiTag`) so they mirror the models in §6. Type all props, hooks, context values, and API function return values.
- **No shortcuts:** no `any`, no `@ts-ignore`, no non-null `!` assertions without a clear reason. Use `unknown` and narrow it. Use union types for fixed values (e.g. `type PostType = 'app' | 'photo' | 'video' | 'paper'`).
- **Separation:** pages do not call axios directly. Pages → hooks/api → backend. On the server: routes → controllers → services → models.
- **Validation:** every request body, query, and param is validated with Zod before reaching the controller.
- **Security:** hash passwords with bcrypt, protect routes with JWT middleware, use `helmet`, restrict CORS to `CLIENT_URL`, rate-limit auth routes.
- **Reuse components:** build `PostItem`, `PostTile`, `TagChip`, `EmptyState`, etc. once and reuse. Don't copy-paste UI.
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
npm run dev                    # start API with tsx watch
npm run typecheck              # tsc --noEmit, must pass with no errors
npm run build                  # compile TypeScript to server/dist/
npm start                      # start API (production, node dist/server.js)
npm run seed                   # seed the Student roster (idempotent)
npm run lint                   # must pass with no errors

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
| **Internal vs external** | Decided by email domain at registration using `INTERNAL_EMAIL_DOMAINS` (env var). Do not hard-code a domain. Current value (confirmed by the owner): `mhs.mdp.ac.id`. |
| **Collaboration (F11)** | Implemented as **tagged collaborators + GitHub repo info**. No follow system, no pull requests, no in-app code hosting. |
| **Prodi tag names** | Show the tag codes only (`#SI`, `#TE`, ...) until the owner provides full prodi names. |
| **Guest visibility** | Guests see Beranda, Jelajahi, and Profile pages (read-only) and a shared post link (`/post/:id`, with comments and repo info). Actions and opening detail from the app show the `LoginPrompt`. |
| **Saved / Notifications access** | Notifications for all **logged-in** users. Saved is a **private** tab on the user's own profile. |
| **UI language** | Indonesian for user-facing text, kept in one constants file. Code and comments in English. |
| **Navigation** | Desktop/tablet: collapsible `Sidebar` (collapsed by default). Phone: `MobileHeader` + icons-only `TabBar`. Items: **Beranda · Jelajahi · Notifikasi · Profil · Pengaturan** + `+` Posting (internal only). The kit's sample labels ("Explore", "Liked", "Following", "Popular") are not features. No Liked page, no follow system, no `/saved` route. |
| **Sidebar state** | Collapsed on first visit. Choice saved in `localStorage` (`mdp-sidebar`). Pushes content, never overlays it. |
| **Views** | Internal, External, and Guest are one app with one set of routes (see "Views by role"). Never fork the UI into separate apps. |
| **Phone settings and theme** | Settings gear is in the `MobileHeader`. The optional theme toggle lives in the Settings title bar, so guests on phones follow the system theme. |
| **Identity on screen** | No `@username`. Show name + `#PRODI`. Ask the owner before adding a username field. |
| **Post text** | Title is required (max 100). Description is required (max 1000). Both render as plain text. No auto-linking, no markdown, no HTML. |
| **Post type** | Derived, never chosen by the student (`derivePostType`, §6). A post needs a title, a description, and media or a link. |
| **Links** | A post has up to 3 links of one kind (no separate GitHub and project fields). GitHub repo links are recognized automatically. |
| **AI draft** | The AI only drafts title, description, and tags from the context the student types. The student always posts. No auto-post, no reading of links or files, no README fetching. |
| **Link previews** | No scraping and no Open Graph fetching. `LinkCard` shows only what can be read from the URL. Full GitHub info is fetched only on Post Detail. |
| **Media limits** | Images: JPG/PNG/WebP, 5 MB each, max 4. Video: MP4/WebM, 50 MB, max 1. Paper: PDF, 10 MB, max 1. Upload to Cloudinary with `resource_type: auto`. Check that PDF delivery is allowed in the Cloudinary security settings, or papers will not open. Ask the owner if these limits should change. |
| **Edit mode** | Media is locked when editing; the type is re-derived if the links change. To change media, delete and repost. Ask before building media editing. |
| **Pin** | 1 pinned post per user, own posts only, shown on the profile Posts tab only (not on Home). |
| **Profile banner** | Fixed `--soft` band. No upload. |
| **Masonry** | Custom `MasonryGrid` (shortest-column placement). No masonry package. |
| **Settings** | Tabs Profil and Akun only (see F13). |
| **Green / red** | Tokens `--ok` (green) and `--bad` (red), proposed values in §5. Used **only** by `ConfirmDialog`: "Ya" = green, "Tidak" = red. Nowhere else. Ask the owner before changing the values or using them elsewhere. |
| **NPM and prodi** | NPM = 10 digits, digits 5 and 6 = prodi code: `20` MJ, `21` AK, `24` SI, `25` IF, `27` TE, `28` DK. An unknown code means no prodi. Prodi is read-only everywhere. |
| **Student roster** | Registration checks the local `Student` collection. It is filled by `npm run seed` from `server/data/students.csv` (columns `name,npm`; the file is git-ignored and never committed). If an NPM is not found locally and `NPM_LOOKUP_URL` is set, the server may do ONE lookup for that single NPM, called only from the server, and upsert the result; if the lookup is unreachable, return 503. Never bulk-crawl or enumerate NPMs against the lookup. Student emails follow `<name without spaces, lowercase>_<NPM>@<internal domain>` (example: `arvinfulvianocahya_2428240004@mhs.mdp.ac.id`); the 10 digits after the last `_` must equal the submitted NPM, otherwise 400. Do not log NPMs or names beyond what is needed. In development with no CSV and no `NPM_LOOKUP_URL`, seed the 8 dummy students from the client's `mockStudents`. |
| **Campus info** | Links and handles come from the owner: mdp.ac.id, simponi.mdp.ac.id, spon.mdp.ac.id, email kuliah@mdp.ac.id, Facebook MDPUniversity, Instagram universitasmdp, YouTube MDPTVindonesia. SPON has no spelled-out name on screen (not known). Ask the owner before adding any other fact about the campus. The card is part of the RightRail, so it shows on Beranda, Post Detail, and Profile at 940px and wider. |
| **Phone composer** | Full-screen like X (Posting at the top right, toolbar docked at the bottom). Entry point: the `+` in the `MobileHeader`. No floating button. Ask the owner if one is also wanted. |
| **TypeScript** | **Both client and server use TypeScript (`strict: true`).** Server compiles to `server/dist/` via `npm run build` and runs in dev via `tsx`. |
| **JWT** | Bearer header, expires per `JWT_EXPIRES_IN`. No refresh tokens, no cookies. |
| **Student roster seed** | `npm run seed` upserts the 8 dummy students from the client's `mockStudents`. Real source is still ASK OWNER. |
| **Dev OTP** | When `NODE_ENV !== 'production'` and SMTP is not configured, log the OTP to the server console instead of failing. Never in production. |

If a decision here changes, the team updates this table. **Do not silently deviate.**

---

## 10. Build order (follow the phases)

1. **Phase 1: Foundation.** Monorepo setup, client from the **Vite React + TypeScript template** (strict mode, `src/types/`), Tailwind + shadcn/ui, **design tokens (light + dark) in `index.css`, Google Fonts, and the base kit components from §5 (Button, ActionButton incl. `bare`, Input, Badge, UserAvatar, Sidebar, MobileHeader, TabBar, Toast)**, the page shell (layout rules in §5, `LeftRail`/`RightRail` as empty frames), Express app, MongoDB connection, `/health`, error handler, Zod `validate` middleware, folder structure, `.env.example`.
2. **Phase 2: Auth (F1).** User model, register, verify OTP, resend OTP, login, `me`, role assignment, `requireAuth` / `requireRole` / `optionalAuth`, AuthContext (exposes `viewRole`), route guards, auth pages.
3. **Phase 3: Posts and Home (F2, F4, F5).** Post model, Multer + Cloudinary, create/read/update/delete, `PostItem`, `LinkCard`, Home timeline, Composer dialog (create + edit), Post Detail.
4. **Phase 4: Search (F3).** Search endpoint, `PostTile`, `MasonryGrid`, prodi chips, type tabs, Explore page.
5. **Phase 5: Interactions and Saved (F6, F7).** Like, comment, share, save toggle and `GET /saved`, guest prompts. (The Saved tab UI is built with Profile in Phase 6.)
6. **Phase 6: Profile, Pin, Notifications, Settings (F8, F9, F12, F13).** `ProfileHeader`, `ProfileTabs` (Posts and Saved), pin/unpin, notification creation and page, unread badge, Settings page.
7. **Phase 7: Collaboration and AI (F10, F11).** Collaborators and the picker, Collaboration tab, GitHub repo info, Gemini draft (`POST /posts/ai-draft`).
8. **Phase 8: Polish and deploy.** Loading/empty/error states, responsiveness, bug fixes, optional extras, manual testing, deploy to Vercel + Railway/Render + Atlas.

Do not start a later phase before the earlier one runs without errors.

Server-side and client-side work of a phase may be done in separate tasks. A server task must not touch `client/`, and a client task must not touch `server/`.

---

## 11. Definition of done (per feature)

- [ ] Matches the acceptance criteria in §3 and the screen table and specs in §5
- [ ] Permissions enforced on the **backend** (not only hidden in the UI)
- [ ] All inputs validated with Zod
- [ ] Loading, empty, and error states handled
- [ ] Responsive on mobile, tablet, and desktop (layout rules in §5)
- [ ] Uses only theme tokens (no hard-coded colors) and the kit components; looks correct in **light and dark**; focus ring is visible
- [ ] Fails gracefully when an external service (Gemini, GitHub, Cloudinary, SMTP) is unavailable
- [ ] `npm run typecheck` passes on the client with **zero errors** and **no `any`**
- [ ] `npm run lint` is clean on client and server
- [ ] No out-of-scope code or packages introduced

### Manual test checklist (Phase 8)
- [ ] Register → receive OTP → verify → login → logout works
- [ ] Resend OTP respects the 60s cooldown; expired OTP is rejected
- [ ] Desktop sidebar is icons only on first visit, expands and collapses with the toggle, the choice survives a refresh, and the layout never breaks when it expands (rails hide and show by main-region width)
- [ ] Phone: `MobileHeader` shows `+` (internal only), centered brand, bell and gear; the `TabBar` is icons only; guests see Masuk/Daftar and only Home and Search
- [ ] Internal view shows the `+` Post button and composer trigger; external view and guest view do not
- [ ] External own profile shows only the Saved tab; Settings has no prodi field for externals
- [ ] The composer has no type tabs. The type is derived: a PDF → paper, any link → app (even with screenshots), a lone video → video, lone images → photo. Attachments are one kind per post
- [ ] Internal user can post an `app` with only a GitHub link, and one with only another website link (no media); the Composer has one `link` button and no separate GitHub field
- [ ] A post with no media and no link is rejected; `javascript:` URLs are rejected
- [ ] External user cannot create/edit/delete/pin a post (API returns 403) and does not see the composer
- [ ] Guest cannot like/comment/share/save and sees a login prompt
- [ ] Only the owner can edit, delete, or pin a post
- [ ] Home shows all users' posts as timeline rows; tag chips filter correctly
- [ ] Search by title and by tag (e.g. `#IF`), partial match works, plus a no-result case
- [ ] Masonry grid shows 2 / 3 / 4 columns by container width (also when the sidebar expands); "load more" does not move earlier tiles
- [ ] Link-only and paper posts show fallback tiles in the grid
- [ ] Like toggles; comment appears; share count increments; save toggles
- [ ] Saved tab shows only for the profile owner, stays in sync, and shows an empty state when none
- [ ] Pin: one pinned post shows first with the label; pinning another asks to replace; unpin works; deleting the pinned post clears it
- [ ] Profile tabs: Posts, Saved (owner only), Collaboration; "Edit profil" opens Settings
- [ ] Settings: edit name, bio, prodi, avatar; Akun shows email/role; Logout works
- [ ] Notifications are created for like, comment, collaborator invite; mark read works
- [ ] Collaborator tagging works and shows on Post Detail and the Collaboration tab
- [ ] GitHub repo info shows for a public repo and fails gracefully for private/missing
- [ ] AI draft: a short context fills title, description, and tags; asking before overwriting works; the student can edit it and must press Posting; a Gemini failure leaves the form untouched; the AI never posts
- [ ] Deleting a post removes its media, comments, notifications, saved entries, and pin
- [ ] Refresh the page: login persists
- [ ] Settings: the prodi is read-only and matches the NPM; the NPM shows in Akun; external users have no prodi row
- [ ] Changing the avatar updates it everywhere at once (existing posts, comments, notifications, sidebar, rails, profile)
- [ ] Every confirmation uses `ConfirmDialog`: "Ya" is green, "Tidak" is red, in light and dark; default focus is "Tidak"
- [ ] All visible text is Indonesian (sidebar, settings, tabs, dialogs, toasts, aria-labels); no hard-coded strings
- [ ] Guest: Beranda and Jelajahi are visible; a tile or row click, like, comment, save, and share all open the `LoginPrompt` (right title per action); a shared `/post/:id` opens read-only
- [ ] Login, Register, and Verify OTP show no sidebar, header, or tab bar; after signing in the user returns to the page they came from
- [ ] The RightRail shows "Jelajahi prodi" and, directly below it, the Kampus MDP card; all links open in a new tab; no brand logos
- [ ] `/explore` works, the nav says "Jelajahi", and `/search` no longer exists
- [ ] Prodi tags: the author's tag is automatic and locked; adding a collaborator from another prodi adds that prodi tag (Si A #IF + Si B #DK gives #IF and #DK); removing the collaborator removes it; other prodi can also be added by hand; the post shows under each prodi filter
- [ ] Phone: the Composer is full-screen with "Posting" at the top right and the toolbar above the keyboard
- [ ] Phone: the Notifications title and "Tandai semua dibaca" never overlap, down to 320px wide
- [ ] Production deployment works with env vars set
- [ ] Pilih foto, geser dan zoom, "Terapkan": pratinjau sesuai area lingkaran
- [ ] Scroll di area crop memperbesar dan memperkecil, slider ikut bergerak
- [ ] "Batal" dan Esc tidak mengubah avatar
- [ ] Memilih file yang sama dua kali tetap membuka dialog
- [ ] Setelah "Simpan", avatar baru tampil di semua tempat
- [ ] Geser dan cubit (zoom) berfungsi di HP, tema terang dan gelap terbaca

---

## 12. Agent behavior rules

1. **Stay in scope.** Build only what §3 lists. When unsure whether something is in scope, assume it is **not** and ask.
2. **No surprise dependencies, no surprise architecture changes.**
3. **Follow the screen and route table, the layout rules, and the UI kit.** Do not rename routes, add pages, or change flows. Do not invent new colors, fonts, or component styles.
4. **Keep it simple.** This is a student project, so avoid over-engineering (no microservices, no heavy abstractions, no code generation).
5. **Do not build backlog items.** No chat, no faculty features. Do not scaffold or stub them either.
6. **Be honest about gaps.** If something can't be done within scope, say so instead of faking it.
7. **Change only what was asked.** When fixing a bug or building one feature, don't refactor unrelated files.
8. **Report at the end of each task:** what changed, which files, how to run or verify it, and anything that needs a decision.
9. **Never delete or overwrite** existing models, migrations, or user-facing strings in bulk without confirmation.
10. **Ask the owner** about anything marked "ASK OWNER" or listed in §9 before building around it.
11. **LinkedIn, X, and Instagram are style references only.** Never add a feature because one of those apps has it. If it is not in §3, ask first.