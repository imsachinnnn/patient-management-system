# Patient Management System

A full-stack Patient Management & Billing application built with React, Redux Toolkit, NestJS, TypeORM, PostgreSQL, and Razorpay.

---

## 1. Project Overview

The system enables clinic staff to:
- Sign in securely using JWT authentication.
- View clinic metrics (total patients, total bills, total paid, total pending) and recent activity on the Dashboard.
- Create, search (by name), filter (by gender), view, edit, and delete patient records.
- Create, filter, view, edit, and delete patient bills with itemized amount and tax breakdown.
- Process online payments via Razorpay Checkout with server-side HMAC-SHA256 verification and review full payment history.

---

## 2. Technology Stack

- **Frontend**: React 18, TypeScript, Vite, Redux Toolkit, React Router v6, Axios, Lucide Icons
- **Backend**: NestJS 12, TypeScript, TypeORM, Passport JWT, bcrypt, class-validator, Razorpay SDK
- **Database**: PostgreSQL 15+

---

## 3. Architecture & Data Flow

```
React UI -> Redux Toolkit Slices -> Axios (/api/*) -> NestJS Controllers/Services -> TypeORM -> PostgreSQL
                                                                                   └─> Razorpay API
```

### Why Redux Toolkit & How State Flows

Redux Toolkit centralizes shared application state—authentication tokens, user session, patient records, search/filter state, billing records, payment status, loading indicators, and API errors—into a single predictable store instead of scattering async state across routes.

1. **Component Event**: A React component dispatches an async thunk (e.g., `dispatch(loginUser(...))`, `dispatch(fetchPatients(...))`, `dispatch(createRazorpayOrder(billId))`).
2. **Async Thunk & Axios**: The thunk calls the NestJS REST API via `apiClient` (attaching `Authorization: Bearer <token>`).
3. **Slice Reducers (`extraReducers`)**:
   - `pending`: sets `loading` / `actionLoading` / `paymentLoading` to `true` and clears stale errors.
   - `fulfilled`: updates store state (`user`, `patients`, `bills`, `payments`, `summary`) and records success feedback.
   - `rejected`: extracts standardized error messages via `extractApiError` so UI banners display actionable errors.
4. **UI Re-render**: Subscribed components (`useAppSelector`) immediately reflect updated state and refresh lists after create, update, delete, or payment operations.

---

## 4. Folder Structure

```
patient-management-system/
├── docker-compose.yml          # Optional PostgreSQL 15 container
├── README.md                   # Setup & usage guide
├── API_DOCS.md                 # REST API endpoints reference
├── RAZORPAY_INTEGRATION.md     # Razorpay flow & test mode instructions
├── docs/
│   └── er-diagram.md           # Database ER diagram (Mermaid)
├── backend/
│   ├── .env.example
│   ├── test-db.js              # PostgreSQL connectivity check script
│   └── src/
│       ├── auth/               # JWT login, registration, guard, strategy
│       ├── patients/           # Patient CRUD, search, gender filter, pagination
│       ├── billing/            # Bill CRUD, amount/tax calculation, SQL stats
│       ├── payments/           # Razorpay order creation, HMAC verification, failure logging
│       ├── dashboard/          # Combined dashboard summary endpoint
│       ├── database/
│       │   ├── schema.sql      # PostgreSQL DDL & initial admin seed
│       │   ├── enums.ts
│       │   └── entities/       # User, Patient, Bill, Payment
│       ├── common/filters/     # Global HttpExceptionFilter
│       ├── app.module.ts
│       └── main.ts
└── frontend/
    ├── .env.example
    ├── index.html
    ├── vite.config.ts
    └── src/
        ├── api/client.ts       # Axios instance with auth & 401 interceptors
        ├── store/              # Redux store & slices
        ├── components/         # AdminLayout, ProtectedRoute, Modal, AlertBanner, LoadingSpinner
        ├── pages/              # Login, Dashboard, Patients, PatientForm, PatientDetails, Billing, BillForm, BillDetails, Payments
        ├── utils/              # Formatters, validation helpers, Razorpay checkout helper
        ├── types/              # Shared TypeScript interfaces & enums
        ├── index.css
        ├── App.tsx
        └── main.tsx
```

---

## 5. Prerequisites

- **Node.js** v20+ (v22 recommended) & **npm**
- **PostgreSQL** 15+ (local installation with pgAdmin, or Docker)

---

## 6. Installation

```powershell
cd backend
npm install

cd ../frontend
npm install
```

---

## 7. Environment Variable Configuration

### Backend (`backend/.env`)
Copy `backend/.env.example` to `backend/.env` and configure your values:

```env
PORT=3000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173

DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=postgres
DB_NAME=patient_management
DB_SSL=false
DB_SYNCHRONIZE=false

JWT_SECRET=change_this_to_a_long_random_secret
JWT_EXPIRES_IN=24h

RAZORPAY_KEY_ID=rzp_test_your_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
```

### Frontend (`frontend/.env`)
Optional. Copy `frontend/.env.example` to `frontend/.env` only if you want to override the `/api` Vite proxy.

---

## 8. Database Setup

### Option A: Local PostgreSQL / pgAdmin
1. Create a database named `patient_management`.
2. Execute [`backend/src/database/schema.sql`](backend/src/database/schema.sql) in pgAdmin Query Tool.
3. Verify connectivity:
   ```powershell
   cd backend
   npm run test:db
   ```

### Option B: Docker Compose
```powershell
docker-compose up -d
```

---

## 9. Running the Application

**Terminal 1 (Backend):**
```powershell
cd backend
npm run start:dev
```
Runs at `http://localhost:3000/api`. Default admin credentials: `admin@patientms.com` / `Admin@123`.

**Terminal 2 (Frontend):**
```powershell
cd frontend
npm run dev
```
Open `http://localhost:5173`.

---

## 10. Verification & Tests

```powershell
# Backend lint, build, and unit tests
cd backend
npm run lint
npm run build
npm test

# Frontend TypeScript check & production build
cd ../frontend
npm run build
```

---

## 11. Documentation

- API reference: [`API_DOCS.md`](API_DOCS.md)
- Razorpay setup & payment lifecycle: [`RAZORPAY_INTEGRATION.md`](RAZORPAY_INTEGRATION.md)
- Database ER diagram: [`docs/er-diagram.md`](docs/er-diagram.md)
