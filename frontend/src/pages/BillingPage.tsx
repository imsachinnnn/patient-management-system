import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  CreditCard,
  Eye,
  Edit2,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../store/store';
import {
  fetchBills,
  deleteBill,
  createRazorpayOrder,
  verifyRazorpayPayment,
  recordRazorpayFailure,
  setStatusFilter,
  setSearch,
  setPage,
  setPaymentError,
  clearBillMessages,
} from '../store/slices/billsSlice';
import { Bill, BillStatus, RazorpayOrderResponse } from '../types';
import { Modal } from '../components/common/Modal';
import { AlertBanner } from '../components/common/AlertBanner';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { TestPaymentModal } from '../components/common/TestPaymentModal';
import {
  formatCurrency,
  formatDate,
  formatStatusLabel,
} from '../utils/formatters';
import { getBillBreakdown, openRazorpayModal } from '../utils/razorpay';

const STATUS_FILTERS: { label: string; value: BillStatus | '' }[] = [
  { label: 'All', value: '' },
  { label: 'Pending', value: BillStatus.PENDING },
  { label: 'Paid', value: BillStatus.PAID },
  { label: 'Failed', value: BillStatus.FAILED },
  { label: 'Cancelled', value: BillStatus.CANCELLED },
];

export const BillingPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const {
    bills,
    total,
    page,
    limit,
    totalPages,
    statusFilter,
    search,
    loading,
    actionLoading,
    paymentLoading,
    error,
    successMessage,
    paymentError,
  } = useAppSelector((state) => state.bills);

  const { user } = useAppSelector((state) => state.auth);

  const [billToDelete, setBillToDelete] = useState<Bill | null>(null);
  const [simulationOrder, setSimulationOrder] = useState<{
    bill: Bill;
    order: RazorpayOrderResponse;
  } | null>(null);

  useEffect(() => {
    dispatch(
      fetchBills({
        status: statusFilter || undefined,
        search: search || undefined,
        page,
        limit,
      }),
    );
  }, [dispatch, statusFilter, search, page, limit]);

  const refreshBills = (targetPage = page) => {
    dispatch(
      fetchBills({
        status: statusFilter || undefined,
        search: search || undefined,
        page: targetPage,
        limit,
      }),
    );
  };

  const handleDeleteConfirm = async () => {
    if (!billToDelete) return;
    const res = await dispatch(deleteBill(billToDelete.id));
    if (deleteBill.fulfilled.match(res)) {
      setBillToDelete(null);
      const nextPage = bills.length === 1 && page > 1 ? page - 1 : page;
      refreshBills(nextPage);
    }
  };

  const handlePayBill = async (bill: Bill) => {
    dispatch(clearBillMessages());
    const actionResult = await dispatch(createRazorpayOrder(bill.id));
    if (!createRazorpayOrder.fulfilled.match(actionResult)) {
      return;
    }

    const orderData = actionResult.payload;

    if (orderData.mode === 'simulation') {
      setSimulationOrder({ bill, order: orderData });
      return;
    }

    const opened = await openRazorpayModal(bill, orderData, user, {
      onSuccess: async (payload) => {
        const verifyRes = await dispatch(
          verifyRazorpayPayment({ billId: bill.id, ...payload }),
        );
        if (verifyRazorpayPayment.fulfilled.match(verifyRes)) {
          refreshBills(page);
        }
      },
      onFailure: async ({ razorpayPaymentId, reason }) => {
        await dispatch(
          recordRazorpayFailure({
            billId: bill.id,
            razorpayOrderId: orderData.orderId,
            razorpayPaymentId,
            reason,
          }),
        );
        dispatch(setPaymentError(reason));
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
      refreshBills(page);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Billing</h1>
          <p className="page-subtitle">
            Create itemized patient bills and process Razorpay payments
          </p>
        </div>
        <div className="header-actions">
          <Link to="/payments" className="btn btn-outline">
            Payment History
          </Link>
          <Link to="/billing/new" className="btn btn-primary">
            <Plus size={15} />
            <span>Create Bill</span>
          </Link>
        </div>
      </div>

      {!billToDelete && (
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

      <div className="panel-tight">
        <div className="toolbar">
          <div className="search-input-wrap">
            <Search size={15} className="search-icon" />
            <input
              type="text"
              className="form-control search-input"
              placeholder="Search by patient name, bill ID, or description..."
              value={search}
              onChange={(e) => dispatch(setSearch(e.target.value))}
              aria-label="Search bills"
            />
          </div>

          <div className="pill-group" role="group" aria-label="Filter by payment status">
            {STATUS_FILTERS.map((item) => (
              <button
                key={item.label}
                type="button"
                className={`pill-btn ${statusFilter === item.value ? 'active' : ''}`}
                onClick={() => dispatch(setStatusFilter(item.value))}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <LoadingSpinner message="Loading bills..." />
        ) : bills.length === 0 ? (
          <div className="empty-state">
            No bills found. Click <strong>Create Bill</strong> to generate a new bill.
          </div>
        ) : (
          <>
            <div className="table-responsive">
              <table className="table">
                <thead>
                  <tr>
                    <th>Bill ID</th>
                    <th>Patient Name</th>
                    <th>Description</th>
                    <th>Amount</th>
                    <th>Tax</th>
                    <th>Total Amount</th>
                    <th>Payment Status</th>
                    <th>Created Date</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {bills.map((bill) => {
                    const { base, tax, totalVal } = getBillBreakdown(bill);
                    return (
                      <tr key={bill.id}>
                        <td className="mono" style={{ fontWeight: 500 }} title={bill.id}>
                          <Link to={`/billing/${bill.id}`}>{bill.billNumber}</Link>
                        </td>
                        <td style={{ fontWeight: 600 }}>
                          {bill.patient ? (
                            <Link to={`/patients/${bill.patient.id}`}>
                              {bill.patient.name}
                            </Link>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td style={{ color: 'var(--text-secondary)', maxWidth: '200px' }}>
                          {bill.description || 'Medical consultation'}
                        </td>
                        <td className="num-col">{formatCurrency(base)}</td>
                        <td className="num-col" style={{ color: 'var(--text-secondary)' }}>
                          {formatCurrency(tax)}
                        </td>
                        <td className="num-col" style={{ fontWeight: 600 }}>
                          {formatCurrency(totalVal)}
                        </td>
                        <td>
                          <span className={`badge badge-${bill.status.toLowerCase()}`}>
                            {formatStatusLabel(bill.status)}
                          </span>
                        </td>
                        <td className="num-col" style={{ color: 'var(--text-secondary)' }}>
                          {formatDate(bill.createdAt)}
                        </td>
                        <td>
                          <div className="table-actions">
                            {bill.status === BillStatus.PENDING && (
                              <button
                                type="button"
                                onClick={() => void handlePayBill(bill)}
                                className="btn btn-primary btn-sm"
                                disabled={paymentLoading}
                              >
                                <CreditCard size={13} />
                                <span>Pay Bill</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => navigate(`/billing/${bill.id}`)}
                              className="btn btn-outline btn-sm"
                              title="View bill and payment details"
                            >
                              <Eye size={13} />
                              <span>View</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => navigate(`/billing/${bill.id}/edit`)}
                              className="btn btn-outline btn-sm"
                              title="Edit bill"
                            >
                              <Edit2 size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                dispatch(clearBillMessages());
                                setBillToDelete(bill);
                              }}
                              className="btn btn-text-danger btn-sm"
                              title="Delete bill"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="pagination">
              <div className="pagination-info">
                Showing {(page - 1) * limit + 1} to {Math.min(page * limit, total)} of{' '}
                {total} bills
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

      {/* Delete Bill Confirmation */}
      <Modal
        isOpen={Boolean(billToDelete)}
        onClose={() => setBillToDelete(null)}
        title="Delete Bill"
        footer={
          <>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setBillToDelete(null)}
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
          <strong>{billToDelete?.billNumber}</strong>?
        </p>
        <p style={{ color: 'var(--danger-text)', marginTop: '8px', fontSize: '13px' }}>
          This permanently removes the bill and its payment records.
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
