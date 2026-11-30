# REST API Documentation

Base URL: `http://localhost:3000/api`

All protected endpoints require:
```http
Authorization: Bearer <jwt_access_token>
```

---

## 1. Health Check
- `GET /health` (Public) — returns `{ status: "ok", service: "patient-management-api", timestamp }`

## 2. Authentication
- `POST /auth/login` (Public) — validates email/password with `bcrypt`, returns `{ accessToken, user }`
- `POST /auth/register` (Public) — registers a `STAFF` account and returns `{ accessToken, user }`
- `GET /auth/me` (Protected) — returns current authenticated user profile

## 3. Dashboard
- `GET /dashboard` (Protected) — returns `{ stats: { totalPatients, totalBills, totalBilled, totalPaid, totalPending }, recentPatients, recentBills }`

## 4. Patients
- `GET /patients` (Protected) — supports `?search=`, `?gender=MALE|FEMALE|OTHER`, `?page=1`, `?limit=10`
- `GET /patients/:id` (Protected) — returns patient details with associated `bills` and `payments`
- `POST /patients` (Protected) — validates name, age (`> 0`), gender, phone, unique email, address
- `PATCH /patients/:id` (Protected) — partial update with duplicate email check
- `DELETE /patients/:id` (Protected) — deletes patient and cascades bills/payments

## 5. Billing
- `GET /bills/stats` (Protected) — SQL aggregation of bill counts and paid/pending totals
- `GET /bills` (Protected) — supports `?patientId=`, `?status=PENDING|PAID|FAILED|CANCELLED`, `?search=`, `?page=`, `?limit=`
- `GET /bills/:id` (Protected) — returns bill with `patient` and `payments`
- `POST /bills` (Protected) — computes `totalAmount = amount + tax`, defaults status to `PENDING`
- `PATCH /bills/:id` (Protected) — updates bill details (blocks changing amount on already `PAID` bills)
- `DELETE /bills/:id` (Protected) — deletes bill

## 6. Razorpay Payments
- `POST /payments/create-order` (Protected) — validates bill (`!PAID`, `!CANCELLED`), creates Razorpay order in paise, persists `CREATED` payment, returns `{ orderId, amount, currency, keyId, paymentId, billNumber, patientName, mode }`
- `POST /payments/verify` (Protected) — verifies HMAC-SHA256 signature (`razorpayOrderId + "|" + razorpayPaymentId`) in constant time; updates `payments` (`PAID`/`FAILED`) and `bills` (`PAID`) inside a PostgreSQL transaction
- `POST /payments/fail` (Protected) — records `FAILED` status when Razorpay Checkout reports `payment.failed`
- `GET /payments` (Protected) — lists payment history
- `GET /payments/bill/:billId` (Protected) — lists payment attempts for a specific bill
