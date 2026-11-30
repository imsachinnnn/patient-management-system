import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { apiClient } from '../../api/client';
import { DashboardSummary } from '../../types';
import { extractApiError } from '../../utils/formatters';

interface DashboardState {
  summary: DashboardSummary | null;
  loading: boolean;
  error: string | null;
}

const initialState: DashboardState = {
  summary: null,
  loading: false,
  error: null,
};

export const fetchDashboardSummary = createAsyncThunk(
  'dashboard/fetchSummary',
  async (_, { rejectWithValue }) => {
    try {
      const response = await apiClient.get('/dashboard');
      return response.data as DashboardSummary;
    } catch (err: any) {
      return rejectWithValue(
        extractApiError(err, 'Unable to load dashboard summary.'),
      );
    }
  },
);

const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState,
  reducers: {
    clearDashboardError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(fetchDashboardSummary.pending, (state) => {
      state.loading = true;
      state.error = null;
    });
    builder.addCase(
      fetchDashboardSummary.fulfilled,
      (state, action: PayloadAction<DashboardSummary>) => {
        state.loading = false;
        state.summary = action.payload;
      },
    );
    builder.addCase(fetchDashboardSummary.rejected, (state, action) => {
      state.loading = false;
      state.error = (action.payload as string) || 'Unable to load dashboard.';
    });
  },
});

export const { clearDashboardError } = dashboardSlice.actions;
export default dashboardSlice.reducer;
