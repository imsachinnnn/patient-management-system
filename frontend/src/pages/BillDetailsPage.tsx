import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, CreditCard, Edit2, Trash2 } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../store/store';
import {
  fetchBillById,
  deleteBill,
  createRazorpayOrder,
  verifyRazorpayPayment,
  recordRazorpayFailure,
  setPaymentError,
  clearBillMessages,
  clearSelectedBill,
} from '../store/slices/billsSlice';
import { BillStatus, RazorpayOrderResponse } from '../types';
import { Modal } from '../components/common/Modal';
import { AlertBanner } from '../components/common/AlertBanner';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { TestPaymentModal } from '../components/common/TestPaymentModal';
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatStatusLabel,
} from '../utils/formatters';
import { getBillBreakdown, openRazorpayModal } from '../utils/razorpay';

export const BillDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const {
    selectedBill,
    actionLoading,
    paymentLoading,
    error,
    paymentError,
    successMessage,
  } = useAppSelector((state) => state.bills);
  const { user } = useAppSelector((state) => state.auth);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [simulationOrder, setSimulationOrder] = useState<{
    bill: typeof selectedBill extends infer B ? NonNullable<B> : never;
    order: RazorpayOrderResponse;
  } | null>(null);

  useEffect(() => {
    if (id) {
      dispatch(fetchBillById(id));
    }
    return () => {
      dispatch(clearSelectedBill());
    };
  }, [dispatch, id]);

  const handleDelete = async () => {
    if (!id) return;
    const res = await dispatch(deleteBill(id));
    if (deleteBill.fulfilled.match(res)) {
      navigate('/billing');
    }
  };

  const handlePayBill = async () => {
    if (!selectedBill) return;
    dispatch(clearBillMessages());
    const actionResult = await dispatch(createRazorpayOrder(selectedBill.id));
    if (!createRazorpayOrder.fulfilled.match(actionResult)) {
      return;
    }

    const orderData = actionResult.payload;

    if (orderData.mode === 'simulation') {
      setSimulationOrder({ bill: selectedBill, order: orderData });
      return;
    }

    const opened = await openRazorpayModal(selectedBill, orderData, user, {
      onSuccess: async (payload) => {
        const verifyRes = await dispatch(
          verifyRazorpayPayment({ billId: selectedBill.id, ...payload }),
        );
        if (verifyRazorpayPayment.fulfilled.match(verifyRes)) {
          dispatch(fetchBillById(selectedBill.id));
        }
      },
      onFailure: async ({ razorpayPaymentId, reason }) => {
        await dispatch(
          recordRazorpayFailure({
            billId: selectedBill.id,
            razorpayOrderId: orderData.orderId,
            razorpayPaymentId,
            reason,
          }),
        );
        dispatch(setPaymentError(reason));
        dispatch(fetchBillById(selectedBill.id));
      },
    });

    if (!opened) {
      dispatch(
        setPaymentError(
          'Razorpay checkout script failed to load. Please check your internet connection.',
        ),
      );
    }
  };

  const handleConfirmSimulation = async () => {
    if (!simulationOrder) return;
    const { bill, order } = simulationOrder;
    const verifyRes = await dispatch(
      verifyRazorpayPayment({
        billId: bill.id,
        razorpayOrderId: order.orderId,
        razorpayPaymentId: `pay_sim_${Date.now()}`,
        razorpaySignature: `sim_sig_${order.orderId}`,
        paymentMethod: 'Test Simulation',
      }),
    );
    if (verifyRazorpayPayment.fulfilled.match(verifyRes)) {
      setSimulationOrder(null);
      dispatch(fetchBillById(bill.id));
    }
  };

  if (actionLoading && !selectedBill) {
    return <LoadingSpinner message="Loading bill details..." />;
  }

  if (!selectedBill) {
    return (
      <div>
        <AlertBanner
          type="danger"
          message={error || 'Bill not found.'}
          onClose={() => dispatch(clearBillMessages())}
        />
        <Link to="/billing" className="btn btn-outline">
          <ArrowLeft size={14} /> Back to Billing
        </Link>
      </div>
    );
  }

  const { base, tax, totalVal } = getBillBreakdown(selectedBill);
  const latestPaid = selectedBill.payments?.find((p) => p.status === 'PAID');

  return (
    <div>
      <div className="page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <h1 className="page-title mono" style={{ fontSize: '20px' }}>
              {selectedBill.billNumber}
            </h1>
            <span className={`badge badge-${selectedBill.status.toLowerCase()}`}>
              {formatStatusLabel(selectedBill.status)}
            </span>
          </div>
          <p className="page-subtitle">
            Created {formatDate(selectedBill.createdAt)} · Due{' '}
            {formatDate(selectedBill.dueDate)}
          </p>
        </div>

        <div className="header-actions">
          <Link to="/billing" className="btn btn-outline">
            <ArrowLeft size={14} />
            <span>Back</span>
          </Link>
          <Link to={`/billing/${selectedBill.id}/edit`} className="btn btn-outline">
            <Edit2 size={14} />
            <span>Edit</span>
          </Link>
          <button
            type="button"
            className="btn btn-text-danger"
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 size={14} />
            <span>Delete</span>
          </button>
        </div>
      </div>

      {!confirmDelete && (
        <AlertBanner
          type="danger"
          message={error || paymentError}
          onClose={() => dispatch(clearBillMessages())}
        />
      )}
      <AlertBanner
        type="success"
        message={successMessage}
        onClose={() => dispatch(clearBillMessages())}
      />

      <div className="dossier-grid">
        {/* Left: Invoice Summary & Charges */}
        <section className="invoice-sheet">
          <div className="invoice-banner">
            <span className="section-title">Bill Details</span>
            <span className="mono" style={{ color: 'var(--text-secondary)' }}>
              INR
            </span>
          </div>

          <div className="invoice-body">
            <div className="kv-list" style={{ marginBottom: '18px' }}>
              <div className="kv-item">
                <span className="kv-label">Patient</span>
                <span className="kv-value">
                  {selectedBill.patient ? (
                    <Link
                      to={`/patients/${selectedBill.patient.id}`}
                      style={{ color: 'var(--primary)', fontWeight: 600 }}
                    >
                      {selectedBill.patient.name}
                    </Link>
                  ) : (
                    '—'
                  )}
                </span>
              </div>

              <div className="kv-item">
                <span className="kv-label">Contact</span>
                <span className="kv-value" style={{ fontSize: '13.5px' }}>
                  {selectedBill.patient?.phone || '—'}
                  {selectedBill.patient?.email ? ` · ${selectedBill.patient.email}` : ''}
                </span>
              </div>

              <div className="kv-item">
                <span className="kv-label">Service Description</span>
                <span className="kv-value" style={{ color: 'var(--text-secondary)' }}>
                  {selectedBill.description || 'Medical consultation'}
                </span>
              </div>
            </div>

            <div className="breakdown-box" style={{ marginBottom: '16px' }}>
              <div className="breakdown-row">
                <span>Amount</span>
                <span>{formatCurrency(base)}</span>
              </div>
              <div className="breakdown-row">
                <span>Tax</span>
                <span>{formatCurrency(tax)}</span>
              </div>
              <div className="breakdown-row breakdown-total">
                <span>Total Amount</span>
                <span>{formatCurrency(totalVal)}</span>
              </div>
            </div>

            {selectedBill.status === BillStatus.PENDING && (
              <button
                type="button"
                className="btn btn-primary"
                style={{ width: '100%', padding: '10px 14px' }}
                onClick={() => void handlePayBill()}
                disabled={paymentLoading}
              >
                {paymentLoading ? (
                  <span className="spinner spinner-sm" />
                ) : (
                  <>
                    <CreditCard size={15} />
                    <span>Pay {formatCurrency(totalVal)}</span>
                  </>
                )}
              </button>
            )}

            {selectedBill.status === BillStatus.PAID && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '10px 12px',
                  backgroundColor: 'var(--success-bg)',
                  border: '1px solid var(--success-border)',
                  borderRadius: 'var(--radius-sm)',
                  color: 'var(--success-text)',
                  fontSize: '13px',
                  fontWeight: 500,
                }}
              >
                <CheckCircle2 size={16} />
                <span>
                  Paid in full
                  {latestPaid?.razorpayPaymentId
                    ? ` · ${latestPaid.razorpayPaymentId}`
                    : ''}
                </span>
              </div>
            )}
          </div>
        </section>

        {/* Right: Payment Status & Transactions */}
        <section className="panel-tight" style={{ marginBottom: 0 }}>
          <div className="panel-header">
            <h2 className="section-title">
              Payment History ({selectedBill.payments?.length ?? 0})
            </h2>
            {selectedBill.status === BillStatus.PENDING && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => void handlePayBill()}
                disabled={paymentLoading}
              >
                <CreditCard size={13} />
                <span>Pay Bill</span>
              </button>
            )}
          </div>

          {!selectedBill.payments || selectedBill.payments.length === 0 ? (
            <div className="empty-state">
              <p style={{ marginBottom: '6px', color: 'var(--text-primary)', fontWeight: 500 }}>
                No payment attempts yet
              </p>
              <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                {selectedBill.status === BillStatus.PENDING
                  ? 'Use the Pay button to initiate a Razorpay order for this bill.'
                  : 'No payment transactions are attached to this bill.'}
              </p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Payment ID</th>
                    <th>Amount</th>
                    <th>Method</th>
                    <th>Status</th>
                    <th>Date & Time</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedBill.payments.map((payment) => (
                    <tr key={payment.id}>
                      <td className="mono">{payment.razorpayOrderId || '—'}</td>
                      <td className="mono">{payment.razorpayPaymentId || '—'}</td>
                      <td className="num-col" style={{ fontWeight: 600 }}>
                        {formatCurrency(payment.amount)}
                      </td>
                      <td>{payment.paymentMethod || 'Razorpay'}</td>
                      <td>
                        <span
                          className={`badge badge-${payment.status.toLowerCase()}`}
                        >
                          {formatStatusLabel(payment.status)}
                        </span>
                      </td>
                      <td className="num-col" style={{ color: 'var(--text-secondary)' }}>
                        {formatDateTime(payment.createdAt)}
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
        title="Delete Bill"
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
              {actionLoading ? <span className="spinner spinner-sm" /> : 'Delete Bill'}
            </button>
          </>
        }
      >
        <AlertBanner
          type="danger"
          message={error}
          onClose={() => dispatch(clearBillMessages())}
        />
        <p>
          Are you sure you want to delete bill{' '}
          <strong>{selectedBill.billNumber}</strong>?
        </p>
        <p style={{ color: 'var(--danger-text)', marginTop: '8px', fontSize: '13px' }}>
          This permanently removes the bill and its payment logs.
        </p>
      </Modal>

      <TestPaymentModal
        simulationOrder={simulationOrder}
        loading={paymentLoading}
        onClose={() => setSimulationOrder(null)}
        onConfirm={() => void handleConfirmSimulation()}
      />
    </div>
  );
};
