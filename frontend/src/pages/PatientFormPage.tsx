import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../store/store';
import {
  fetchPatientById,
  createPatient,
  updatePatient,
  clearPatientMessages,
  clearSelectedPatient,
} from '../store/slices/patientsSlice';
import { Gender } from '../types';
import { AlertBanner } from '../components/common/AlertBanner';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { FieldErrors, validatePatientFields } from '../utils/validation';

export const PatientFormPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const isEditMode = Boolean(id);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const { selectedPatient, actionLoading, error } = useAppSelector(
    (state) => state.patients,
  );

  const [formData, setFormData] = useState({
    name: '',
    age: '',
    gender: Gender.MALE,
    phone: '',
    email: '',
    address: '',
  });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  useEffect(() => {
    dispatch(clearPatientMessages());
    if (isEditMode && id) {
      dispatch(fetchPatientById(id));
    }
    return () => {
      dispatch(clearSelectedPatient());
    };
  }, [dispatch, isEditMode, id]);

  useEffect(() => {
    if (isEditMode && selectedPatient && selectedPatient.id === id) {
      setFormData({
        name: selectedPatient.name,
        age: String(selectedPatient.age),
        gender: selectedPatient.gender as Gender,
        phone: selectedPatient.phone,
        email: selectedPatient.email,
        address: selectedPatient.address,
      });
    }
  }, [isEditMode, selectedPatient, id]);

  const clearFieldError = (field: string) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors = validatePatientFields(formData);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});

    const payload = {
      name: formData.name.trim(),
      age: Number(formData.age),
      gender: formData.gender,
      phone: formData.phone.trim(),
      email: formData.email.trim(),
      address: formData.address.trim(),
    };

    if (isEditMode && id) {
      const res = await dispatch(updatePatient({ id, data: payload }));
      if (updatePatient.fulfilled.match(res)) {
        navigate(`/patients/${id}`);
      }
    } else {
      const res = await dispatch(createPatient(payload));
      if (createPatient.fulfilled.match(res)) {
        navigate('/patients');
      }
    }
  };

  if (isEditMode && actionLoading && !selectedPatient) {
    return <LoadingSpinner message="Loading patient record..." />;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {isEditMode ? 'Edit Patient' : 'Add Patient'}
          </h1>
          <p className="page-subtitle">
            {isEditMode
              ? 'Update demographic and contact details for this patient'
              : 'Enter personal and contact information to register a new patient'}
          </p>
        </div>
        <Link
          to={isEditMode && id ? `/patients/${id}` : '/patients'}
          className="btn btn-outline"
        >
          <ArrowLeft size={15} />
          <span>Back</span>
        </Link>
      </div>

      <div className="split-composer">
        <div className="panel" style={{ marginBottom: 0 }}>
          <AlertBanner
            type="danger"
            message={error}
            onClose={() => dispatch(clearPatientMessages())}
          />

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="patient-name">
                Patient Name<span className="required-mark">*</span>
              </label>
              <input
                id="patient-name"
                type="text"
                className={`form-control ${fieldErrors.name ? 'is-invalid' : ''}`}
                placeholder="Enter full name"
                value={formData.name}
                onChange={(e) => {
                  setFormData({ ...formData, name: e.target.value });
                  clearFieldError('name');
                }}
                disabled={actionLoading}
              />
              {fieldErrors.name && (
                <div className="field-error">{fieldErrors.name}</div>
              )}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="patient-age">
                  Age<span className="required-mark">*</span>
                </label>
                <input
                  id="patient-age"
                  type="number"
                  min="1"
                  max="130"
                  className={`form-control ${fieldErrors.age ? 'is-invalid' : ''}`}
                  placeholder="Age in years"
                  value={formData.age}
                  onChange={(e) => {
                    setFormData({ ...formData, age: e.target.value });
                    clearFieldError('age');
                  }}
                  disabled={actionLoading}
                />
                {fieldErrors.age && (
                  <div className="field-error">{fieldErrors.age}</div>
                )}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="patient-gender">
                  Gender<span className="required-mark">*</span>
                </label>
                <select
                  id="patient-gender"
                  className="form-control"
                  value={formData.gender}
                  onChange={(e) =>
                    setFormData({ ...formData, gender: e.target.value as Gender })
                  }
                  disabled={actionLoading}
                >
                  <option value={Gender.MALE}>Male</option>
                  <option value={Gender.FEMALE}>Female</option>
                  <option value={Gender.OTHER}>Other</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="patient-phone">
                  Phone Number<span className="required-mark">*</span>
                </label>
                <input
                  id="patient-phone"
                  type="tel"
                  className={`form-control ${fieldErrors.phone ? 'is-invalid' : ''}`}
                  placeholder="Enter phone number"
                  value={formData.phone}
                  onChange={(e) => {
                    setFormData({ ...formData, phone: e.target.value });
                    clearFieldError('phone');
                  }}
                  disabled={actionLoading}
                />
                {fieldErrors.phone && (
                  <div className="field-error">{fieldErrors.phone}</div>
                )}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="patient-email">
                  Email<span className="required-mark">*</span>
                </label>
                <input
                  id="patient-email"
                  type="email"
                  className={`form-control ${fieldErrors.email ? 'is-invalid' : ''}`}
                  placeholder="Enter email address"
                  value={formData.email}
                  onChange={(e) => {
                    setFormData({ ...formData, email: e.target.value });
                    clearFieldError('email');
                  }}
                  disabled={actionLoading}
                />
                {fieldErrors.email && (
                  <div className="field-error">{fieldErrors.email}</div>
                )}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="patient-address">
                Address<span className="required-mark">*</span>
              </label>
              <textarea
                id="patient-address"
                className={`form-control ${fieldErrors.address ? 'is-invalid' : ''}`}
                rows={3}
                placeholder="Street address, city, state, postal code"
                value={formData.address}
                onChange={(e) => {
                  setFormData({ ...formData, address: e.target.value });
                  clearFieldError('address');
                }}
                disabled={actionLoading}
              />
              {fieldErrors.address && (
                <div className="field-error">{fieldErrors.address}</div>
              )}
            </div>

            <div className="form-actions">
              <Link
                to={isEditMode && id ? `/patients/${id}` : '/patients'}
                className="btn btn-outline"
              >
                Cancel
              </Link>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={actionLoading}
              >
                {actionLoading ? (
                  <span className="spinner spinner-sm" />
                ) : isEditMode ? (
                  'Save Changes'
                ) : (
                  'Save Patient'
                )}
              </button>
            </div>
          </form>
        </div>

        <aside className="panel" style={{ marginBottom: 0 }}>
          <h3 className="section-title" style={{ marginBottom: '10px' }}>
            Record Guidelines
          </h3>
          <div className="kv-list" style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
            <p>
              All fields marked with <span className="required-mark">*</span> are required
              for registration.
            </p>
            <p>
              Patient email addresses must be unique across the clinic directory so billing
              receipts and lookup stay accurate.
            </p>
            <p>
              Once saved, you can create bills for the patient directly from their details
              page.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
};
