import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  UserPlus,
  Edit2,
  Trash2,
  Eye,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../store/store';
import {
  fetchPatients,
  deletePatient,
  setSearch,
  setGenderFilter,
  setPage,
  clearPatientMessages,
} from '../store/slices/patientsSlice';
import { Gender, Patient } from '../types';
import { Modal } from '../components/common/Modal';
import { AlertBanner } from '../components/common/AlertBanner';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { formatDate, formatGenderLabel } from '../utils/formatters';

const GENDER_FILTERS: { label: string; value: Gender | '' }[] = [
  { label: 'All', value: '' },
  { label: 'Male', value: Gender.MALE },
  { label: 'Female', value: Gender.FEMALE },
  { label: 'Other', value: Gender.OTHER },
];

export const PatientsPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const {
    patients,
    total,
    page,
    limit,
    totalPages,
    search,
    genderFilter,
    loading,
    actionLoading,
    error,
    successMessage,
  } = useAppSelector((state) => state.patients);

  const [patientToDelete, setPatientToDelete] = useState<Patient | null>(null);

  useEffect(() => {
    dispatch(
      fetchPatients({
        search: search || undefined,
        gender: genderFilter || undefined,
        page,
        limit,
      }),
    );
  }, [dispatch, search, genderFilter, page, limit]);

  const handleDeleteConfirm = async () => {
    if (!patientToDelete) return;
    const res = await dispatch(deletePatient(patientToDelete.id));
    if (deletePatient.fulfilled.match(res)) {
      setPatientToDelete(null);
      const nextPage = patients.length === 1 && page > 1 ? page - 1 : page;
      dispatch(
        fetchPatients({
          search: search || undefined,
          gender: genderFilter || undefined,
          page: nextPage,
          limit,
        }),
      );
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Patient List</h1>
          <p className="page-subtitle">
            Search, filter, and manage registered patient records
          </p>
        </div>
        <Link to="/patients/new" className="btn btn-primary">
          <UserPlus size={15} />
          <span>Add Patient</span>
        </Link>
      </div>

      {!patientToDelete && (
        <AlertBanner
          type="danger"
          message={error}
          onClose={() => dispatch(clearPatientMessages())}
        />
      )}
      <AlertBanner
        type="success"
        message={successMessage}
        onClose={() => dispatch(clearPatientMessages())}
      />

      <div className="panel-tight">
        <div className="toolbar">
          <div className="search-input-wrap">
            <Search size={15} className="search-icon" />
            <input
              type="text"
              className="form-control search-input"
              placeholder="Search patients by name..."
              value={search}
              onChange={(e) => dispatch(setSearch(e.target.value))}
              aria-label="Search patients by name"
            />
          </div>

          <div className="pill-group" role="group" aria-label="Filter by gender">
            {GENDER_FILTERS.map((item) => (
              <button
                key={item.label}
                type="button"
                className={`pill-btn ${genderFilter === item.value ? 'active' : ''}`}
                onClick={() => dispatch(setGenderFilter(item.value))}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <LoadingSpinner message="Loading patients..." />
        ) : patients.length === 0 ? (
          <div className="empty-state">
            No patients found. Click <strong>Add Patient</strong> to create a record.
          </div>
        ) : (
          <>
            <div className="table-responsive">
              <table className="table">
                <thead>
                  <tr>
                    <th>Patient ID</th>
                    <th>Name</th>
                    <th>Age</th>
                    <th>Gender</th>
                    <th>Phone Number</th>
                    <th>Email</th>
                    <th>Created Date</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {patients.map((patient) => (
                    <tr key={patient.id}>
                      <td
                        className="mono"
                        style={{ color: 'var(--text-secondary)' }}
                        title={patient.id}
                      >
                        {patient.id.slice(0, 8)}
                      </td>
                      <td style={{ fontWeight: 600 }}>
                        <Link
                          to={`/patients/${patient.id}`}
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {patient.name}
                        </Link>
                      </td>
                      <td className="num-col">{patient.age}</td>
                      <td>
                        <span className="badge badge-neutral">
                          {formatGenderLabel(patient.gender)}
                        </span>
                      </td>
                      <td>{patient.phone}</td>
                      <td style={{ color: 'var(--text-secondary)' }}>{patient.email}</td>
                      <td className="num-col" style={{ color: 'var(--text-secondary)' }}>
                        {formatDate(patient.createdAt)}
                      </td>
                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            onClick={() => navigate(`/patients/${patient.id}`)}
                            className="btn btn-outline btn-sm"
                            title="View patient details"
                          >
                            <Eye size={13} />
                            <span>View</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate(`/patients/${patient.id}/edit`)}
                            className="btn btn-outline btn-sm"
                            title="Edit patient"
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              dispatch(clearPatientMessages());
                              setPatientToDelete(patient);
                            }}
                            className="btn btn-text-danger btn-sm"
                            title="Delete patient"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pagination">
              <div className="pagination-info">
                Showing {(page - 1) * limit + 1} to {Math.min(page * limit, total)} of{' '}
                {total} patients
              </div>
              <div className="pagination-controls">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={page <= 1}
                  onClick={() => dispatch(setPage(page - 1))}
                >
                  <ChevronLeft size={14} /> Previous
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={page >= totalPages}
                  onClick={() => dispatch(setPage(page + 1))}
                >
                  Next <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <Modal
        isOpen={Boolean(patientToDelete)}
        onClose={() => setPatientToDelete(null)}
        title="Delete Patient"
        footer={
          <>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setPatientToDelete(null)}
              disabled={actionLoading}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => void handleDeleteConfirm()}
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
          Are you sure you want to delete <strong>{patientToDelete?.name}</strong>?
        </p>
        <p style={{ color: 'var(--danger-text)', marginTop: '8px', fontSize: '13px' }}>
          This action cannot be undone and permanently deletes all bills and payment
          records associated with this patient.
        </p>
      </Modal>
    </div>
  );
};
