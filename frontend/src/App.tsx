import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { PatientsPage } from './pages/PatientsPage';
import { PatientFormPage } from './pages/PatientFormPage';
import { PatientDetailsPage } from './pages/PatientDetailsPage';
import { BillingPage } from './pages/BillingPage';
import { BillFormPage } from './pages/BillFormPage';
import { BillDetailsPage } from './pages/BillDetailsPage';
import { PaymentsPage } from './pages/PaymentsPage';

export const App: React.FC = () => {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<DashboardPage />} />

        <Route path="/patients" element={<PatientsPage />} />
        <Route path="/patients/new" element={<PatientFormPage />} />
        <Route path="/patients/:id" element={<PatientDetailsPage />} />
        <Route path="/patients/:id/edit" element={<PatientFormPage />} />

        <Route path="/billing" element={<BillingPage />} />
        <Route path="/billing/new" element={<BillFormPage />} />
        <Route path="/billing/:id" element={<BillDetailsPage />} />
        <Route path="/billing/:id/edit" element={<BillFormPage />} />

        <Route path="/payments" element={<PaymentsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default App;
