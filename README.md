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

1. **Database (MongoDB Atlas):** Create a free/dedicated M0+ cluster, whitelist your backend host IPs, and copy the SRV connection string into `MONGO_URI`. (Atlas replica sets also automatically activate multi-document MongoDB ACID transactions in `bookingService.js`).
2. **Backend (Render / Railway):**
   - Root directory: `backend`
   - Build command: `npm install`
   - Start command: `npm start`
   - Set all environment variables from `backend/.env.example` with `NODE_ENV=production` and `FRONTEND_URL` set to your deployed frontend URL.
3. **Frontend (Vercel / Netlify):**
   - Root directory: `frontend`
   - Build command: `npm run build`
   - Output directory: `dist`
   - Set `VITE_API_URL` to your deployed backend URL (e.g., `https://api.yourdomain.com/api`).
