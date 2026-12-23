import { useEffect, useState } from 'react';
import { CreditCard, ShieldCheck, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Modal } from './Modal';
import { paymentsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../utils/formatters';

export const RazorpayModal = ({
  isOpen,
  onClose,
  paymentSession,
  onPaymentSuccess,
  description = 'Grand Horizon Hospitality Payment',
}) => {
  const { user } = useAuth();
  const toast = useToast();
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (!isOpen || !paymentSession) return;
    if (!paymentSession.isSimulatedTestMode && window.Razorpay) {
      const options = {
        key: paymentSession.keyId,
        amount: paymentSession.razorpayOrder.amount,
        currency: paymentSession.razorpayOrder.currency,
        name: 'Grand Horizon Hotel & Dining',
        description,
        order_id: paymentSession.razorpayOrder.id,
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
          contact: user?.phone || '',
        },
        theme: { color: '#0F1E36' },
        handler: async (response) => {
          setProcessing(true);
          try {
            const verified = await paymentsApi.verify(response);
            toast.success('Payment verified successfully!');
            onPaymentSuccess?.(verified);
            onClose();
          } catch (err) {
            toast.error(err.message);
          } finally {
            setProcessing(false);
          }
        },
        modal: {
          ondismiss: async () => {
            try {
              await paymentsApi.markFailed(
                paymentSession.payment._id,
                'Checkout closed by customer'
              );
            } catch {
              // ignore
            }
            onClose();
          },
        },
      };
      const rzp = new window.Razorpay(options);
      rzp.open();
    }
  }, [isOpen, paymentSession, description, user, onPaymentSuccess, onClose, toast]);

  if (!isOpen || !paymentSession || !paymentSession.isSimulatedTestMode) {
    return null;
  }

  const handleSimulate = async (outcome) => {
    setProcessing(true);
    try {
      const sim = await paymentsApi.simulateCheckout({
        razorpay_order_id: paymentSession.razorpayOrder.id,
        outcome,
      });

      if (outcome === 'fail') {
        toast.error('Simulated payment declined.');
        onClose();
        return;
      }

      const verified = await paymentsApi.verify(sim);
      toast.success('Razorpay test payment verified via HMAC-SHA256!');
      onPaymentSuccess?.(verified);
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Razorpay Test Mode Checkout">
      <div className="space-y-5">
        <div className="rounded-xl bg-navy p-5 text-white">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-widest text-gold">Grand Horizon</span>
            <span className="rounded bg-gold/20 px-2 py-0.5 text-[11px] font-semibold text-gold">
              TEST MODE
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold">
            {formatCurrency(paymentSession.payment.amount)}
          </p>
          <p className="mt-1 break-all text-xs text-white/70">
            Order ID: {paymentSession.razorpayOrder.id}
          </p>
          {paymentSession.invoice && (
            <p className="mt-0.5 text-xs text-white/70">
              Invoice: {paymentSession.invoice.invoiceNumber}
            </p>
          )}
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900 flex gap-2.5">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700 mt-0.5" />
          <p>
            Razorpay Test Mode Gateway is active. Completing checkout generates a test transaction
            and verifies the HMAC-SHA256 signature on the server before marking your invoice Paid.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            disabled={processing}
            onClick={() => handleSimulate('success')}
            className="btn-primary justify-center"
          >
            <CheckCircle2 className="h-4 w-4 text-gold" />
            {processing ? 'Verifying...' : 'Complete Test Payment'}
          </button>
          <button
            type="button"
            disabled={processing}
            onClick={() => handleSimulate('fail')}
            className="btn-outline justify-center border-rose-200 text-rose-700 hover:bg-rose-50"
          >
            <AlertTriangle className="h-4 w-4" />
            Simulate Failure
          </button>
        </div>

        <div className="flex items-center justify-center gap-2 text-xs text-navy/50">
          <CreditCard className="h-3.5 w-3.5" />
          <span>Secured by Server-Side Signature Verification</span>
        </div>
      </div>
    </Modal>
  );
};
