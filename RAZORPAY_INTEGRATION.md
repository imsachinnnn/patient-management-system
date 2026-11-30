# Razorpay Payment Integration Guide

## 1. Payment Lifecycle

1. User clicks **Pay Bill** on a pending bill.
2. Frontend dispatches `createRazorpayOrder(billId)` (`POST /api/payments/create-order`).
3. Backend validates that the bill exists, is not `PAID` or `CANCELLED`, converts `totalAmount` to paise (`Math.round(amount * 100)`), creates an order via the Razorpay SDK, persists a `Payment` record with status `CREATED`, and returns `{ orderId, amount, currency, keyId, paymentId, mode }`. `RAZORPAY_KEY_SECRET` is never returned to the frontend.
4. Frontend opens `window.Razorpay` Checkout when real keys are configured (`mode === 'razorpay'`), or a local **Test Payment Checkout** simulation modal when placeholder keys are used in non-production.
5. On completion, frontend dispatches `verifyRazorpayPayment` (`POST /api/payments/verify`).
6. Backend verifies HMAC-SHA256 (`razorpayOrderId + "|" + razorpayPaymentId` with `RAZORPAY_KEY_SECRET`) using `crypto.timingSafeEqual`.
7. Inside a PostgreSQL transaction (`dataSource.transaction`), valid signatures mark both `payments` and `bills` as `PAID`; invalid signatures persist `payments.status = 'FAILED'` and return `400 Bad Request`.
8. If Checkout fires `payment.failed`, frontend dispatches `recordRazorpayFailure` (`POST /api/payments/fail`) to persist `FAILED` in PostgreSQL.

---

## 2. Configuring Razorpay Test Keys

1. Sign up at [dashboard.razorpay.com](https://dashboard.razorpay.com/signup) and enable **Test Mode**.
2. Generate keys under **Account & Settings -> API Keys**.
3. Set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in `backend/.env` and restart the backend (`npm run start:dev`).
4. Note that Razorpay Test Mode enforces a single-order maximum limit (typically ₹5,00,000).
