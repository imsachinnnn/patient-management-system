import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../store/store';
import {
  fetchBillById,
  createBill,
  updateBill,
  clearBillMessages,
  clearSelectedBill,
} from '../store/slices/billsSlice';
import { fetchPatientOptions } from '../store/slices/patientsSlice';
import { BillStatus } from '../types';
import { AlertBanner } from '../components/common/AlertBanner';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { formatCurrency, formatStatusLabel } from '../utils/formatters';
import { FieldErrors, validateBillFields } from '../utils/validation';

export const BillFormPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const isEditMode = Boolean(id);

  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const { selectedBill, actionLoading, error } = useAppSelector((state) => state.bills);
  const { patientOptions } = useAppSelector((state) => state.patients);

  const preselectedPatientId = searchParams.get('patientId') || '';

  const [formData, setFormData] = useState({
    patientId: preselectedPatientId,
    amount: '',
    tax: '0',
    description: '',
    dueDate: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
    status: BillStatus.PENDING,
  });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  useEffect(() => {
    dispatch(clearBillMessages());
    dispatch(fetchPatientOptions());
    if (isEditMode && id) {
      dispatch(fetchBillById(id));
    }
    return () => {
      dispatch(clearSelectedBill());
    };
  }, [dispatch, isEditMode, id]);

  useEffect(() => {
    if (!isEditMode && !formData.patientId && patientOptions.length > 0) {
      setFormData((prev) => ({
        ...prev,
        patientId: preselectedPatientId || patientOptions[0].id,
      }));
    }
  }, [isEditMode, formData.patientId, patientOptions, preselectedPatientId]);

  useEffect(() => {
    if (isEditMode && selectedBill && selectedBill.id === id) {
      const baseAmount =
        selectedBill.amount !== undefined && Number(selectedBill.amount) > 0
          ? Number(selectedBill.amount)
          : Number(selectedBill.totalAmount) - Number(selectedBill.tax ?? 0);

      setFormData({
        patientId: selectedBill.patientId,
        amount: String(Number(baseAmount.toFixed(2))),
        tax: String(Number(selectedBill.tax ?? 0)),
        description: selectedBill.description || '',
        dueDate: selectedBill.dueDate ? selectedBill.dueDate.split('T')[0] : '',
        status: selectedBill.status,
      });
    }
  }, [isEditMode, selectedBill, id]);

  const parsedAmount = useMemo(() => {
    const val = Number(formData.amount);
    return isNaN(val) || val < 0 ? 0 : Number(val.toFixed(2));
  }, [formData.amount]);

  const parsedTax = useMemo(() => {
    const val = Number(formData.tax || 0);
    return isNaN(val) || val < 0 ? 0 : Number(val.toFixed(2));
  }, [formData.tax]);

  const computedTotal = Number((parsedAmount + parsedTax).toFixed(2));

  const selectedPatientObj = patientOptions.find((p) => p.id === formData.patientId);

  const clearFieldError = (field: string) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors = validateBillFields(formData);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});

    if (isEditMode && id) {
      const res = await dispatch(
        updateBill({
          id,
          data: {
            patientId: formData.patientId,
            amount: parsedAmount,
            tax: parsedTax,
            totalAmount: computedTotal,
            description: formData.description.trim(),
            dueDate: formData.dueDate || undefined,
            status: formData.status,
          },
        }),
      );
      if (updateBill.fulfilled.match(res)) {
        navigate(`/billing/${id}`);
      }
    } else {
      const res = await dispatch(
        createBill({
          patientId: formData.patientId,
          amount: parsedAmount,
          tax: parsedTax,
          totalAmount: computedTotal,
          description: formData.description.trim() || undefined,
          dueDate: formData.dueDate || undefined,
        }),
      );
      if (createBill.fulfilled.match(res)) {
        navigate(`/billing/${res.payload.id}`);
      }
    }
  };

  if (isEditMode && actionLoading && !selectedBill) {
    return <LoadingSpinner message="Loading bill..." />;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {isEditMode ? 'Edit Bill' : 'Create Bill'}
          </h1>
          <p className="page-subtitle">
            {isEditMode
              ? 'Update service details, charges, or status'
              : 'Select a patient and enter consultation or service charges'}
          </p>
        </div>
        <Link
          to={isEditMode && id ? `/billing/${id}` : '/billing'}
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
            onClose={() => dispatch(clearBillMessages())}
          />

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="bill-patient">
                Patient<span className="required-mark">*</span>
              </label>
              <select
                id="bill-patient"
                className={`form-control ${fieldErrors.patientId ? 'is-invalid' : ''}`}
                value={formData.patientId}
                onChange={(e) => {
                  setFormData({ ...formData, patientId: e.target.value });
                  clearFieldError('patientId');
                }}
                disabled={actionLoading}
              >
                <option value="">Select a patient</option>
                {patientOptions.map((patient) => (
                  <option key={patient.id} value={patient.id}>
                    {patient.name} ({patient.phone})
                  </option>
                ))}
              </select>
              {fieldErrors.patientId && (
                <div className="field-error">{fieldErrors.patientId}</div>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="bill-description">
                Service Description
              </label>
              <textarea
                id="bill-description"
                className="form-control"
                rows={3}
                placeholder="Consultation, lab tests, or procedures"
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                disabled={actionLoading}
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="bill-amount">
                  Amount (INR)<span className="required-mark">*</span>
                </label>
                <input
                  id="bill-amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  className={`form-control ${fieldErrors.amount ? 'is-invalid' : ''}`}
                  placeholder="0.00"
                  value={formData.amount}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (Number(val) < 0) return;
                    setFormData({ ...formData, amount: val });
                    clearFieldError('amount');
                  }}
                  disabled={actionLoading}
                />
                {fieldErrors.amount && (
                  <div className="field-error">{fieldErrors.amount}</div>
                )}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="bill-tax">
                  Tax (INR)
                </label>
                <input
                  id="bill-tax"
                  type="number"
                  step="0.01"
                  min="0"
                  className={`form-control ${fieldErrors.tax ? 'is-invalid' : ''}`}
                  placeholder="0.00"
                  value={formData.tax}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (Number(val) < 0) return;
                    setFormData({ ...formData, tax: val });
                    clearFieldError('tax');
                  }}
                  disabled={actionLoading}
                />
                {fieldErrors.tax && (
                  <div className="field-error">{fieldErrors.tax}</div>
                )}
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="bill-due-date">
                  Due Date
                </label>
                <input
                  id="bill-due-date"
                  type="date"
                  className="form-control"
                  value={formData.dueDate}
                  onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                  disabled={actionLoading}
                />
              </div>

              {isEditMode && (
                <div className="form-group">
                  <label className="form-label" htmlFor="bill-status">
                    Payment Status
                  </label>
                  <select
                    id="bill-status"
                    className="form-control"
                    value={formData.status}
                    onChange={(e) =>
                      setFormData({ ...formData, status: e.target.value as BillStatus })
                    }
                    disabled={actionLoading}
                  >
                    <option value={BillStatus.PENDING}>Payment Pending</option>
                    <option value={BillStatus.PAID}>Paid</option>
                    <option value={BillStatus.FAILED}>Failed</option>
                    <option value={BillStatus.CANCELLED}>Cancelled</option>
                  </select>
                </div>
              )}
            </div>

            <div className="form-actions">
              <Link
                to={isEditMode && id ? `/billing/${id}` : '/billing'}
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
                  'Create Bill'
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Live Invoice Summary Preview */}
        <aside className="invoice-sheet">
          <div className="invoice-banner">
            <span className="section-title">Bill Summary</span>
            <span
              className={`badge badge-${(isEditMode ? formData.status : BillStatus.PENDING).toLowerCase()}`}
            >
              {formatStatusLabel(isEditMode ? formData.status : BillStatus.PENDING)}
            </span>
          </div>

          <div className="invoice-body">
            <div className="kv-list" style={{ marginBottom: '18px' }}>
              <div className="kv-item">
                <span className="kv-label">Patient</span>
                <span className="kv-value">
                  {selectedPatientObj ? selectedPatientObj.name : 'Not selected'}
                </span>
              </div>
              <div className="kv-item">
                <span className="kv-label">Service</span>
                <span className="kv-value" style={{ color: 'var(--text-secondary)' }}>
                  {formData.description.trim() || 'Medical Consultation & Services'}
                </span>
              </div>
            </div>

            <div className="breakdown-box">
              <div className="breakdown-row">
                <span>Amount</span>
                <span>{formatCurrency(parsedAmount)}</span>
              </div>
              <div className="breakdown-row">
                <span>Tax</span>
                <span>{formatCurrency(parsedTax)}</span>
              </div>
              <div className="breakdown-row breakdown-total">
                <span>Total Amount</span>
                <span>{formatCurrency(computedTotal)}</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
