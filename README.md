# SplitSmart — Expense Split Calculator

SplitSmart is a responsive, full-stack expense-sharing app built as an Advanced Web Technology mini-project. Create groups, record shared expenses, calculate fair balances, and track settlement payments. The frontend uses the real Express API; MongoDB Atlas stores all groups, expenses, and settlements.

> **Before using the app:** configure a MongoDB Atlas URI in `backend/.env`. Without database credentials the API starts in a visible disconnected state and data endpoints return an error; it never substitutes fake records.

## Features

- Dashboard totals, member balances, recent activity, and group overview.
- Groups with 2–50 members and optional email addresses.
- Email/password sign up and sign in with MongoDB user records and hashed passwords.
- Private group data scoped to the signed-in account; logout requires confirmation.
- Equal splits (including exact paise rounding) and custom per-member shares.
- Expense history with group filtering and confirmed deletion.
- Per-group paid/owed/net balances and minimized transfer suggestions.
- Pending and completed settlements; completed transfers update net balances.
- Input validation, centralized API errors, health check, and explicit CORS allow-list.
- Responsive layouts for desktop and mobile.

## Technology

- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, React Router, Axios, Lucide React.
- **Backend:** Node.js, Express, TypeScript, Mongoose, dotenv, CORS.
- **Database:** MongoDB Atlas.
- **Hosting-ready:** Vercel (frontend) and Render (backend).

## Folder structure

```text
expense-split-calculator/
├── frontend/
│   ├── public/
│   └── src/
│       ├── components/
│       ├── context/
│       ├── hooks/
│       ├── pages/
│       ├── services/
│       └── types/
├── backend/
│   └── src/
│       ├── config/
│       ├── controllers/
│       ├── middleware/
│       ├── models/
│       ├── routes/
│       ├── services/
│       └── types/
├── .gitignore
└── README.md
```

## Run locally

Use Node.js 20 or newer. Open two terminals in the project root.

### 1. Configure MongoDB Atlas

1. Create a free MongoDB Atlas cluster and a **database user** with a strong password. The database user is separate from your Atlas website login.
2. In **Network Access**, add your current IP for local development. For Render, allow the Render server to reach Atlas; Atlas documents `0.0.0.0/0` as an option when a fixed outbound IP is unavailable. Use a strong database password and restrict access further when possible.
3. Choose **Connect → Drivers**, copy the Node.js connection string, replace the username/password placeholders, and add the database name `splitsmart`.
4. Copy `backend/.env.example` to `backend/.env`; set `MONGODB_URI` to the connection string and replace `JWT_SECRET` with a random secret of at least 32 characters. Never commit `.env`.

### 2. Start the backend

```powershell
cd backend
npm install
npm run dev
```

The API listens on the port in `backend/.env` (the example uses 5001). Check `/api/health`; a healthy response includes `"database":"connected"`. If Atlas cannot be reached, check the URI, database-user password (URL-encode special characters), and Atlas Network Access settings.

### 3. Start the frontend

In another terminal:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Open the Vite URL printed in the terminal (normally `http://localhost:5173`). Set `VITE_API_URL` in `frontend/.env` to the backend port, for example `http://localhost:5001/api`. Restart Vite after changing an environment variable.

### Production builds

```powershell
cd backend
npm run build
npm start
```

```powershell
cd frontend
npm run build
npm run preview
```

## Environment variables

| Variable | App | Purpose |
|---|---|---|
| `PORT` | Backend | HTTP port; Render provides this automatically. |
| `MONGODB_URI` | Backend | Private MongoDB Atlas connection string. |
| `JWT_SECRET` | Backend | Random secret of at least 32 characters for signing sessions. |
| `NODE_ENV` | Backend | Set to `production` when deployed. |
| `FRONTEND_URL` | Backend | Primary allowed browser origin, e.g. `http://localhost:5173`. |
| `CORS_ORIGINS` | Backend | Optional comma-separated extra allowed origins, e.g. the Vercel production URL. |
| `VITE_API_URL` | Frontend | API base URL ending in `/api`; use localhost locally and the Render URL in Vercel. |

Never put `MONGODB_URI` or `JWT_SECRET` in a frontend variable or commit real `.env` files.

## API endpoints

`GET /` redirects to the Vercel frontend configured by `FRONTEND_URL` (or the project’s deployed Vercel URL when unset). `GET /health` returns the liveness response without requiring MongoDB. `GET /api/health` reports database readiness and returns 503 until MongoDB connects.

