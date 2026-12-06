import { useState, useEffect } from 'react';
import { X, KeyRound, CheckCircle2, Mail } from 'lucide-react';
import Input from '../../../components/common/Input';
import Button from '../../../components/common/Button';

export const ForgotPasswordModal = ({ isOpen, onClose, onResetPassword, initialEmail = '' }) => {
  const [email, setEmail] = useState(initialEmail);
  const [error, setError] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sentToEmail, setSentToEmail] = useState('');

  useEffect(() => {
    if (isOpen) {
      setEmail(initialEmail && initialEmail.includes('@') ? initialEmail : '');
      setError('');
      setSentToEmail('');
      setIsSending(false);
    }
  }, [isOpen, initialEmail]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim();

    if (!cleanEmail) {
      setError('Please enter your registered email address.');
      return;
    }
    if (!/\S+@\S+\.\S+/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    setError('');
    setIsSending(true);
    try {
      await onResetPassword(cleanEmail);
      setSentToEmail(cleanEmail);
    } catch (err) {
      let msg = err.message || 'Could not send reset email. Please try again.';
      if (err.code === 'auth/invalid-email') {
        msg = 'Please enter a valid email address.';
      } else if (err.code === 'auth/user-not-found') {
        msg = 'No account was found with that email address.';
      } else if (err.code === 'auth/too-many-requests') {
        msg = 'Too many reset requests. Please wait a few minutes and try again.';
      } else if (err.code === 'auth/network-request-failed') {
        msg = 'Network error. Please check your internet connection and try again.';
      }
      setError(msg);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-[#131d33] text-white">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#dfa84a]/20 border border-[#dfa84a]/40 flex items-center justify-center flex-shrink-0">
              <KeyRound className="w-4 h-4 text-[#dfa84a]" />
            </div>
            <div className="text-left">
              <h3 className="font-serif font-bold text-lg leading-tight">
                Reset your password
              </h3>
              <p className="text-[11px] text-slate-300 mt-0.5">
                Pen Pal Plus account recovery
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close password reset modal"
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6">
          {sentToEmail ? (
            <div className="text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6 text-emerald-600" />
              </div>

              <div className="space-y-1.5">
                <h4 className="text-base font-semibold text-slate-900">
                  Password reset link sent
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  If an account exists for{' '}
                  <span className="font-semibold text-slate-900">{sentToEmail}</span>, a
                  password reset email has been sent to that address.
                </p>
              </div>

              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80 text-left flex items-start gap-2.5 text-[11px] text-slate-600">
                <Mail className="w-4 h-4 text-[#b87d2b] flex-shrink-0 mt-0.5" />
                <span>
                  Open the email and follow the link to choose a new password. If you do not
                  see it within a minute, check your Spam or Junk folder.
                </span>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setSentToEmail('');
                    setError('');
                  }}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  Try another email
                </button>
                <Button
                  type="button"
                  variant="primary"
                  onClick={onClose}
                  className="w-auto px-5 py-2 text-xs font-semibold bg-[#131e36] hover:bg-[#1a2948] text-white rounded-lg"
                >
                  Back to Sign in
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-left">
              <p className="text-xs text-slate-600 leading-relaxed">
                Enter the email address associated with your Pen Pal Plus account and we will
                send you a link to reset your password.
              </p>

              {error && (
                <div className="p-3 text-xs bg-red-50 border border-red-200 text-red-700 rounded-lg">
                  {error}
                </div>
              )}

              <Input
                id="reset-email"
                label="Email address"
                type="email"
                placeholder="name@penpalplus.lk"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
                required
              />

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSending}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <Button
                  type="submit"
                  variant="primary"
                  isLoading={isSending}
                  className="w-auto px-5 py-2 text-xs font-semibold bg-[#131e36] hover:bg-[#1a2948] text-white rounded-lg"
                >
                  Send reset link
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordModal;
