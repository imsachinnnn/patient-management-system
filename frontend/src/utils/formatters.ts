export const formatCurrency = (amount: number | string | undefined | null): string => {
  const num = Number(amount ?? 0);
  if (isNaN(num)) return '₹0.00';
  return `₹${num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export const formatDate = (dateStr?: string | null): string => {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const formatDateTime = (dateStr?: string | null): string => {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatGenderLabel = (gender: string): string => {
  if (!gender) return '—';
  return gender.charAt(0).toUpperCase() + gender.slice(1).toLowerCase();
};

export const formatStatusLabel = (status: string): string => {
  switch (status) {
    case 'PENDING':
      return 'Payment Pending';
    case 'PAID':
      return 'Paid';
    case 'FAILED':
      return 'Failed';
    case 'CANCELLED':
      return 'Cancelled';
    case 'CREATED':
      return 'Initiated';
    default:
      return status;
  }
};

export const extractApiError = (
  err: any,
  fallback = 'Something went wrong. Please try again.',
): string => {
  if (!err?.response) {
    return 'Network error: Unable to reach the server. Please check your connection and try again.';
  }
  const { status, data } = err.response;
  if (Array.isArray(data?.message)) {
    return data.message.join(', ');
  }
  if (typeof data?.message === 'string' && data.message.trim()) {
    return data.message;
  }
  if (typeof data?.error === 'string' && data.error.trim()) {
    return data.error;
  }
  if (status >= 500) {
    return `Server error (${status}): Ensure the NestJS backend is running on port 3000 and connected to PostgreSQL.`;
  }
  return fallback;
};