All application endpoints below are relative to `/api`. JSON errors include a `message`. Group, expense, balance, and settlement endpoints require `Authorization: Bearer <token>`.

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/auth/signup` | Create `{ name, email, password }`; returns a bearer token. |
| `POST` | `/auth/login` | Sign in with `{ email, password }`; returns a bearer token. |
| `GET` | `/auth/me` | Return the signed-in account. |
| `GET` | `/health` | API and MongoDB readiness. Returns 503 until MongoDB connects. |
| `POST` | `/groups` | Create `{ "name": "...", "members": [{ "name": "...", "email": "optional" }] }`. |
| `GET` | `/groups` | List groups, newest first. |
| `GET` | `/groups/:id` | Get a group. |
| `DELETE` | `/groups/:id` | Delete the group and its associated expenses and settlements. |
| `GET` | `/groups/:id/balances` | Per-member totals and simplified settlement suggestions. |
| `POST` | `/expenses` | Create `{ groupId, title, amount, paidBy, splitMethod, splits, description? }`. Every member must appear once in `splits: [{ memberId, amount }]`; amounts must sum to the total. |
| `GET` | `/expenses` | List all expenses; optional `?groupId=<id>` filter. |
| `GET` | `/expenses/:id` | Get an expense. |
| `DELETE` | `/expenses/:id` | Delete an expense. |
| `POST` | `/settlements` | Record `{ groupId, fromMemberId, toMemberId, amount, status?, note? }`. |
| `GET` | `/settlements` | List settlements, newest first. |
| `PATCH` | `/settlements/:id` | Update `status` to `pending` or `completed`, and/or update `note`. Only completed settlements affect balances. |

Invalid MongoDB ObjectIds, non-member references, invalid money amounts, and mismatched splits are rejected with a 4xx response. Passwords are hashed with bcrypt; raw passwords are never stored. User data is scoped to the authenticated account.

## Deployment

### Render backend

1. Push the project to GitHub and create a Render **Web Service** from that repository.
2. Set **Root Directory** to `backend`.
3. Set **Build Command** to `npm ci`; set **Start Command** to `npm start`. The backend's `postinstall` script runs the TypeScript build during installation, so even an `npm install` build command generates `backend/dist/server.js`. The backend `.npmrc` ensures compiler dependencies are installed when `NODE_ENV=production`.
4. Add `MONGODB_URI`, a strong random `JWT_SECRET`, `NODE_ENV=production`, `FRONTEND_URL=<your exact Vercel origin>`, and optionally `CORS_ORIGINS=<other exact trusted origins>` in Render’s environment settings. Do not include a path in an origin.
5. After deploy, verify `https://<your-render-service>/api/health` reports a connected database.

### Vercel frontend

1. Import the GitHub repository as a Vercel project and set **Root Directory** to `frontend`.
2. The production frontend defaults to `https://calculator-1-hj5d.onrender.com/api`. If using a different backend, set `VITE_API_URL=https://<your-render-service>/api` in Vercel’s project environment variables.
3. Deploy. Vite’s static output is `dist`; Vercel’s Vite framework preset detects the build. `frontend/vercel.json` rewrites client-side React Router URLs to the app entry point, including on refresh.
4. Add the deployed Vercel origin to the Render `FRONTEND_URL` or `CORS_ORIGINS`, then redeploy the backend if needed.
5. Verify the app can list groups and create a test group. Remove test data when finished.

## Screenshots

Add screenshots of the running app here after configuring Atlas and opening the application:

| View | Screenshot |
|---|---|
| Dashboard | _Add `screenshots/dashboard.png`_ |
| Groups | _Add `screenshots/groups.png`_ |
| Expense history | _Add `screenshots/expenses.png`_ |

## GitHub setup

Run these commands from the project root after reviewing the files. Create an empty repository on GitHub first (or use GitHub CLI if installed), then substitute your repository URL:

```powershell
git init
git add .
git commit -m "Build SplitSmart expense split calculator"
git branch -M main
git remote add origin https://github.com/<YOUR-USERNAME>/<YOUR-REPOSITORY>.git
git push -u origin main
```

Check `git status --short` before pushing; `.env` files are ignored. These instructions do not mean the repository has already been published.

- **GitHub repository:** `<add your repository URL>`
- **Live frontend:** `<add your Vercel URL>`
- **Backend API:** `<add your Render URL>`
