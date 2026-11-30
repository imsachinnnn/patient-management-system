export enum Gender {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
  OTHER = 'OTHER',
}

export enum BillStatus {
  PENDING = 'PENDING',
  PAID = 'PAID',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
}

export enum PaymentStatus {
  CREATED = 'CREATED',
  PAID = 'PAID',
  FAILED = 'FAILED',
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
}

export interface Patient {
  id: string;
  name: string;
  age: number;
  gender: Gender | string;
  phone: string;
  email: string;
  address: string;
  createdAt: string;
  updatedAt: string;
  bills?: Bill[];
}

export interface Payment {
  id: string;
  billId: string;
  razorpayOrderId?: string | null;
  razorpayPaymentId?: string | null;
  razorpaySignature?: string | null;
  amount: number;
  currency: string;
  status: PaymentStatus;
  paymentMethod?: string | null;
  createdAt: string;
  bill?: Bill;
}

export interface Bill {
  id: string;
  patientId: string;
  billNumber: string;
  description?: string;
  amount?: number;
  tax?: number;
  totalAmount: number;
  status: BillStatus;
  dueDate?: string | null;
  createdAt: string;
  updatedAt: string;
  patient?: Patient;
  payments?: Payment[];
}

export interface DashboardStats {
  totalPatients: number;
  totalBills: number;
  totalBilled: number;
  totalPaid: number;
  totalPending: number;
}

export interface DashboardSummary {
  stats: DashboardStats;
  recentPatients: Patient[];
  recentBills: Bill[];
}

export interface RazorpayOrderResponse {
  orderId: string;
  amount: number;
  currency: string;
  keyId: string;
  paymentId: string;
  billNumber: string;
  patientName?: string;
  mode: 'razorpay' | 'simulation';
}
