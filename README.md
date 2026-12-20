# Hue

A tiny mood-first social feed — share a moment in one of six moods.

## Features

1. **Mood-first posts** — every post carries one of six moods (`happy`, `calm`, `hyped`, `moody`, `grateful`, `sleepy`). Text-only posts are rendered as bold gradient blocks, and the composer previews that gradient live while you type.
2. **Mood-filtered infinite feed** — chips filter the cursor-paginated feed by mood, while likes and comments update optimistically.
3. **Daily streaks** — posting on consecutive UTC days grows a 🔥 streak that appears in the top bar and on post cards.

## Tech stack

- **Client:** React 18, Vite, react-router-dom v6, axios, plain CSS (CSS variables)
- **Server:** Node 18+, Express 4, mongoose 8, bcryptjs, jsonwebtoken, cors, dotenv, nodemon
- **Database:** MongoDB — exactly two collections: `users` and `posts`

## Folder structure

```
hue/
├── client/
│   ├── src/
│   │   ├── components/      # TopBar, Composer, MoodFilter, PostCard
│   │   ├── hooks/           # useFeed (cursor pagination + mood filter)
│   │   ├── pages/           # Login, Signup, Feed
│   │   ├── utils/           # compressImage
│   │   ├── api.js           # axios instance
│   │   ├── AuthContext.jsx
│   │   ├── moods.js
│   │   ├── utils.js
│   │   └── styles.css
│   ├── .env.example
│   ├── vercel.json          # SPA rewrite for React Router
│   └── package.json
├── server/
│   ├── src/
│   │   ├── config/db.js
│   │   ├── middleware/auth.js
│   │   ├── models/          # User, Post
│   │   ├── routes/          # auth, posts
│   │   ├── constants.js
│   │   └── index.js
│   ├── .env.example
│   └── package.json
├── .gitignore
└── README.md
```

## Local setup

**Prerequisites:** Node 18+, npm, and MongoDB (local instance or MongoDB Atlas).

### 1. API

```bash
cd server
npm install
cp .env.example .env
```

Fill in `server/.env`:

```dotenv
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/hue
JWT_SECRET=replace_with_a_long_random_secret
CLIENT_URL=http://localhost:5173
```

```bash
npm run dev    # nodemon, or: npm start
```

### 2. Client

In a second terminal:

```bash
cd client
npm install
cp .env.example .env
```

Fill in `client/.env`:

```dotenv
VITE_API_URL=http://localhost:5000/api
```

```bash
npm run dev
```

The app runs at `http://localhost:5173`; the API health check is at `http://localhost:5000/api/health`.

`CLIENT_URL` must match the frontend origin without a trailing slash (the server also normalizes one if present). `VITE_API_URL` must include the `/api` suffix.

## API

Base URL: `http://localhost:5000/api`. All requests and responses are JSON. Errors are always `{ message }` with the appropriate status code. Authenticated routes expect `Authorization: Bearer <jwt>`.

| Method | Endpoint | Auth | Request | Response |
| --- | --- | --- | --- | --- |
| `GET` | `/health` | — | — | `{ ok: true }` |
| `POST` | `/auth/signup` | — | `{ username, email, password }` (password min 6) | `201 { token, user }` |
| `POST` | `/auth/login` | — | `{ email, password }` | `{ token, user }` |
| `GET` | `/auth/me` | Bearer | — | `{ user }` |
| `GET` | `/posts?cursor=<ISO date>&limit=10&mood=<optional>` | Bearer | query params | `{ posts: [SerializedPost], nextCursor }` |
| `POST` | `/posts` | Bearer | `{ text?, image?, mood }` | `201 { post: SerializedPost, user }` |
| `POST` | `/posts/:id/like` | Bearer | — | `{ post: SerializedPost }` |
| `POST` | `/posts/:id/comments` | Bearer | `{ text }` | `201 { post: SerializedPost }` |

`user` in auth responses is `{ id, username, email, streak }`. `SerializedPost` is `{ id, author: { id, username, streak }, text, image, mood, createdAt, likeCount, likedByMe, likedBy, commentCount, comments: [{ id, username, text, createdAt }] }`, where `likedBy` holds the first two usernames.

## Deployment notes

- **Database (MongoDB Atlas):** create a cluster and database (for example `hue`), then use its connection string as `MONGO_URI`. The app only ever uses the `users` and `posts` collections.
- **API (Render):**
  - Create a Web Service from this repository with **Root Directory** `server`.
  - Build command: `npm install`; start command: `npm start` (`node src/index.js`). `engines.node` is `>=18`.
  - Environment variables: `MONGO_URI`, `JWT_SECRET`, and `CLIENT_URL=https://<your-vercel-app>.vercel.app` (no trailing slash). Render supplies `PORT`.
- **Client (Vercel):**
  - Create a project from this repository with **Root Directory** `client`, framework **Vite**, build command `npm run build`, output directory `dist`.
  - Environment variable: `VITE_API_URL=https://<your-render-service>.onrender.com/api`.
  - `client/vercel.json` rewrites all routes to `/` so React Router deep links work on refresh.
- **CORS:** the API only allows the exact `CLIENT_URL` origin. Update it whenever the frontend URL changes, and redeploy.
- Free Render services sleep when idle; the first request can take ~50 seconds, and the feed shows “Waking up the server, hang tight…” while waiting.

## Live demo

- **Client (Vercel):** `https://your-client.vercel.app`
- **API (Render):** `https://your-api.onrender.com/api`

Replace these placeholders with the deployed URLs after the first deployment.

## Smoke test checklist

- [ ] **Signup** — create an account; receive a token and land on the feed.
- [ ] **Login** — log out, log back in with the same email/password.
- [ ] **Text post** — post text with a mood; it appears at the top of the feed in its mood gradient.
- [ ] **Image post** — attach an image (with or without text); it is compressed and renders in the card.
- [ ] **Like** — like/unlike a post; the heart and count update immediately and the username appears in “Liked by”.
- [ ] **Comment** — add a comment; it appears in the section and the comment count increments.
- [ ] **Refresh persistence** — reload the page; posts, likes, and comments are still there.
