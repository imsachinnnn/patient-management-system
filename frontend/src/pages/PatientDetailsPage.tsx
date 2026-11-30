import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Edit2, Plus, Trash2 } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../store/store';
import {
  fetchPatientById,
  deletePatient,
  clearPatientMessages,
  clearSelectedPatient,
} from '../store/slices/patientsSlice';
import { Modal } from '../components/common/Modal';
import { AlertBanner } from '../components/common/AlertBanner';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import {
  formatCurrency,
  formatDate,
  formatGenderLabel,
  formatStatusLabel,
} from '../utils/formatters';

export const PatientDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const { selectedPatient, actionLoading, error, successMessage } = useAppSelector(
    (state) => state.patients,
  );
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (id) {
      dispatch(fetchPatientById(id));
    }
    return () => {
      dispatch(clearSelectedPatient());
    };
  }, [dispatch, id]);

  const handleDelete = async () => {
    if (!id) return;
    const res = await dispatch(deletePatient(id));
    if (deletePatient.fulfilled.match(res)) {
      navigate('/patients');
    }
  };

  if (actionLoading && !selectedPatient) {
    return <LoadingSpinner message="Loading patient details..." />;
  }

  if (!selectedPatient) {
    return (
      <div>
        <AlertBanner
          type="danger"
          message={error || 'Patient record not found.'}
          onClose={() => dispatch(clearPatientMessages())}
        />
        <Link to="/patients" className="btn btn-outline">
          <ArrowLeft size={14} /> Back to Patients
        </Link>
      </div>
    );
  }

  const initials = selectedPatient.name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div>
      <AlertBanner
        type="success"
        message={successMessage}
        onClose={() => dispatch(clearPatientMessages())}
      />
      {!confirmDelete && (
        <AlertBanner
          type="danger"
          message={error}
          onClose={() => dispatch(clearPatientMessages())}
        />
      )}

      <div className="patient-header-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div className="avatar-monogram">{initials}</div>
          <div>
            <h1 className="page-title">{selectedPatient.name}</h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '2px' }}>
              <span className="mono" style={{ color: 'var(--text-secondary)' }}>
                {selectedPatient.id}
              </span>
              <span className="badge badge-neutral">
                {formatGenderLabel(selectedPatient.gender)}
              </span>
            </div>
          </div>
        </div>

        <div className="header-actions">
          <Link to="/patients" className="btn btn-outline">
            <ArrowLeft size={14} />
            <span>Back</span>
          </Link>
          <Link to={`/patients/${selectedPatient.id}/edit`} className="btn btn-outline">
            <Edit2 size={14} />
            <span>Edit Patient</span>
          </Link>
          <Link
            to={`/billing/new?patientId=${selectedPatient.id}`}
            className="btn btn-primary"
          >
            <Plus size={14} />
            <span>Create Bill</span>
          </Link>
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="btn btn-text-danger"
          >
            <Trash2 size={14} />
            <span>Delete</span>
          </button>
        </div>
      </div>

      <div className="dossier-grid">
        <section className="panel" style={{ marginBottom: 0 }}>
          <h2 className="section-title" style={{ marginBottom: '16px' }}>
            Personal Information
          </h2>
          <div className="kv-list">
            <div className="kv-item">
              <span className="kv-label">Age</span>
              <span className="kv-value">{selectedPatient.age} years</span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Gender</span>
              <span className="kv-value">
                {formatGenderLabel(selectedPatient.gender)}
              </span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Phone Number</span>
              <span className="kv-value">{selectedPatient.phone}</span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Email</span>
              <span className="kv-value">{selectedPatient.email}</span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Address</span>
              <span className="kv-value">{selectedPatient.address}</span>
            </div>
            <div className="kv-item">
              <span className="kv-label">Created Date</span>
              <span className="kv-value">{formatDate(selectedPatient.createdAt)}</span>
            </div>
          </div>
        </section>

        <section className="panel-tight" style={{ marginBottom: 0 }}>
          <div className="panel-header">
            <h2 className="section-title">
              Billing Records ({selectedPatient.bills?.length ?? 0})
            </h2>
            <Link
              to={`/billing/new?patientId=${selectedPatient.id}`}
              className="section-link"
            >
              <Plus size={13} /> New Bill
            </Link>
          </div>

          {!selectedPatient.bills || selectedPatient.bills.length === 0 ? (
            <div className="empty-state">
              No bills created for this patient yet.
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table">
                <thead>
                  <tr>
                    <th>Bill ID</th>
                    <th>Description</th>
                    <th>Total Amount</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedPatient.bills.map((bill) => (
                    <tr key={bill.id}>
                      <td className="mono" style={{ fontWeight: 500 }}>
                        {bill.billNumber}
                      </td>
                      <td style={{ color: 'var(--text-secondary)' }}>
                        {bill.description || 'Consultation'}
                      </td>
                      <td className="num-col" style={{ fontWeight: 600 }}>
                        {formatCurrency(bill.totalAmount)}
                      </td>
                      <td>
                        <span className={`badge badge-${bill.status.toLowerCase()}`}>
                          {formatStatusLabel(bill.status)}
                        </span>
                      </td>
                      <td className="num-col" style={{ color: 'var(--text-secondary)' }}>
                        {formatDate(bill.createdAt)}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <Link
                          to={`/billing/${bill.id}`}
                          className="btn btn-outline btn-sm"
                        >
                          {bill.status === 'PENDING' ? 'Pay / View' : 'View'}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <Modal
        isOpen={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Delete Patient"
        footer={
          <>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setConfirmDelete(false)}
              disabled={actionLoading}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => void handleDelete()}
              disabled={actionLoading}
            >
              {actionLoading ? <span className="spinner spinner-sm" /> : 'Delete Patient'}
            </button>
          </>
        }
      >
        <AlertBanner
          type="danger"
          message={error}
          onClose={() => dispatch(clearPatientMessages())}
        />
        <p>
          Are you sure you want to delete <strong>{selectedPatient.name}</strong>?
        </p>
        <p style={{ color: 'var(--danger-text)', marginTop: '8px', fontSize: '13px' }}>
          This permanently removes the patient and all associated bills and payments.
        </p>
      </Modal>
    </div>
  );
};
