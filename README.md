# SocialPlanet — Mini Social Post Application

A full-stack Mini Social Post web application built for the **3W Full Stack Internship Assignment (Task 1)**, inspired by the **Social Page** of the TaskPlanet app.

Users can create accounts, publish text and/or image posts, browse a public feed, search and filter posts, like with instant feedback (viewing the usernames of everyone who liked), and comment with usernames stored directly in MongoDB.

---

## Key Features

- **Authentication**: Secure signup & login using email, username, and password (`bcryptjs` password hashing + JWT bearer tokens). Protected actions auto-prompt login while the feed remains publicly viewable.
- **Flexible Post Creation**: Publish **text only**, **image only**, or **both** (neither field is individually mandatory). Supports both **device image upload** (with client-side Canvas compression) and **direct image URL**.
- **Public Social Feed**: Displays username, colored avatar initials, relative timestamp, post text/image, total likes count, "Liked by" summary, and total comments count.
- **Instant Like & Comment Updates**: Optimistic UI updates reflect likes and comments immediately while persisting to MongoDB and syncing with the server response.
- **Username Tracking**: Stores the usernames of users who liked (`posts.likes[]`) and commented (`posts.comments[]`). Clicking the "Liked by" line opens a modal listing everyone who liked the post.
- **Bonus Enhancements**:
  - Clean, modern TaskPlanet-inspired UI built strictly with **Basic CSS** (**no TailwindCSS**).
  - Fully responsive layout (3-column desktop view + fixed mobile bottom navigation bar).
  - Server-side **pagination** (`page`, `limit`, `hasMore`) with a *Load more posts* button.
  - Filter tabs: **All Posts**, **Most Liked**, **Most Commented**, and **My Posts**.
  - Live debounced **search** across post content and usernames.
  - Shareable single-post pages (`/posts/:id`) and full-screen image lightbox.
  - Delete support for own posts and comments (post owners can also moderate comments on their posts).

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 18, Vite, React Router, Lucide Icons, **Basic CSS** (no TailwindCSS) |
| **Backend** | Node.js, Express.js, Mongoose, JWT, bcryptjs, Multer |
| **Database** | MongoDB / MongoDB Atlas (**strictly 2 collections**) |

---

## Database Schema (Strictly 2 Collections)

As required by the assignment, the database uses **only two MongoDB collections**:

1. **`users`**
   - `username` (unique, 3–30 chars)
   - `email` (unique, lowercase)
   - `password` (bcrypt hashed, excluded from queries by default)
   - `avatarColor`
   - `createdAt`, `updatedAt`

2. **`posts`**
   - `author` (ObjectId ref `User`)
   - `username` (String)
   - `avatarColor` (String)
   - `text` (String, optional if `image` provided)
   - `image` (String — compressed base64 data URI or validated `http(s)` URL, optional if `text` provided)
   - `likes` (embedded array: `[{ user, username, avatarColor, createdAt }]`)
   - `comments` (embedded array: `[{ user, username, avatarColor, text, createdAt }]`)
   - `likesCount`, `commentsCount` (denormalized counters for efficient sorting & pagination)
   - `createdAt`, `updatedAt`

> Storing uploaded images as compressed data URIs inside `posts` also ensures images persist cleanly across restarts on ephemeral hosting like Render's free tier (no external bucket required).

---

## Folder Structure

