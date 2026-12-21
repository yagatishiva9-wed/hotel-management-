# Grand Horizon — Restaurant Management & Boarding/Lodging Platform

A full-stack hospitality platform unifying hotel room reservations, boarding/lodging services, restaurant dining & kitchen operations, combined stay billing, Razorpay checkout verification, and role-based analytics dashboards.

---

## Tech Stack

- **Frontend:** React.js (Vite), Tailwind CSS, React Router, Axios, Lucide React, Recharts
- **Backend:** Node.js, Express.js, Mongoose ODM, JWT, bcryptjs, express-validator, express-rate-limit, Helmet, CORS, Multer
- **Database:** MongoDB
- **Integrations:** Razorpay (Test Mode + HMAC-SHA256 verification), Cloudinary (image uploads with local fallback)
- **Testing:** Vitest + Supertest

---

## Project Structure

```text
project/
├── backend/
│   ├── src/
│   │   ├── config/          # DB connection, env loader, Cloudinary, Razorpay
│   │   ├── controllers/     # Auth, rooms, bookings, menu, cart, orders, tables, billing, reports
│   │   ├── middleware/      # JWT auth, RBAC, validation, rate-limit, error handler, upload
│   │   ├── models/          # 15 Mongoose schemas with indexes & timestamps
│   │   ├── routes/          # REST API routes with express-validator
│   │   ├── services/        # Atomic room booking overlap-prevention service
│   │   ├── utils/           # API envelope, pricing/GST/coupons, sequential counters, seed script
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   │   └── api.test.js      # Booking concurrency, Razorpay HMAC, and RBAC integration tests
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── admin/           # Admin executive dashboard
│   │   ├── components/      # Navbar, Footer, DashboardLayout, RazorpayModal, InvoicePrintView, panels
│   │   ├── context/         # AuthContext, CartContext, ToastContext
│   │   ├── pages/           # Customer-facing pages (Home, Rooms, Menu, Cart, Bookings, Orders, etc.)
│   │   ├── services/        # Axios client & API methods
│   │   ├── staff/           # Restaurant Manager, Receptionist, Kitchen Staff dashboards
│   │   └── utils/           # Currency/date formatters, role helpers, CSV export
│   └── .env.example
└── README.md
```

---

## Local Setup & Running

### Prerequisites
- Node.js `>= 18`
- MongoDB running locally on `mongodb://127.0.0.1:27017` (or a MongoDB Atlas URI)

### 1. Backend Setup
```bash
cd backend
cp .env.example .env
npm install
npm run seed
npm run dev
```
The API runs at `http://localhost:5000`.

### 2. Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
The frontend runs at `http://localhost:5173`.

### 3. Run Automated Backend Tests
```bash
cd backend
npm test
```

### 4. Build Frontend for Production
```bash
cd frontend
npm run build
```

---

## Environment Variables

### Backend (`backend/.env`)
| Variable | Description | Default |
|---|---|---|
| `PORT` | Express server port | `5000` |
| `NODE_ENV` | `development`, `test`, or `production` | `development` |
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/grand_horizon` |
| `JWT_SECRET` | Secret key for signing JWTs | — |
| `JWT_EXPIRES_IN` | Token expiration window | `7d` |
| `FRONTEND_URL` | Allowed CORS origin(s) | `http://localhost:5173` |
| `RAZORPAY_KEY_ID` | Razorpay test/live key ID | — |
| `RAZORPAY_KEY_SECRET` | Razorpay secret for HMAC-SHA256 verification | — |
| `CLOUDINARY_CLOUD_NAME` | Optional Cloudinary cloud name | — |
| `CLOUDINARY_API_KEY` | Optional Cloudinary API key | — |
| `CLOUDINARY_API_SECRET` | Optional Cloudinary API secret | — |
| `DEFAULT_TAX_RATE` | Default GST % | `12` |
| `BOOKING_CANCELLATION_CUTOFF_HOURS` | Customer cancellation cutoff before check-in | `24` |

### Frontend (`frontend/.env`)
| Variable | Description | Default |
|---|---|---|
| `VITE_API_URL` | Backend REST API base URL | `http://localhost:5000/api` |
| `VITE_RAZORPAY_KEY_ID` | Razorpay public Key ID | — |

---

## Seeded Demo Accounts

All seeded accounts share the password: **`Password@123`**

