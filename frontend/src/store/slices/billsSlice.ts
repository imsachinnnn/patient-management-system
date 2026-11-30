import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { apiClient } from '../../api/client';
import { Bill, BillStatus, Payment, RazorpayOrderResponse } from '../../types';
import { extractApiError } from '../../utils/formatters';

interface BillsState {
  bills: Bill[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  statusFilter: BillStatus | '';
  search: string;
  selectedBill: Bill | null;
  payments: Payment[];
  loading: boolean;
  paymentsLoading: boolean;
  actionLoading: boolean;
  paymentLoading: boolean;
  error: string | null;
  successMessage: string | null;
  paymentError: string | null;
}

const initialState: BillsState = {
  bills: [],
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 1,
  statusFilter: '',
  search: '',
  selectedBill: null,
  payments: [],
  loading: false,
  paymentsLoading: false,
  actionLoading: false,
  paymentLoading: false,
  error: null,
  successMessage: null,
  paymentError: null,
};

export const fetchBills = createAsyncThunk(
  'bills/fetchBills',
  async (
    params: { patientId?: string; status?: string; search?: string; page?: number; limit?: number } = {},
    { rejectWithValue },
  ) => {
    try {
      const response = await apiClient.get('/bills', { params });
      return response.data;
    } catch (err: any) {
      return rejectWithValue(extractApiError(err, 'Unable to load bills.'));
    }
  },
);

export const fetchBillById = createAsyncThunk(
  'bills/fetchBillById',
  async (id: string, { rejectWithValue }) => {
    try {
      const response = await apiClient.get(`/bills/${id}`);
      return response.data as Bill;
    } catch (err: any) {
      return rejectWithValue(extractApiError(err, 'Unable to load bill details.'));
    }
  },
);

export const createBill = createAsyncThunk(
  'bills/createBill',
  async (
    billData: {
      patientId: string;
      amount: number;
      tax?: number;
      totalAmount?: number;
      description?: string;
      dueDate?: string;
    },
    { rejectWithValue },
  ) => {
    try {
      const response = await apiClient.post('/bills', billData);
      return response.data as Bill;
    } catch (err: any) {
      return rejectWithValue(extractApiError(err, 'Unable to create bill.'));
    }
  },
);

export const updateBill = createAsyncThunk(
  'bills/updateBill',
  async (
    { id, data }: { id: string; data: Partial<Bill> },
    { rejectWithValue },
  ) => {
    try {
      const response = await apiClient.patch(`/bills/${id}`, data);
      return response.data as Bill;
    } catch (err: any) {
      return rejectWithValue(extractApiError(err, 'Unable to update bill.'));
    }
  },
);

export const deleteBill = createAsyncThunk(
  'bills/deleteBill',
  async (id: string, { rejectWithValue }) => {
    try {
      await apiClient.delete(`/bills/${id}`);
      return id;
    } catch (err: any) {
      return rejectWithValue(extractApiError(err, 'Unable to delete bill.'));
    }
  },
);

export const createRazorpayOrder = createAsyncThunk(
  'bills/createRazorpayOrder',
  async (billId: string, { rejectWithValue }) => {
    try {
      const response = await apiClient.post('/payments/create-order', { billId });
      return response.data as RazorpayOrderResponse;
    } catch (err: any) {
      return rejectWithValue(
        extractApiError(err, 'Unable to start payment. Please try again.'),
      );
    }
  },
);

export const verifyRazorpayPayment = createAsyncThunk(
  'bills/verifyRazorpayPayment',
  async (
    verificationData: {
      billId: string;
      razorpayOrderId: string;
      razorpayPaymentId: string;
      razorpaySignature: string;
      paymentMethod?: string;
    },
    { rejectWithValue },
  ) => {
    try {
      const response = await apiClient.post('/payments/verify', verificationData);
      return response.data;
    } catch (err: any) {
      return rejectWithValue(
        extractApiError(err, 'Payment verification failed. Please contact support.'),
      );
    }
  },
);

export const fetchPayments = createAsyncThunk(
  'bills/fetchPayments',
  async (limit: number = 50, { rejectWithValue }) => {
    try {
      const response = await apiClient.get('/payments', { params: { limit } });
      return response.data as Payment[];
    } catch (err: any) {
      return rejectWithValue(extractApiError(err, 'Unable to load payment history.'));
    }
  },
);

export const recordRazorpayFailure = createAsyncThunk(
  'bills/recordRazorpayFailure',
  async (
    failureData: {
      billId: string;
      razorpayOrderId: string;
      razorpayPaymentId?: string;
      reason?: string;
    },
    { rejectWithValue },
  ) => {
    try {
      const response = await apiClient.post('/payments/fail', failureData);
      return response.data;
    } catch (err: any) {
      return rejectWithValue(extractApiError(err, 'Payment failed.'));
    }
  },
);

const billsSlice = createSlice({
  name: 'bills',
  initialState,
  reducers: {
    setStatusFilter: (state, action: PayloadAction<BillStatus | ''>) => {
      state.statusFilter = action.payload;
      state.page = 1;
    },
    setSearch: (state, action: PayloadAction<string>) => {
      state.search = action.payload;
      state.page = 1;
    },
    setPage: (state, action: PayloadAction<number>) => {
      state.page = action.payload;
    },
    setPaymentError: (state, action: PayloadAction<string | null>) => {
      state.paymentError = action.payload;
    },
    clearSelectedBill: (state) => {
      state.selectedBill = null;
    },
    clearBillMessages: (state) => {
      state.error = null;
      state.successMessage = null;
      state.paymentError = null;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(fetchBills.pending, (state) => {
      state.loading = true;
      state.error = null;
    });
    builder.addCase(fetchBills.fulfilled, (state, action) => {
      state.loading = false;
      state.bills = action.payload.data;
      state.total = action.payload.total;
      state.page = action.payload.page;
      state.limit = action.payload.limit;
      state.totalPages = action.payload.totalPages;
    });
    builder.addCase(fetchBills.rejected, (state, action) => {
      state.loading = false;
      state.error = action.payload as string;
    });

    builder.addCase(fetchBillById.pending, (state) => {
      state.actionLoading = true;
      state.selectedBill = null;
    });
    builder.addCase(fetchBillById.fulfilled, (state, action) => {
      state.actionLoading = false;
      state.selectedBill = action.payload;
    });
    builder.addCase(fetchBillById.rejected, (state, action) => {
      state.actionLoading = false;
      state.error = action.payload as string;
    });

    builder.addCase(createBill.pending, (state) => {
      state.actionLoading = true;
      state.error = null;
    });
    builder.addCase(createBill.fulfilled, (state, action) => {
      state.actionLoading = false;
      state.successMessage = `Bill ${action.payload.billNumber} created.`;
    });
    builder.addCase(createBill.rejected, (state, action) => {
      state.actionLoading = false;
      state.error = action.payload as string;
    });

    builder.addCase(updateBill.pending, (state) => {
      state.actionLoading = true;
      state.error = null;
    });
    builder.addCase(updateBill.fulfilled, (state, action) => {
      state.actionLoading = false;
      state.successMessage = `Bill ${action.payload.billNumber} updated.`;
    });
    builder.addCase(updateBill.rejected, (state, action) => {
      state.actionLoading = false;
      state.error = action.payload as string;
    });

    builder.addCase(deleteBill.pending, (state) => {
      state.actionLoading = true;
      state.error = null;
    });
    builder.addCase(deleteBill.fulfilled, (state) => {
      state.actionLoading = false;
      state.successMessage = 'Bill deleted.';
    });
    builder.addCase(deleteBill.rejected, (state, action) => {
      state.actionLoading = false;
      state.error = action.payload as string;
    });

    builder.addCase(createRazorpayOrder.pending, (state) => {
      state.paymentLoading = true;
      state.paymentError = null;
    });
    builder.addCase(createRazorpayOrder.fulfilled, (state) => {
      state.paymentLoading = false;
    });
    builder.addCase(createRazorpayOrder.rejected, (state, action) => {
      state.paymentLoading = false;
      state.paymentError = action.payload as string;
    });

    builder.addCase(verifyRazorpayPayment.pending, (state) => {
      state.paymentLoading = true;
      state.paymentError = null;
    });
    builder.addCase(verifyRazorpayPayment.fulfilled, (state, action) => {
      state.paymentLoading = false;
      state.successMessage = 'Payment completed and verified.';
      const billId = action.payload.billId;
      const index = state.bills.findIndex((b) => b.id === billId);
      if (index !== -1) {
        state.bills[index].status = BillStatus.PAID;
      }
      if (state.selectedBill && state.selectedBill.id === billId) {
        state.selectedBill.status = BillStatus.PAID;
      }
    });
    builder.addCase(verifyRazorpayPayment.rejected, (state, action) => {
      state.paymentLoading = false;
      state.paymentError = action.payload as string;
    });

    builder.addCase(fetchPayments.pending, (state) => {
      state.paymentsLoading = true;
    });
    builder.addCase(fetchPayments.fulfilled, (state, action) => {
      state.paymentsLoading = false;
      state.payments = action.payload;
    });
    builder.addCase(fetchPayments.rejected, (state, action) => {
      state.paymentsLoading = false;
      state.paymentError = action.payload as string;
    });
  },
});

export const {
  setStatusFilter,
  setSearch,
  setPage,
  setPaymentError,
  clearSelectedBill,
  clearBillMessages,
} = billsSlice.actions;

export default billsSlice.reducer;
