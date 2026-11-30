import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronRight,
  CreditCard,
  Plus,
  UserPlus,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../store/store';
import {
  fetchDashboardSummary,
  clearDashboardError,
} from '../store/slices/dashboardSlice';
import {
  createRazorpayOrder,
  verifyRazorpayPayment,
  recordRazorpayFailure,
  setPaymentError,
  clearBillMessages,
} from '../store/slices/billsSlice';
import { Bill, BillStatus, RazorpayOrderResponse } from '../types';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { AlertBanner } from '../components/common/AlertBanner';
import { TestPaymentModal } from '../components/common/TestPaymentModal';
import {
  formatCurrency,
  formatDate,
  formatGenderLabel,
  formatStatusLabel,
} from '../utils/formatters';
import { openRazorpayModal } from '../utils/razorpay';

export const DashboardPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const { summary, loading, error } = useAppSelector((state) => state.dashboard);
  const { paymentLoading, paymentError, successMessage } = useAppSelector(
    (state) => state.bills,
  );
  const { user } = useAppSelector((state) => state.auth);

  const [queueFilter, setQueueFilter] = useState<'all' | 'pending'>('all');
  const [simulationOrder, setSimulationOrder] = useState<{
    bill: Bill;
    order: RazorpayOrderResponse;
  } | null>(null);

  useEffect(() => {
    dispatch(fetchDashboardSummary());
  }, [dispatch]);

  const stats = summary?.stats;
  const recentPatients = summary?.recentPatients ?? [];
  const recentBills = summary?.recentBills ?? [];

  const totalPaid = stats?.totalPaid ?? 0;
  const totalBilled = stats?.totalBilled ?? 0;
  const totalPending = stats?.totalPending ?? 0;
  const collectionPct =
    totalBilled > 0 ? Math.min(100, Math.round((totalPaid / totalBilled) * 100)) : 0;

  const displayedBills =
    queueFilter === 'pending'
      ? recentBills.filter((b) => b.status === BillStatus.PENDING)
      : recentBills;

  const handlePayFromDashboard = async (bill: Bill) => {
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
          dispatch(fetchDashboardSummary());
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
      dispatch(fetchDashboardSummary());
    }
  };

  const getInitials = (name: string) =>
    name
      .split(' ')
      .map((part) => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();

  return (
    <div>
      <AlertBanner
        type="danger"
        message={error || paymentError}
        onClose={() => {
          dispatch(clearDashboardError());
          dispatch(clearBillMessages());
        }}
      />
      <AlertBanner
        type="success"
        message={successMessage}
        onClose={() => dispatch(clearBillMessages())}
      />

      {loading && !summary ? (
        <LoadingSpinner message="Loading clinic overview..." />
      ) : (
        <>
          {/* Deep Forest-Teal Collection Ledger Band */}
          <section className="hero-ledger" aria-label="Clinic summary">
            <div>
              <div className="hero-eyebrow">Total Collected (Paid)</div>
              <div className="hero-amount-row">
                <span className="hero-amount">{formatCurrency(totalPaid)}</span>
                <span className="hero-subtext">
                  of {formatCurrency(totalBilled)} total billed
                </span>
              </div>

              <div className="progress-track" aria-hidden="true">
                <div
                  className="progress-fill"
                  style={{ width: `${collectionPct}%` }}
                />
              </div>
              <div className="progress-legend">
                <span>{collectionPct}% collected</span>
                <span>Pending: {formatCurrency(totalPending)}</span>
              </div>
            </div>

            <div className="hero-right">
              <div className="hero-stats">
                <div>
                  <div className="hero-stat-label">Total Patients</div>
                  <div className="hero-stat-val">{stats?.totalPatients ?? 0}</div>
                </div>
                <div>
                  <div className="hero-stat-label">Total Bills</div>
                  <div className="hero-stat-val">{stats?.totalBills ?? 0}</div>
                </div>
                <div>
                  <div className="hero-stat-label">Total Pending</div>
                  <div className="hero-stat-val">{formatCurrency(totalPending)}</div>
                </div>
              </div>

              <div className="hero-actions">
                <Link to="/billing/new" className="btn btn-hero-light">
                  <Plus size={15} />
                  <span>Create Bill</span>
                </Link>
                <Link to="/patients/new" className="btn btn-hero-ghost">
                  <UserPlus size={15} />
                  <span>Add Patient</span>
                </Link>
              </div>
            </div>
          </section>

          {/* Asymmetric Operational Split */}
          <div className="dashboard-split">
            {/* Left: Interactive Billing Queue */}
            <section className="panel-tight" style={{ marginBottom: 0 }}>
              <div className="panel-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <h2 className="section-title">Billing Queue</h2>
                  <div className="pill-group" role="group" aria-label="Filter recent bills">
                    <button
                      type="button"
                      className={`pill-btn ${queueFilter === 'all' ? 'active' : ''}`}
                      onClick={() => setQueueFilter('all')}
                    >
                      All Recent
                    </button>
                    <button
                      type="button"
                      className={`pill-btn ${queueFilter === 'pending' ? 'active' : ''}`}
                      onClick={() => setQueueFilter('pending')}
                    >
                      Pending
                    </button>
                  </div>
                </div>
                <Link to="/billing" className="section-link">
                  All Bills <ArrowRight size={13} />
                </Link>
              </div>

              {displayedBills.length === 0 ? (
                <div className="empty-state">
                  {queueFilter === 'pending'
                    ? 'No pending bills right now.'
                    : 'No bills created yet.'}
                </div>
              ) : (
                <div className="queue-list">
                  {displayedBills.map((bill) => {
                    const isPending = bill.status === BillStatus.PENDING;
                    return (
                      <div
                        key={bill.id}
                        className={`queue-row ${isPending ? 'pending' : ''}`}
                      >
                        <div className="queue-main">
                          <div className="queue-title-line">
                            <Link
                              to={`/billing/${bill.id}`}
                              className="mono"
                              style={{ fontWeight: 600, color: 'var(--primary-deep)' }}
                            >
                              {bill.billNumber}
                            </Link>
                            <span className={`badge badge-${bill.status.toLowerCase()}`}>
                              {formatStatusLabel(bill.status)}
                            </span>
                          </div>
                          <div className="queue-meta">
                            <strong>{bill.patient?.name || 'Patient'}</strong> ·{' '}
                            {bill.description || 'Medical consultation'} ·{' '}
                            {formatDate(bill.createdAt)}
                          </div>
                        </div>

                        <div className="queue-right">
                          <span className="queue-amount">
                            {formatCurrency(bill.totalAmount)}
                          </span>
                          {isPending ? (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => void handlePayFromDashboard(bill)}
                              disabled={paymentLoading}
                            >
                              <CreditCard size={13} />
                              <span>Pay Bill</span>
                            </button>
                          ) : (
                            <Link
                              to={`/billing/${bill.id}`}
                              className="btn btn-outline btn-sm"
                            >
                              View
                            </Link>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Right: Patient Intake Roster */}
            <section className="panel-tight" style={{ marginBottom: 0 }}>
              <div className="panel-header">
                <h2 className="section-title">Recently Added Patients</h2>
                <Link to="/patients" className="section-link">
                  Directory <ArrowRight size={13} />
                </Link>
              </div>

              {recentPatients.length === 0 ? (
                <div className="empty-state">No patients registered yet.</div>
              ) : (
                <div>
                  {recentPatients.map((patient) => (
                    <Link
                      key={patient.id}
                      to={`/patients/${patient.id}`}
                      className="roster-row"
                    >
                      <div className="roster-left">
                        <span className="roster-monogram">
                          {getInitials(patient.name)}
                        </span>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                            {patient.name}
                          </div>
                          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                            {patient.age} yrs · {formatGenderLabel(patient.gender)} ·{' '}
                            {patient.phone}
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span
                          className="num-col"
                          style={{ fontSize: '12px', color: 'var(--text-muted)' }}
                        >
                          {formatDate(patient.createdAt)}
                        </span>
                        <ChevronRight size={14} color="var(--text-muted)" />
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}

      <TestPaymentModal
        simulationOrder={simulationOrder}
        loading={paymentLoading}
        onClose={() => setSimulationOrder(null)}
        onConfirm={() => void handleConfirmSimulation()}
      />
    </div>
  );
};
