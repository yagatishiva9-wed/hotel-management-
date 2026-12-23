import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { invoicesApi, paymentsApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { InvoicePrintView } from '../components/InvoicePrintView';
import { RazorpayModal } from '../components/RazorpayModal';

export const InvoicePage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paymentSession, setPaymentSession] = useState(null);
  const [payModalOpen, setPayModalOpen] = useState(false);

  const loadInvoice = useCallback(async () => {
    try {
      const data = await invoicesApi.getById(id);
      setInvoice(data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [id, toast]);

  useEffect(() => {
    loadInvoice();
  }, [loadInvoice]);

  const handlePayNow = async (inv) => {
    try {
      const session = await paymentsApi.create({ invoiceId: inv._id });
      setPaymentSession(session);
      setPayModalOpen(true);
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <LoadingSpinner fullScreen label="Loading invoice..." />;

  return (
    <div className="mx-auto max-w-4xl px-4 py-7 sm:px-6 sm:py-10">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="no-print mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-navy/70 hover:text-navy"
      >
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      <InvoicePrintView invoice={invoice} onPayNow={handlePayNow} />

      <RazorpayModal
        isOpen={payModalOpen}
        onClose={() => setPayModalOpen(false)}
        paymentSession={paymentSession}
        description={`Invoice ${invoice?.invoiceNumber}`}
        onPaymentSuccess={loadInvoice}
      />
    </div>
  );
};