| Role | Email | Dashboard Route |
|---|---|---|
| Admin | `admin@grandhorizon.com` | `/admin` |
| Restaurant Manager | `manager@grandhorizon.com` | `/staff/restaurant` |
| Receptionist | `reception@grandhorizon.com` | `/staff/reception` |
| Kitchen Staff | `kitchen@grandhorizon.com` | `/staff/kitchen` |
| Customer | `customer@grandhorizon.com` | `/my-bookings` |

Seeded promotional coupons: `WELCOME10` (10% off, min ₹500), `STAY500` (₹500 off, min ₹3,000), `FEAST15` (15% off, min ₹1,200).

---

## Deployment Guide

The app has three parts: a MongoDB Atlas database, a Render backend, and a Vercel or Netlify frontend. Deploy in this order: database, backend, frontend, then update CORS. The frontend link is the single link you share. It calls the backend, and the backend uses the database.

### 1. Database: MongoDB Atlas
1. Create a free cluster at https://www.mongodb.com/cloud/atlas/register.
2. In **Database Access**, add a database user with a strong password.
3. In **Network Access**, add `0.0.0.0/0` so Render can connect. You can use a narrower rule later.
4. Click **Connect** → **Drivers** and copy the string that starts with `mongodb+srv://`. Put your user password in it and add `/grand_horizon` before the `?`.
   Example: `mongodb+srv://ghuser:PASSWORD@cluster0.xxxxx.mongodb.net/grand_horizon?retryWrites=true&w=majority`

Atlas replica sets also activate multi-document MongoDB transactions in `bookingService.js`.

### 2. Backend: Render
1. Sign up at https://render.com with GitHub.
2. Click **New** → **Blueprint** and pick the repo `yagatishiva9-wed/hotel-management-`. Render reads `render.yaml` from the repo root.
3. Set these values in the Render environment settings:

| Variable | Value |
|---|---|
| `MONGO_URI` | Atlas connection string from step 1 |
| `JWT_SECRET` | Long random string. Run `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` to make one |
| `FRONTEND_URL` | Frontend URL from step 3. Use `http://localhost:5173` for now and update it after step 3 |
| `RAZORPAY_KEY_ID` | Razorpay test key ID |
| `RAZORPAY_KEY_SECRET` | Razorpay test key secret |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name (optional) |
| `CLOUDINARY_API_KEY` | Cloudinary API key (optional) |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret (optional) |

`render.yaml` already sets `NODE_ENV=production`, `PORT=10000`, `JWT_EXPIRES_IN=7d`, `DEFAULT_TAX_RATE=12` and `BOOKING_CANCELLATION_CUTOFF_HOURS=24`.

4. Wait for the deploy. The service address is `https://<service-name>.onrender.com`. Open `https://<service-name>.onrender.com/api/health`. It must show `"status":"ok"`.
5. **Seed the database on Render:** open the Render **Shell** tab for the service and run:
   ```bash
   npm run seed
   ```
   This clears all collections first. Run it only on a new, empty database.

**Railway instead:** set root directory `backend`, build `npm install`, start `npm start`, and set the same variables. Railway sets `PORT` itself. Do not set `PORT` there.

### 3. Frontend: Vercel (or Netlify)
1. Sign up at https://vercel.com with GitHub.
2. Click **Add New** → **Project** and pick the repo `yagatishiva9-wed/hotel-management-`.
3. Set **Root Directory** to `frontend`. Vercel detects Vite. Keep build `npm run build` and output `dist`. `frontend/vercel.json` sends all routes to `index.html`.
4. Set these values in the Vercel environment settings:

| Variable | Value |
|---|---|
| `VITE_API_URL` | `https://<service-name>.onrender.com/api` |
| `VITE_RAZORPAY_KEY_ID` | Razorpay test key ID (the public one) |

5. Click **Deploy**. The frontend link is `https://<project-name>.vercel.app`. Share this link.

**Netlify instead:** import the repo, set **Base directory** to `frontend`, build command `npm run build`, publish directory `dist`, and set the same two variables. `frontend/netlify.toml` adds the same route rule.

### 4. Update CORS on Render
Go to Render → your backend → **Environment**. Set `FRONTEND_URL` to your frontend link, for example `https://hotel-management.vercel.app`. You can list more than one origin, separated by commas. Save. Render redeploys the backend itself.

Without this update, the browser blocks API calls from the frontend and login fails.

### Notes
- Render free services sleep when not used. The first request after a rest can take about 50 seconds.
- Demo accounts are listed above. The shared password is `Password@123`.