```text
.
├── backend/
│   ├── config/
│   │   └── db.js                 # MongoDB connection
│   ├── controllers/
│   │   ├── authController.js     # signup, login, getMe
│   │   └── postController.js     # feed, pagination, CRUD, like, comment
│   ├── middleware/
│   │   └── auth.js               # JWT protect & optionalAuth
│   ├── models/
│   │   ├── User.js               # `users` collection schema
│   │   └── Post.js               # `posts` collection schema (embedded likes & comments)
│   ├── routes/
│   │   ├── authRoutes.js
│   │   └── postRoutes.js
│   ├── utils/
│   │   ├── avatarColors.js
│   │   └── validators.js
│   ├── .env.example
│   ├── package.json
│   ├── render.yaml               # Render deployment blueprint
│   └── server.js                 # Express app entry point
├── frontend/
│   ├── public/
│   │   └── _redirects            # Netlify SPA routing fallback
│   ├── src/
│   │   ├── api/
│   │   │   └── client.js         # API wrapper (auth & posts)
│   │   ├── components/
│   │   │   ├── AuthModal.jsx     # Reusable login/signup form & modal
│   │   │   ├── Avatar.jsx
│   │   │   ├── BottomNav.jsx     # Mobile bottom navigation bar
│   │   │   ├── CreatePostCard.jsx
│   │   │   ├── FeedSkeleton.jsx
│   │   │   ├── ImageLightbox.jsx
│   │   │   ├── LikesModal.jsx    # Shows usernames of everyone who liked
│   │   │   ├── Navbar.jsx
│   │   │   ├── PostCard.jsx      # Optimistic likes & comments UI
│   │   │   └── Toast.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── AuthPage.jsx
│   │   │   ├── FeedPage.jsx
│   │   │   └── PostDetailPage.jsx
│   │   ├── utils/
│   │   │   └── formatters.js     # Relative time, image compression, helpers
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── styles.css            # Custom responsive CSS (zero TailwindCSS)
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── vercel.json               # Vercel SPA rewrite config
│   └── vite.config.js
├── .gitignore
└── README.md
```

---

## API Endpoints

### Auth (`/api/auth`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/signup` | Public | Register a new account (`username`, `email`, `password`) |
| `POST` | `/api/auth/login` | Public | Login (`email`, `password`) and receive JWT |
| `GET` | `/api/auth/me` | Protected | Get the currently authenticated user |

### Posts (`/api/posts`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/posts` | Public | Paginated feed (`page`, `limit`, `sort`, `search`, `mine`) |
| `GET` | `/api/posts/:id` | Public | Fetch a single post by ID |
| `POST` | `/api/posts` | Protected | Create a post (`text`, `image` URL/data URI, or `imageFile` upload) |
| `DELETE` | `/api/posts/:id` | Protected (Owner) | Delete own post |
| `POST` | `/api/posts/:id/like` | Protected | Toggle like and store/remove username in `post.likes` |
| `POST` | `/api/posts/:id/comments` | Protected | Add a comment with username stored in `post.comments` |
| `DELETE` | `/api/posts/:id/comments/:commentId` | Protected (Owner) | Delete own comment (or post owner moderates) |

### Health Check
- `GET /api/health` — Returns API status JSON.

---

## Local Setup

### 1. Backend
```bash
cd backend
npm install
cp .env.example .env
# Edit backend/.env with your MongoDB URI and a strong JWT_SECRET
npm run dev
```
The API will start on `http://localhost:5000`.

### 2. Frontend
Open a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. Vite automatically proxies `/api` requests to `http://localhost:5000`.

---

## Deployment Guide

### 1. Database — MongoDB Atlas
1. Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Create a database user (username + password).
3. In **Network Access**, allow access from `0.0.0.0/0` (so Render can connect).
4. Copy the connection string (`mongodb+srv://...`) and append your DB name (e.g. `/mini_social`).

### 2. Backend — Render
1. Push this repo to a **public** GitHub repository.
2. On [Render](https://render.com/), create a **New → Web Service** from your repo.
3. Set **Root Directory** to `backend`, **Build Command** to `npm install`, and **Start Command** to `npm start`.
4. Add environment variables:
   - `MONGODB_URI` = your Atlas connection string
   - `JWT_SECRET` = a long random secret string
   - `JWT_EXPIRES_IN` = `7d`
   - `CLIENT_URL` = your deployed frontend URL (e.g. `https://your-app.vercel.app`) — you can comma-separate multiple URLs.
5. Copy the Render URL (e.g. `https://mini-social-backend.onrender.com`).

### 3. Frontend — Vercel (or Netlify)
1. On [Vercel](https://vercel.com/) (or Netlify), import the same GitHub repository.
2. Set **Root Directory** to `frontend`.
3. Build command: `npm run build` | Output directory: `dist`.
4. Add environment variable:
   - `VITE_API_URL` = `https://mini-social-backend.onrender.com/api`
5. Deploy! SPA routes (`/login`, `/signup`, `/posts/:id`) work out of the box via `vercel.json` and `public/_redirects`.
6. Update `CLIENT_URL` on Render if needed to match your final Vercel/Netlify URL.
