import { useState, useRef, useEffect } from 'react';
import { X, FileText, ArrowDown, CheckCircle2 } from 'lucide-react';
import Button from '../../../components/common/Button';

export const TermsOfServiceModal = ({ isOpen, onClose, onAccept, alreadyRead = false }) => {
  const [hasScrolledToBottom, setHasScrolledToBottom] = useState(alreadyRead);
  const scrollContainerRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setHasScrolledToBottom(alreadyRead);
      // Reset scroll position to top when modal opens
      requestAnimationFrame(() => {
        if (scrollContainerRef.current) {
          scrollContainerRef.current.scrollTop = 0;
          const { scrollHeight, clientHeight } = scrollContainerRef.current;
          if (scrollHeight <= clientHeight + 16) {
            setHasScrolledToBottom(true);
          }
        }
      });
    }
  }, [isOpen, alreadyRead]);

  if (!isOpen) return null;

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el || hasScrolledToBottom) return;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 20) {
      setHasScrolledToBottom(true);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-[#131d33] text-white">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#dfa84a]/20 border border-[#dfa84a]/40 flex items-center justify-center flex-shrink-0">
              <FileText className="w-4 h-4 text-[#dfa84a]" />
            </div>
            <div className="text-left">
              <h3 className="font-serif font-bold text-lg leading-tight">
                Terms of Service & Privacy Policy
              </h3>
              <p className="text-[11px] text-slate-300 mt-0.5">
                Pen Pal Plus (Pvt) Ltd — Effective 2026
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close terms modal"
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="px-6 py-5 overflow-y-auto space-y-5 text-left text-xs text-slate-600 leading-relaxed max-h-[55vh]"
        >
          <p className="text-slate-700 font-medium">
            Welcome to the Pen Pal Plus Smart Bookshop & Printing Press Management System.
            Please read these Terms of Service and Privacy Policy carefully before creating
            an account. By registering, you agree to comply with the terms outlined below.
          </p>

          <section className="space-y-1.5">
            <h4 className="text-sm font-semibold text-slate-900">
              1. Account Registration & Role-Based Access
            </h4>
            <p>
              Users must register under the account role that accurately represents their
              relationship with Pen Pal Plus (Pvt) Ltd — Customer, Supplier, Staff, or Admin.
              Internal Staff and Admin accounts require an authorized{' '}
              <span className="font-medium text-slate-800">@penpalplus.lk</span> email address.
              You are responsible for keeping your login credentials confidential and for all
              actions performed under your account.
            </p>
          </section>

          <section className="space-y-1.5">
            <h4 className="text-sm font-semibold text-slate-900">
              2. Bookshop Orders & Retail Pricing
            </h4>
            <p>
              All bookshop orders placed through the platform are subject to real-time stock
              availability. Prices are displayed in Sri Lankan Rupees (LKR / Rs.) and may be
              updated by store management without prior notice. Confirmed orders are processed
              through New, Processing, Ready, and Delivered stages, and customers will be
              notified via their portal as status updates occur.
            </p>
          </section>

          <section className="space-y-1.5">
            <h4 className="text-sm font-semibold text-slate-900">
              3. Printing Press Jobs & Deadlines
            </h4>
            <p>
              Custom printing jobs — including photocopying, binding, lamination, banners,
              business cards, and ID cards — are priced according to the official Pen Pal Plus
              Printing Rate Card. Customers are responsible for verifying artwork, page counts,
              and due dates before job production begins. Once a job enters Printing,
              cancellations or major revisions may incur material charges.
            </p>
          </section>

          <section className="space-y-1.5">
            <h4 className="text-sm font-semibold text-slate-900">
              4. Billing, Invoices & Payment Terms
            </h4>
            <p>
              Digital invoices issued through the POS Billing system serve as official records
              of completed transactions. Draft invoices remain in Pending status until payment
              is settled via Cash, Card, or Bank Transfer. Institutional and credit customers
              must settle balances according to their agreed credit period.
            </p>
          </section>

          <section className="space-y-1.5">
            <h4 className="text-sm font-semibold text-slate-900">
              5. Supplier Portal & Procurement
            </h4>
            <p>
              Registered suppliers agree to honor accepted Purchase Orders, communicate
              dispatch updates accurately through the Supplier Portal, and submit valid vendor
              bills matching delivered stock quantities and agreed payment terms (e.g., Net 30
              or COD).
            </p>
          </section>

          <section className="space-y-1.5">
            <h4 className="text-sm font-semibold text-slate-900">
              6. Acceptable Use & System Integrity
            </h4>
            <p>
              Users must not attempt to bypass role-based access controls, access another
              user's portal records, submit fraudulent orders or bills, or disrupt the
              availability of the system. Accounts found violating these rules may be suspended
              or terminated by Pen Pal Plus management.
            </p>
          </section>

          <section className="space-y-1.5">
            <h4 className="text-sm font-semibold text-slate-900">
              7. Privacy Policy & Data Protection
            </h4>
            <p>
              Pen Pal Plus collects only the information necessary to operate bookshop and
              printing services — including your name, email address, phone number, delivery or
              company details, order history, and billing records. Authentication and operational
              data are securely stored using Google Firebase Authentication and Cloud Firestore
              with strict role-based security rules. We never sell or share personal contact
              information with unauthorized third parties.
            </p>
          </section>

          <section className="space-y-1.5">
            <h4 className="text-sm font-semibold text-slate-900">
              8. Contact Information & Policy Updates
            </h4>
            <p>
              Pen Pal Plus (Pvt) Ltd may update these terms periodically to reflect operational
              or legal changes. For questions regarding your account, billing, or privacy
              rights, please contact us at{' '}
              <span className="font-medium text-slate-800">
                12 Kurunegala–Puttalam Rd, Kurunegala 60000
              </span>{' '}
              or email{' '}
              <span className="font-medium text-slate-800">aravinda@penpalplus.lk</span>.
            </p>
          </section>

          <div className="pt-2 pb-1 border-t border-slate-100 text-[11px] text-slate-400">
            End of Terms of Service & Privacy Policy — Pen Pal Plus (Pvt) Ltd.
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs">
            {hasScrolledToBottom ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span className="text-emerald-700 font-medium">
                  Ready to accept
                </span>
              </>
            ) : (
              <>
                <ArrowDown className="w-4 h-4 text-amber-600 animate-bounce flex-shrink-0" />
                <span className="text-amber-700 font-medium">
                  Scroll to the bottom to accept
                </span>
              </>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-200/70 rounded-lg transition-colors"
            >
              Close
            </button>
            <Button
              type="button"
              variant="primary"
              disabled={!hasScrolledToBottom}
              onClick={onAccept}
              className={`w-auto px-5 py-2 text-xs font-semibold rounded-lg transition-all ${
                hasScrolledToBottom
                  ? 'bg-[#131e36] hover:bg-[#1a2948] text-white shadow-sm'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              I Agree & Continue
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TermsOfServiceModal;
