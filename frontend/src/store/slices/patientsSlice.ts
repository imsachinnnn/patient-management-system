import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { apiClient } from '../../api/client';
import { Patient, Gender } from '../../types';
import { extractApiError } from '../../utils/formatters';

interface PatientsState {
  patients: Patient[];
  patientOptions: Patient[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  search: string;
  genderFilter: Gender | '';
  selectedPatient: Patient | null;
  loading: boolean;
  actionLoading: boolean;
  error: string | null;
  successMessage: string | null;
}

const initialState: PatientsState = {
  patients: [],
  patientOptions: [],
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 1,
  search: '',
  genderFilter: '',
  selectedPatient: null,
  loading: false,
  actionLoading: false,
  error: null,
  successMessage: null,
};

export const fetchPatients = createAsyncThunk(
  'patients/fetchPatients',
  async (
    params: { search?: string; gender?: string; page?: number; limit?: number } = {},
    { rejectWithValue },
  ) => {
    try {
      const response = await apiClient.get('/patients', { params });
      return response.data;
    } catch (err: any) {
      return rejectWithValue(
        extractApiError(err, 'Unable to load patients. Please try again.'),
      );
    }
  },
);

export const fetchPatientOptions = createAsyncThunk(
  'patients/fetchPatientOptions',
  async (_, { rejectWithValue }) => {
    try {
      const response = await apiClient.get('/patients', { params: { page: 1, limit: 100 } });
      return response.data.data as Patient[];
    } catch (err: any) {
      return rejectWithValue(extractApiError(err, 'Unable to load patient list.'));
    }
  },
);

export const fetchPatientById = createAsyncThunk(
  'patients/fetchPatientById',
  async (id: string, { rejectWithValue }) => {
    try {
      const response = await apiClient.get(`/patients/${id}`);
      return response.data as Patient;
    } catch (err: any) {
      return rejectWithValue(extractApiError(err, 'Unable to load patient details.'));
    }
  },
);

export const createPatient = createAsyncThunk(
  'patients/createPatient',
  async (
    patientData: Omit<Patient, 'id' | 'createdAt' | 'updatedAt' | 'bills'>,
    { rejectWithValue },
  ) => {
    try {
      const response = await apiClient.post('/patients', patientData);
      return response.data as Patient;
    } catch (err: any) {
      return rejectWithValue(extractApiError(err, 'Unable to add patient.'));
    }
  },
);

export const updatePatient = createAsyncThunk(
  'patients/updatePatient',
  async (
    { id, data }: { id: string; data: Partial<Patient> },
    { rejectWithValue },
  ) => {
    try {
      const response = await apiClient.patch(`/patients/${id}`, data);
      return response.data as Patient;
    } catch (err: any) {
      return rejectWithValue(extractApiError(err, 'Unable to save patient changes.'));
    }
  },
);

export const deletePatient = createAsyncThunk(
  'patients/deletePatient',
  async (id: string, { rejectWithValue }) => {
    try {
      await apiClient.delete(`/patients/${id}`);
      return id;
    } catch (err: any) {
      return rejectWithValue(extractApiError(err, 'Unable to delete patient.'));
    }
  },
);

const patientsSlice = createSlice({
  name: 'patients',
  initialState,
  reducers: {
    setSearch: (state, action: PayloadAction<string>) => {
      state.search = action.payload;
      state.page = 1;
    },
    setGenderFilter: (state, action: PayloadAction<Gender | ''>) => {
      state.genderFilter = action.payload;
      state.page = 1;
    },
    setPage: (state, action: PayloadAction<number>) => {
      state.page = action.payload;
    },
    clearSelectedPatient: (state) => {
      state.selectedPatient = null;
    },
    clearPatientMessages: (state) => {
      state.error = null;
      state.successMessage = null;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(fetchPatients.pending, (state) => {
      state.loading = true;
      state.error = null;
    });
    builder.addCase(fetchPatients.fulfilled, (state, action) => {
      state.loading = false;
      state.patients = action.payload.data;
      state.total = action.payload.total;
      state.page = action.payload.page;
      state.limit = action.payload.limit;
      state.totalPages = action.payload.totalPages;
    });
    builder.addCase(fetchPatients.rejected, (state, action) => {
      state.loading = false;
      state.error = (action.payload as string) || 'Unable to load patients.';
    });

    builder.addCase(fetchPatientOptions.fulfilled, (state, action) => {
      state.patientOptions = action.payload;
    });

    builder.addCase(fetchPatientById.pending, (state) => {
      state.actionLoading = true;
      state.selectedPatient = null;
    });
    builder.addCase(fetchPatientById.fulfilled, (state, action) => {
      state.actionLoading = false;
      state.selectedPatient = action.payload;
    });
    builder.addCase(fetchPatientById.rejected, (state, action) => {
      state.actionLoading = false;
      state.error = action.payload as string;
    });

    builder.addCase(createPatient.pending, (state) => {
      state.actionLoading = true;
      state.error = null;
    });
    builder.addCase(createPatient.fulfilled, (state, action) => {
      state.actionLoading = false;
      state.successMessage = `${action.payload.name} has been added.`;
    });
    builder.addCase(createPatient.rejected, (state, action) => {
      state.actionLoading = false;
      state.error = action.payload as string;
    });

    builder.addCase(updatePatient.pending, (state) => {
      state.actionLoading = true;
      state.error = null;
    });
    builder.addCase(updatePatient.fulfilled, (state, action) => {
      state.actionLoading = false;
      state.successMessage = `Updated details for ${action.payload.name}.`;
    });
    builder.addCase(updatePatient.rejected, (state, action) => {
      state.actionLoading = false;
      state.error = action.payload as string;
    });

    builder.addCase(deletePatient.pending, (state) => {
      state.actionLoading = true;
      state.error = null;
    });
    builder.addCase(deletePatient.fulfilled, (state) => {
      state.actionLoading = false;
      state.successMessage = 'Patient record deleted.';
    });
    builder.addCase(deletePatient.rejected, (state, action) => {
      state.actionLoading = false;
      state.error = action.payload as string;
    });
  },
});

export const {
  setSearch,
  setGenderFilter,
  setPage,
  clearSelectedPatient,
  clearPatientMessages,
} = patientsSlice.actions;

export default patientsSlice.reducer;
