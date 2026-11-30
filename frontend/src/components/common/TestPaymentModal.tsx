import React from 'react';
import { Bill, RazorpayOrderResponse } from '../../types';
import { Modal } from './Modal';
import { formatCurrency } from '../../utils/formatters';

interface TestPaymentModalProps {
  simulationOrder: {
    bill: Bill;
    order: RazorpayOrderResponse;
  } | null;
  loading: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export const TestPaymentModal: React.FC<TestPaymentModalProps> = ({
  simulationOrder,
  loading,
  onClose,
  onConfirm,
}) => {
  return (
    <Modal
      isOpen={Boolean(simulationOrder)}
      onClose={onClose}
      title="Test Payment Checkout"
      maxWidth="440px"
      footer={
        <>
          <button
            type="button"
            className="btn btn-outline"
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? <span className="spinner spinner-sm" /> : 'Complete Test Payment'}
          </button>
        </>
      }
    >
      {simulationOrder && (
        <div>
          <p style={{ marginBottom: '14px', color: 'var(--text-secondary)', fontSize: '13px' }}>
            Razorpay API keys are set to placeholder values, so checkout is running in
            local test simulation mode.
          </p>
          <div className="breakdown-box" style={{ marginBottom: 0 }}>
            <div className="breakdown-row">
              <span>Bill ID</span>
              <span className="mono">{simulationOrder.bill.billNumber}</span>
            </div>
            <div className="breakdown-row">
              <span>Test Order ID</span>
              <span className="mono">{simulationOrder.order.orderId}</span>
            </div>
            <div className="breakdown-row breakdown-total">
              <span>Amount to Pay</span>
              <span>{formatCurrency(simulationOrder.bill.totalAmount)}</span>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
};
