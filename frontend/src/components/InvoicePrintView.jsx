import { Printer } from 'lucide-react';
import { formatCurrency, formatDate, formatDateTime, splitGst } from '../utils/formatters';
import { StatusBadge } from './StatusBadge';

export const InvoicePrintView = ({ invoice, onPayNow }) => {
  if (!invoice) return null;
  const gst = splitGst(invoice.taxRate, invoice.taxAmount);
  const cgstRate = invoice.cgstRate ?? gst.cgstRate;
  const sgstRate = invoice.sgstRate ?? gst.sgstRate;
  const cgstAmount = invoice.cgstAmount > 0 || invoice.taxAmount === 0 ? (invoice.cgstAmount ?? gst.cgstAmount) : gst.cgstAmount;
  const sgstAmount = invoice.sgstAmount > 0 || invoice.taxAmount === 0 ? (invoice.sgstAmount ?? gst.sgstAmount) : gst.sgstAmount;

  return (
    <div className="print-only-area rounded-2xl border border-navy/15 bg-white p-4 shadow-card sm:p-10">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-navy/10 pb-6 sm:flex-row sm:items-start">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">
            Grand Horizon Hotel & Dining
          </p>
          <h2 className="mt-1 font-serif text-3xl font-bold text-navy">Tax Invoice</h2>
          <p className="mt-1 text-xs text-navy/60">
            18 Marine Promenade, Colaba, Mumbai 400001 • GSTIN: 27AABCG1234F1Z5
          </p>
        </div>

        <div className="text-left sm:text-right">
          <p className="text-sm font-bold text-navy">{invoice.invoiceNumber}</p>
          <p className="text-xs text-navy/60">Issued: {formatDateTime(invoice.issuedAt)}</p>
          <div className="mt-2">
            <StatusBadge status={invoice.paymentStatus} />
          </div>
        </div>
      </div>

      {/* Guest & Stay Info */}
      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-navy/50">Billed To</p>
          <p className="mt-1 font-semibold text-navy">{invoice.user?.name}</p>
          <p className="text-sm text-navy/70">{invoice.user?.email}</p>
          {invoice.user?.phone && <p className="text-sm text-navy/70">{invoice.user.phone}</p>}
          {invoice.user?.address && (
            <p className="text-sm text-navy/70">{invoice.user.address}</p>
          )}
        </div>

        {invoice.roomBooking && (
          <div className="sm:text-right">
            <p className="text-xs font-semibold uppercase tracking-wider text-navy/50">
              Stay Summary
            </p>
            <p className="mt-1 text-sm font-semibold text-navy">
              Booking #{invoice.roomBooking.bookingNumber}
            </p>
            {invoice.roomBooking.room && (
              <p className="text-sm text-navy/70">
                Room {invoice.roomBooking.room.roomNumber} — {invoice.roomBooking.room.title}
              </p>
            )}
            <p className="text-xs text-navy/60">
              {formatDate(invoice.roomBooking.checkIn)} → {formatDate(invoice.roomBooking.checkOut)}
            </p>
          </div>
        )}
      </div>

      {/* Line Items */}
      <div className="mt-6 -mx-4 overflow-x-auto px-4 sm:mx-0 sm:mt-8 sm:px-0">
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead>
            <tr className="border-b border-navy/15 text-xs uppercase tracking-wider text-navy/60">
              <th className="py-3 pr-4">Description</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4 text-right">Qty</th>
              <th className="py-3 px-4 text-right">Unit Price</th>
              <th className="py-3 pl-4 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy/10">
            {invoice.lineItems?.map((item, idx) => (
              <tr key={idx}>
                <td className="py-3.5 pr-4 font-medium text-navy">{item.description}</td>
                <td className="py-3.5 px-4 text-navy/70">{item.category}</td>
                <td className="py-3.5 px-4 text-right text-navy">{item.quantity}</td>
                <td className="py-3.5 px-4 text-right text-navy">
                  {formatCurrency(item.unitPrice)}
                </td>
                <td className="py-3.5 pl-4 text-right font-semibold text-navy">
                  {formatCurrency(item.total)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Totals */}
      <div className="mt-6 flex flex-col items-end border-t border-navy/10 pt-6">
        <div className="w-full space-y-2 text-sm sm:max-w-xs">
          <div className="flex justify-between text-navy/75">
            <span>Subtotal</span>
            <span>{formatCurrency(invoice.subtotal)}</span>
          </div>
          {invoice.discountAmount > 0 && (
            <div className="flex justify-between text-emerald-700">
              <span>Discount {invoice.couponCode ? `(${invoice.couponCode})` : ''}</span>
              <span>-{formatCurrency(invoice.discountAmount)}</span>
            </div>
          )}
          <div className="flex justify-between text-navy/75">
            <span>CGST ({cgstRate}%)</span>
            <span>{formatCurrency(cgstAmount)}</span>
          </div>
          <div className="flex justify-between text-navy/75">
            <span>SGST ({sgstRate}%)</span>
            <span>{formatCurrency(sgstAmount)}</span>
          </div>
          <div className="flex justify-between font-medium text-navy/85">
            <span>Total GST ({gst.taxRate}%)</span>
            <span>{formatCurrency(gst.taxAmount)}</span>
          </div>
          <div className="flex justify-between border-t border-navy/15 pt-2 text-lg font-bold text-navy">
            <span>Grand Total</span>
            <span>{formatCurrency(invoice.totalAmount)}</span>
          </div>
        </div>
      </div>

      {invoice.payment?.razorpayPaymentId && (
        <div className="mt-6 rounded-xl bg-sand/60 p-4 text-xs text-navy/75">
          <strong>Payment Reference:</strong> {invoice.payment.razorpayPaymentId} (Order:{' '}
          {invoice.payment.razorpayOrderId}) • Paid on {formatDateTime(invoice.payment.paidAt)}
        </div>
      )}

      {/* Actions */}
      <div className="no-print mt-8 flex flex-col-reverse gap-2.5 border-t border-navy/10 pt-5 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
        {invoice.paymentStatus !== 'Paid' && onPayNow && (
          <button type="button" onClick={() => onPayNow(invoice)} className="btn-gold w-full sm:w-auto">
            Pay {formatCurrency(invoice.totalAmount)}
          </button>
        )}
        <button type="button" onClick={() => window.print()} className="btn-primary w-full sm:w-auto">
          <Printer className="h-4 w-4" /> Print / Save PDF
        </button>
      </div>
    </div>
  );
};
