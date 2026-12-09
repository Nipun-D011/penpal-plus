import React, { useState, useEffect } from 'react';
import { X, Trash2, Tag, Pencil, Check } from 'lucide-react';
import RateCardSidePanel from './RateCardSidePanel';

export const JobDetailModal = ({
  isOpen,
  job,
  onClose,
  columns,
  onUpdateStatus,
  onUpdateAmount,
  onDelete,
  rateCards = [],
}) => {
  const [showRateCard, setShowRateCard] = useState(false);
  const [isEditingAmount, setIsEditingAmount] = useState(false);
  const [amountInput, setAmountInput] = useState('');
  const [isSavingAmount, setIsSavingAmount] = useState(false);

  useEffect(() => {
    if (job) {
      const numeric = String(job.amount || '')
        .replace(/rs\.?/gi, '')
        .replace(/[^0-9.]/g, '');
      setAmountInput(numeric);
      setIsEditingAmount(false);
      setShowRateCard(false);
    }
  }, [job]);

  if (!isOpen || !job) return null;

  const handleSaveAmount = async () => {
    const clean = String(amountInput).replace(/rs\.?/gi, '').replace(/[^0-9.]/g, '');
    const num = parseFloat(clean);
    if (!clean || Number.isNaN(num) || num < 0) return;

    const formatted = `Rs. ${num.toLocaleString()}`;
    setIsSavingAmount(true);
    try {
      if (onUpdateAmount) {
        await onUpdateAmount(job.id, formatted);
      }
      setIsEditingAmount(false);
    } finally {
      setIsSavingAmount(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150 overflow-y-auto">
      <div className="flex flex-col lg:flex-row items-stretch justify-center gap-4 w-full max-w-4xl my-auto">
        <div className="bg-white rounded-2xl max-w-md w-full mx-auto lg:mx-0 p-6 shadow-2xl border border-slate-200 flex-shrink-0">
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                {job.id}
              </span>
              <h3 className="font-serif font-bold text-lg text-slate-900 mt-0.5">
                {job.title}
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <div className="py-4 space-y-3.5 text-xs md:text-sm">
            <div className="flex justify-between py-1 border-b border-slate-50">
              <span className="text-slate-500">Customer</span>
              <span className="font-semibold text-slate-800">{job.customer}</span>
            </div>

            <div className="flex justify-between py-1 border-b border-slate-50">
              <span className="text-slate-500">Job Type</span>
              <span className="font-medium text-slate-800">{job.jobType || 'Printing'}</span>
            </div>

            <div className="flex justify-between py-1 border-b border-slate-50">
              <span className="text-slate-500">Assigned Staff</span>
              <span className="font-medium text-slate-800">{job.staff || 'Sunil'}</span>
            </div>

            <div className="flex justify-between py-1 border-b border-slate-50">
              <span className="text-slate-500">Timing</span>
              <span className="font-semibold text-amber-700">{job.timing}</span>
            </div>

            {/* Amount row with Edit & Rate Card Side Pop-up trigger */}
            <div className="py-1.5 border-b border-slate-50 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-slate-500">Amount</span>
                  <button
                    type="button"
                    onClick={() => setShowRateCard((prev) => !prev)}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                      showRateCard
                        ? 'bg-[#131d33] text-white border-[#131d33]'
                        : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                    }`}
                  >
                    <Tag className="w-3 h-3" />
                    <span>{showRateCard ? 'Hide rates' : 'Rate card'}</span>
                  </button>
                </div>

                {!isEditingAmount ? (
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-base">{job.amount}</span>
                    {onUpdateAmount && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsEditingAmount(true);
                          setShowRateCard(true);
                        }}
                        title="Edit job amount"
                        className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-slate-500">Rs.</span>
                    <input
                      type="text"
                      value={amountInput}
                      onChange={(e) => setAmountInput(e.target.value)}
                      className="w-24 px-2 py-1 text-xs font-mono font-bold text-slate-900 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#131d33]/20 focus:border-[#131d33]"
                      placeholder="0"
                    />
                    <button
                      type="button"
                      disabled={isSavingAmount}
                      onClick={handleSaveAmount}
                      className="px-2 py-1 bg-[#131d33] hover:bg-[#1e2d4d] text-white rounded-md text-xs font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Save</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsEditingAmount(false)}
                      className="p-1 text-slate-400 hover:text-slate-600 rounded-md cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Change Status Pipeline Stage */}
            <div className="pt-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Change Pipeline Stage
              </label>
              <div className="grid grid-cols-2 gap-2">
                {columns.map((col) => {
                  const isCurrent = col.id === job.status;
                  return (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => {
                        onUpdateStatus(job.id, col.id);
                        onClose();
                      }}
                      className={`py-2 px-2.5 rounded-lg text-xs font-medium border text-left flex items-center justify-between transition-all cursor-pointer ${
                        isCurrent
                          ? 'border-[#e8a838] bg-amber-50/70 text-slate-900 ring-1 ring-[#e8a838]'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <span className="truncate">{col.title}</span>
                      {isCurrent && <span className="w-1.5 h-1.5 rounded-full bg-amber-500 ml-1" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                onDelete(job.id);
                onClose();
              }}
              className="text-xs font-medium text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-3 py-2 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete ticket</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>

        {/* Live Admin Rate Card Side Pop-up */}
        {showRateCard && (
          <RateCardSidePanel
            rateCards={rateCards}
            onClose={() => setShowRateCard(false)}
            onApplyAmount={
              onUpdateAmount
                ? (calculatedTotal) => {
                    setIsEditingAmount(true);
                    setAmountInput(String(calculatedTotal));
                  }
                : null
            }
          />
        )}
      </div>
    </div>
  );
};

export default JobDetailModal;
