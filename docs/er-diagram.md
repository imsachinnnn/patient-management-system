# Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    USERS {
        UUID id PK "Default gen_random_uuid()"
        VARCHAR email UK "Unique, Indexed"
        VARCHAR password "Bcrypt hashed"
        VARCHAR name "Full user name"
        VARCHAR role "ADMIN | STAFF"
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    PATIENTS {
        UUID id PK "Default gen_random_uuid()"
        VARCHAR name "Indexed"
        INTEGER age "Check (age > 0)"
        VARCHAR gender "MALE | FEMALE | OTHER, Indexed"
        VARCHAR phone "Contact number"
        VARCHAR email UK "Unique, Indexed"
        TEXT address "Residential address"
        TIMESTAMPTZ created_at "Indexed DESC"
        TIMESTAMPTZ updated_at
    }

    BILLS {
        UUID id PK "Default gen_random_uuid()"
        UUID patient_id FK "References PATIENTS(id) ON DELETE CASCADE"
        VARCHAR bill_number UK "Unique"
        TEXT description "Service description"
        NUMERIC amount "NUMERIC(12, 2)"
        NUMERIC tax "NUMERIC(12, 2) Default 0"
        NUMERIC total_amount "NUMERIC(12, 2) Computed amount + tax"
        ENUM status "PENDING | PAID | FAILED | CANCELLED"
        DATE due_date "Optional due date"
        TIMESTAMPTZ created_at "Indexed DESC"
        TIMESTAMPTZ updated_at
    }

    PAYMENTS {
        UUID id PK "Default gen_random_uuid()"
        UUID bill_id FK "References BILLS(id) ON DELETE CASCADE"
        VARCHAR razorpay_order_id UK "Unique order ID"
        VARCHAR razorpay_payment_id "Razorpay payment ID"
        VARCHAR razorpay_signature "HMAC-SHA256 signature"
        NUMERIC amount "NUMERIC(12, 2)"
        VARCHAR currency "Default 'INR'"
        ENUM status "CREATED | PAID | FAILED"
        VARCHAR payment_method "Payment method"
        TIMESTAMPTZ created_at "Indexed DESC"
        TIMESTAMPTZ updated_at
    }

    PATIENTS ||--o{ BILLS : "has many (1:N)"
    BILLS ||--o{ PAYMENTS : "has many (1:N)"
```
