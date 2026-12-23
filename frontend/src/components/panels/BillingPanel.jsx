import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText } from 'lucide-react';
import { invoicesApi, paymentsApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import { StatusBadge } from '../StatusBadge';

export const BillingPanel = () => {
  const toast = useToast();
  const [invoices, setInvoices] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [invs, pays] = await Promise.all([invoicesApi.getAll(), paymentsApi.getAll()]);
      setInvoices(invs);
      setPayments(pays);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) return <p className="text-sm text-navy/60">Loading billing ledger...</p>;

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="card-surface p-4 sm:p-6">
        <h2 className="font-serif text-lg font-bold text-navy sm:text-xl">Invoices ({invoices.length})</h2>
        <div className="-mx-4 mt-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead>
              <tr className="border-b border-navy/10 text-xs uppercase text-navy/55 whitespace-nowrap">
                <th className="py-2.5 pr-4">Invoice #</th>
                <th className="py-2.5 px-4">Guest</th>
                <th className="py-2.5 px-4">Type</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4 text-right">Total</th>
                <th className="py-2.5 pl-4 text-right">Print</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {invoices.map((inv) => (
                <tr key={inv._id}>
                  <td className="py-3 pr-4 font-semibold text-navy">{inv.invoiceNumber}</td>
                  <td className="py-3 px-4">{inv.user?.name}</td>
                  <td className="py-3 px-4 capitalize text-navy/75">
                    {inv.invoiceType.replace('_', ' ')}
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge status={inv.paymentStatus} />
                  </td>
                  <td className="py-3 px-4 text-right font-semibold text-navy">
                    {formatCurrency(inv.totalAmount)}
                  </td>
                  <td className="py-3 pl-4 text-right">
                    <Link
                      to={`/invoices/${inv._id}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-gold-dark hover:underline"
                    >
                      <FileText className="h-3.5 w-3.5" /> View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card-surface p-4 sm:p-6">
        <h2 className="font-serif text-lg font-bold text-navy sm:text-xl">
          Razorpay Payment Records ({payments.length})
        </h2>
        <div className="-mx-4 mt-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <table className="w-full min-w-[660px] text-left text-sm">
            <thead>
              <tr className="border-b border-navy/10 text-xs uppercase text-navy/55 whitespace-nowrap">
                <th className="py-2.5 pr-4">Order ID</th>
                <th className="py-2.5 px-4">Payment ID</th>
                <th className="py-2.5 px-4">Guest</th>
                <th className="py-2.5 px-4">Date</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 pl-4 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {payments.map((p) => (
                <tr key={p._id}>
                  <td className="py-3 pr-4 font-mono text-xs text-navy">{p.razorpayOrderId}</td>
                  <td className="py-3 px-4 font-mono text-xs text-navy/70">
                    {p.razorpayPaymentId || '—'}
                  </td>
                  <td className="py-3 px-4">{p.user?.name}</td>
                  <td className="py-3 px-4 text-xs text-navy/65">{formatDateTime(p.createdAt)}</td>
                  <td className="py-3 px-4">
                    <StatusBadge status={p.status} />
                  </td>
                  <td className="py-3 pl-4 text-right font-semibold text-navy">
                    {formatCurrency(p.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
