export const getTodayLocalISO = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const addDaysToISODate = (dateStr, days) => {
  const [y, m, d] = (dateStr || getTodayLocalISO()).split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  const ny = dt.getFullYear();
  const nm = String(dt.getMonth() + 1).padStart(2, '0');
  const nd = String(dt.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
};

export const formatCurrency = (amount) => {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(num);
};

export const splitGst = (taxRate = 5, taxAmount = 0) => {
  const rate = Number(taxRate ?? 5);
  const amount = Math.round((Number(taxAmount || 0) + Number.EPSILON) * 100) / 100;
  const cgstRate = Math.round((rate / 2 + Number.EPSILON) * 100) / 100;
  const sgstRate = Math.round((rate - cgstRate + Number.EPSILON) * 100) / 100;
  const cgstAmount = Math.round((amount / 2 + Number.EPSILON) * 100) / 100;
  const sgstAmount = Math.round((amount - cgstAmount + Number.EPSILON) * 100) / 100;
  return { taxRate: rate, cgstRate, sgstRate, taxAmount: amount, cgstAmount, sgstAmount };
};

export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const formatDateTime = (dateStr) => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const roleLabel = (role) => {
  const labels = {
    admin: 'Administrator',
    restaurant_manager: 'Restaurant Manager',
    receptionist: 'Receptionist',
    kitchen_staff: 'Kitchen Staff',
    customer: 'Guest',
  };
  return labels[role] || role;
};

export const roleDashboardPath = (role) => {
  switch (role) {
    case 'admin':
      return '/admin';
    case 'restaurant_manager':
      return '/staff/restaurant';
    case 'receptionist':
      return '/staff/reception';
    case 'kitchen_staff':
      return '/staff/kitchen';
    default:
      return '/my-bookings';
  }
};

export const exportToCsv = (filename, headers, rows) => {
  const escapeCell = (val) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvLines = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ];
  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
