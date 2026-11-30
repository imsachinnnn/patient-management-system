import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../store/store';
import { fetchPayments, clearBillMessages } from '../store/slices/billsSlice';
import { PaymentStatus } from '../types';
import { AlertBanner } from '../components/common/AlertBanner';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import {
  formatCurrency,
  formatDateTime,
  formatStatusLabel,
} from '../utils/formatters';

const PAYMENT_FILTERS: { label: string; value: PaymentStatus | '' }[] = [
  { label: 'All', value: '' },
  { label: 'Paid', value: PaymentStatus.PAID },
  { label: 'Initiated', value: PaymentStatus.CREATED },
  { label: 'Failed', value: PaymentStatus.FAILED },
];

export const PaymentsPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const { payments, paymentsLoading, paymentError } = useAppSelector(
    (state) => state.bills,
  );

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<PaymentStatus | ''>('');

  useEffect(() => {
    dispatch(fetchPayments(100));
  }, [dispatch]);

  const filteredPayments = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return payments.filter((p) => {
      if (statusFilter && p.status !== statusFilter) return false;
      if (!q) return true;
      const billNum = p.bill?.billNumber?.toLowerCase() || '';
      const patientName = p.bill?.patient?.name?.toLowerCase() || '';
      const orderId = p.razorpayOrderId?.toLowerCase() || '';
      const paymentId = p.razorpayPaymentId?.toLowerCase() || '';
      return (
        billNum.includes(q) ||
        patientName.includes(q) ||
        orderId.includes(q) ||
        paymentId.includes(q)
      );
    });
  }, [payments, searchTerm, statusFilter]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Payment History</h1>
          <p className="page-subtitle">
            All Razorpay orders, verified payments, and failed attempts
          </p>
        </div>
        <Link to="/billing" className="btn btn-outline">
          Back to Billing
        </Link>
      </div>

      <AlertBanner
        type="danger"
        message={paymentError}
        onClose={() => dispatch(clearBillMessages())}
      />

      <div className="panel-tight">
        <div className="toolbar">
          <div className="search-input-wrap">
            <Search size={15} className="search-icon" />
            <input
              type="text"
              className="form-control search-input"
              placeholder="Search by patient, bill ID, order ID, or payment ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Search payment history"
            />
          </div>

          <div className="pill-group" role="group" aria-label="Filter by payment status">
            {PAYMENT_FILTERS.map((item) => (
              <button
                key={item.label}
                type="button"
                className={`pill-btn ${statusFilter === item.value ? 'active' : ''}`}
                onClick={() => setStatusFilter(item.value)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {paymentsLoading ? (
          <LoadingSpinner message="Loading payment history..." />
        ) : filteredPayments.length === 0 ? (
          <div className="empty-state">No payment records found.</div>
        ) : (
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th>Bill ID</th>
                  <th>Patient Name</th>
                  <th>Razorpay Order ID</th>
                  <th>Razorpay Payment ID</th>
                  <th>Amount</th>
                  <th>Method</th>
                  <th>Payment Status</th>
                  <th>Date & Time</th>
                </tr>
              </thead>
              <tbody>
                {filteredPayments.map((payment) => (
                  <tr key={payment.id}>
                    <td className="mono" style={{ fontWeight: 500 }}>
                      {payment.bill ? (
                        <Link
                          to={`/billing/${payment.bill.id}`}
                          style={{ color: 'var(--primary)' }}
                        >
                          {payment.bill.billNumber}
                        </Link>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td style={{ fontWeight: 500 }}>
                      {payment.bill?.patient?.name || '—'}
                    </td>
                    <td className="mono">{payment.razorpayOrderId || '—'}</td>
                    <td className="mono">{payment.razorpayPaymentId || '—'}</td>
                    <td className="num-col" style={{ fontWeight: 600 }}>
                      {formatCurrency(payment.amount)}
                    </td>
                    <td>{payment.paymentMethod || 'Razorpay'}</td>
                    <td>
                      <span className={`badge badge-${payment.status.toLowerCase()}`}>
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
      </div>
    </div>
  );
};
