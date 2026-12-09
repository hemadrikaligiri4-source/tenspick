import React, { useState } from 'react';
import {
  CreditCard,
  QrCode,
  Building2,
  ShieldCheck,
  X,
  Copy,
  Check,
  ExternalLink,
} from 'lucide-react';
import { usePortal } from '../../context/PortalContext';

export const PaymentModal = () => {
  const {
    activeActionModal,
    setActiveActionModal,
    modalPayload,
    payInvoice,
  } = usePortal();

  const [paymentTab, setPaymentTab] = useState('upi'); // 'upi' | 'bank' | 'card'
  const [copiedField, setCopiedField] = useState(null);
  const [transactionRef, setTransactionRef] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  if (activeActionModal !== 'payment' || !modalPayload) return null;

  const copyToClipboard = (text, fieldName) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const upiDeepLink = `upi://pay?pa=tenspick@icici&pn=Tenspick%20Technologies&am=${modalPayload.totalAmount}&cu=INR&tn=${encodeURIComponent(
    modalPayload.invoiceNumber
  )}`;

  const methodLabel =
    paymentTab === 'upi'
      ? 'UPI Instant Transfer'
      : paymentTab === 'bank'
      ? 'NEFT / RTGS Bank Transfer'
      : 'Online Gateway';

  const handleSubmitProof = (e) => {
    e.preventDefault();
    if (!transactionRef.trim()) return;
    payInvoice(modalPayload.id, methodLabel, transactionRef.trim());
    setTransactionRef('');
    setActiveActionModal(null);
  };

  const handleSimulateInstant = () => {
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      payInvoice(modalPayload.id, `${methodLabel} (Instant Demo)`);
      setActiveActionModal(null);
    }, 900);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150">
      <div className="relative w-full max-w-lg rounded-3xl border border-purple-500/30 bg-[#0f121e] p-6 shadow-2xl max-h-[92vh] overflow-y-auto">
        <button
          onClick={() => setActiveActionModal(null)}
          className="absolute top-5 right-5 text-slate-400 hover:text-white p-1"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
            <CreditCard className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Settlement & Invoice Clearance</h3>
            <p className="text-xs text-emerald-400 font-medium">
              Invoice #{modalPayload.invoiceNumber}
            </p>
          </div>
        </div>

        {/* Invoice Summary Box */}
        <div className="rounded-2xl bg-slate-950/80 border border-white/10 p-4 mb-5 text-xs space-y-1.5">
          <div className="flex justify-between">
            <span className="text-slate-400">Milestone / Description:</span>
            <span className="font-semibold text-slate-200 truncate max-w-[220px]">
              {modalPayload.type}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Subtotal:</span>
            <span className="font-mono text-slate-300">₹{modalPayload.amount.toLocaleString()}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">GST (18% CGST + SGST):</span>
            <span className="font-mono text-slate-300">₹{modalPayload.gstAmount.toLocaleString()}</span>
          </div>
          <div className="flex justify-between pt-2 border-t border-white/10 text-sm">
            <span className="font-bold text-white">Total Payable Amount:</span>
            <span className="font-mono font-bold text-emerald-400 text-base">
              ₹{modalPayload.totalAmount.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Payment Methods Tabs */}
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-950 p-1 border border-white/10 mb-4 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setPaymentTab('upi')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg transition ${
              paymentTab === 'upi'
                ? 'bg-purple-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <QrCode className="h-3.5 w-3.5" />
            <span>UPI / QR</span>
          </button>
          <button
            type="button"
            onClick={() => setPaymentTab('bank')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg transition ${
              paymentTab === 'bank'
                ? 'bg-purple-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Building2 className="h-3.5 w-3.5" />
            <span>Bank Transfer</span>
          </button>
          <button
            type="button"
            onClick={() => setPaymentTab('card')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg transition ${
              paymentTab === 'card'
                ? 'bg-purple-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <CreditCard className="h-3.5 w-3.5" />
            <span>Gateway / Demo</span>
          </button>
        </div>

        {/* Tab 1: UPI QR Code + Deep Link */}
        {paymentTab === 'upi' && (
          <div className="flex flex-col items-center justify-center p-4 rounded-2xl bg-white/[0.02] border border-white/5 mb-4 text-center">
            <div className="p-3 bg-white rounded-2xl shadow-xl ring-4 ring-purple-500/20 mb-3">
              <svg className="w-32 h-32 text-slate-900" viewBox="0 0 100 100">
                <rect x="0" y="0" width="30" height="30" fill="currentColor" />
                <rect x="5" y="5" width="20" height="20" fill="white" />
                <rect x="9" y="9" width="12" height="12" fill="currentColor" />
                <rect x="70" y="0" width="30" height="30" fill="currentColor" />
                <rect x="75" y="5" width="20" height="20" fill="white" />
                <rect x="79" y="9" width="12" height="12" fill="currentColor" />
                <rect x="0" y="70" width="30" height="30" fill="currentColor" />
                <rect x="5" y="75" width="20" height="20" fill="white" />
                <rect x="9" y="79" width="12" height="12" fill="currentColor" />
                <rect x="40" y="10" width="10" height="20" fill="currentColor" />
                <rect x="10" y="40" width="20" height="10" fill="currentColor" />
                <rect x="40" y="40" width="20" height="20" fill="#6C4CC4" />
                <rect x="70" y="40" width="15" height="15" fill="currentColor" />
                <rect x="40" y="70" width="15" height="20" fill="currentColor" />
                <rect x="70" y="70" width="25" height="25" fill="currentColor" />
              </svg>
            </div>
            <p className="text-xs font-semibold text-slate-200">
              Pay ₹{modalPayload.totalAmount.toLocaleString()} via Google Pay, PhonePe, or Paytm
            </p>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
              <div className="flex items-center gap-2 bg-slate-950 px-3 py-1.5 rounded-xl border border-white/10 text-xs">
                <span className="text-purple-300 font-mono">tenspick@icici</span>
                <button
                  type="button"
                  onClick={() => copyToClipboard('tenspick@icici', 'vpa')}
                  className="text-slate-400 hover:text-white"
                >
                  {copiedField === 'vpa' ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                </button>
              </div>
              <a
                href={upiDeepLink}
                className="flex items-center gap-1 rounded-xl bg-purple-600/20 border border-purple-500/30 px-3 py-1.5 text-xs font-semibold text-purple-200 hover:bg-purple-600/30"
              >
                <span>Open UPI App</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        )}

        {/* Tab 2: Bank Transfer Details */}
        {paymentTab === 'bank' && (
          <div className="rounded-2xl bg-white/[0.02] border border-white/5 p-4 mb-4 text-xs space-y-2.5">
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Account Name:</span>
              <span className="font-semibold text-white">Tenspick Technologies LLP</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Bank Name:</span>
              <span className="font-medium text-slate-200">HDFC Bank Limited</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Account Number:</span>
              <div className="flex items-center gap-1.5 font-mono text-purple-300 font-bold">
                <span>50200088921443</span>
                <button
                  type="button"
                  onClick={() => copyToClipboard('50200088921443', 'acc')}
                  className="text-slate-400 hover:text-white"
                >
                  {copiedField === 'acc' ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                </button>
              </div>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400">IFSC Code:</span>
              <div className="flex items-center gap-1.5 font-mono text-purple-300 font-bold">
                <span>HDFC0001234</span>
                <button
                  type="button"
                  onClick={() => copyToClipboard('HDFC0001234', 'ifsc')}
                  className="text-slate-400 hover:text-white"
                >
                  {copiedField === 'ifsc' ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Card / Gateway */}
        {paymentTab === 'card' && (
          <div className="rounded-2xl bg-white/[0.02] border border-white/5 p-4 mb-4 text-xs space-y-2">
            <p className="text-slate-300 leading-relaxed">
              For automated credit card / netbanking checkout, connect your Razorpay or Stripe payment link. For testing now, click the instant test button below.
            </p>
          </div>
        )}

        {/* Submit Real UTR / Transaction Ref (Syncs to Google Sheets for Admin Verification) */}
        <form onSubmit={handleSubmitProof} className="space-y-2.5 mb-3 pt-3 border-t border-white/10 text-xs">
          <label className="block font-semibold text-slate-200">
            Paid via UPI / NEFT? Enter UTR / Transaction Reference ID:
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={transactionRef}
              onChange={(e) => setTransactionRef(e.target.value)}
              placeholder="e.g. UTR 632189402198"
              className="flex-1 rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white font-mono placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!transactionRef.trim()}
              className="rounded-xl bg-emerald-600 px-4 py-2 font-bold text-white hover:bg-emerald-500 disabled:opacity-40 transition"
            >
              Submit Proof
            </button>
          </div>
        </form>

        {/* Instant Demo Clearance Button */}
        <button
          disabled={isProcessing}
          onClick={handleSimulateInstant}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 py-2.5 text-xs font-semibold text-slate-300 hover:text-white disabled:opacity-50 transition"
        >
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          <span>
            {isProcessing
              ? 'Processing...'
              : `Mark Paid Immediately (Demo Test: ₹${modalPayload.totalAmount.toLocaleString()})`}
          </span>
        </button>
      </div>
    </div>
  );
};
