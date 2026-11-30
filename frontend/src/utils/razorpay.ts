import { Bill, RazorpayOrderResponse, User } from '../types';

declare global {
  interface Window {
    Razorpay: any;
  }
}

export const loadRazorpayScript = (): Promise<boolean> => {
  if (typeof window.Razorpay !== 'undefined') {
    return Promise.resolve(true);
  }
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(typeof window.Razorpay !== 'undefined');
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

export interface CheckoutCallbacks {
  onSuccess: (payload: {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
    paymentMethod?: string;
  }) => Promise<void> | void;
  onFailure: (details: {
    razorpayPaymentId?: string;
    reason: string;
  }) => Promise<void> | void;
}

export const openRazorpayModal = async (
  bill: Bill,
  order: RazorpayOrderResponse,
  user: User | null,
  callbacks: CheckoutCallbacks,
): Promise<boolean> => {
  const isLoaded = await loadRazorpayScript();
  if (!isLoaded) {
    return false;
  }

  const options = {
    key: order.keyId,
    amount: order.amount,
    currency: order.currency,
    name: 'PatientCare Clinic',
    description: `Payment for ${bill.billNumber}`,
    order_id: order.orderId,
    prefill: {
      name: bill.patient?.name || user?.name || '',
      email: bill.patient?.email || user?.email || '',
      contact: bill.patient?.phone || '',
    },
    theme: {
      color: '#5A7D7C',
    },
    handler: (response: {
      razorpay_payment_id: string;
      razorpay_order_id: string;
      razorpay_signature: string;
    }) => {
      void callbacks.onSuccess({
        razorpayOrderId: response.razorpay_order_id,
        razorpayPaymentId: response.razorpay_payment_id,
        razorpaySignature: response.razorpay_signature,
        paymentMethod: 'Razorpay',
      });
    },
  };

  const instance = new window.Razorpay(options);
  instance.on('payment.failed', (response: any) => {
    void callbacks.onFailure({
      razorpayPaymentId: response?.error?.metadata?.payment_id,
      reason: response?.error?.description || 'Payment failed. Please try again.',
    });
  });
  instance.open();
  return true;
};

export const getBillBreakdown = (bill: Bill) => {
  const tax = Number(bill.tax ?? 0);
  const totalVal = Number(bill.totalAmount ?? 0);
  const base =
    bill.amount !== undefined && Number(bill.amount) > 0
      ? Number(bill.amount)
      : Number((totalVal - tax).toFixed(2));
  return { base, tax, totalVal };
};
