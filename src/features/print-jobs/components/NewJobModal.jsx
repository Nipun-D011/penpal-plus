import React, { useState, useEffect } from 'react';
import { X, Tag } from 'lucide-react';
import Input from '../../../components/common/Input';
import Button from '../../../components/common/Button';
import CustomerCombobox from '../../../components/common/CustomerCombobox';
import RateCardSidePanel from './RateCardSidePanel';

const getDefaultDueDateTime = () => {
  const d = new Date();
  d.setHours(d.getHours() + 2, 0, 0, 0);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const formatDueTimingLabel = (dateTimeStr) => {
  if (!dateTimeStr) return 'Due today';
  const picked = new Date(dateTimeStr);
  if (Number.isNaN(picked.getTime())) return 'Due today';

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const pickedStart = new Date(picked.getFullYear(), picked.getMonth(), picked.getDate());
  const diffDays = Math.round((pickedStart - todayStart) / (1000 * 60 * 60 * 24));

  const timeFormatted = picked.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

  if (diffDays === 0) return `Due today, ${timeFormatted}`;
  if (diffDays === 1) return `Due tomorrow, ${timeFormatted}`;

  const dateFormatted = picked.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
  });
  return `Due ${dateFormatted}, ${timeFormatted}`;
};

export const NewJobModal = ({
  isOpen,
  onClose,
  onAdd,
  staffOptions = [],
  jobTypeOptions,
  columns,
  customers = [],
  rateCards = [],
}) => {
  const selectableStaff = staffOptions.filter((s) => s !== 'All staff');
  const [title, setTitle] = useState('');
  const [customer, setCustomer] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [jobType, setJobType] = useState(jobTypeOptions[1] || 'Photocopy');
  const [staff, setStaff] = useState(selectableStaff[0] || '');
  const [dueDateTime, setDueDateTime] = useState(() => getDefaultDueDateTime());
  const [amount, setAmount] = useState('');
  const [status, setStatus] = useState('pending');
  const [errors, setErrors] = useState({});
  const [showRateCard, setShowRateCard] = useState(true);

  // Sync selected staff once live staff members load from Firestore
  useEffect(() => {
    const validStaff = staffOptions.filter((s) => s !== 'All staff');
    if (validStaff.length > 0 && (!staff || !validStaff.includes(staff))) {
      setStaff(validStaff[0]);
    }
  }, [staffOptions, staff]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const newErrors = {};

    const cleanAmount = String(amount).replace(/rs\.?/gi, '').replace(/[^0-9.]/g, '');
    const numAmount = parseFloat(cleanAmount);

    if (!title.trim()) newErrors.title = 'Job title/description is required';
    if (!customer.trim()) newErrors.customer = 'Customer name is required';
    if (!dueDateTime) {
      newErrors.dueDateTime = 'Due date and time is required';
    } else if (status !== 'completed' && new Date(dueDateTime) < new Date()) {
      newErrors.dueDateTime = 'Deadline cannot be in the past';
    }
    if (!cleanAmount || isNaN(numAmount)) newErrors.amount = 'Valid amount is required';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const randomIdNumber = Math.floor(1000 + Math.random() * 9000);
    const newJob = {
      id: `PP-2026-${randomIdNumber}`,
      title: title.trim(),
      customer: customer.trim(),
      ...(customerId ? { customerId } : {}),
      status,
      dueDateTime,
      timing: formatDueTimingLabel(dueDateTime),
      amount: `Rs. ${numAmount.toLocaleString()}`,
      staff,
      jobType,
    };

    onAdd(newJob);
    setTitle('');
    setCustomer('');
    setCustomerId('');
    setAmount('');
    setDueDateTime(getDefaultDueDateTime());
    setErrors({});
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150 overflow-y-auto">
      <div className="flex flex-col lg:flex-row items-stretch justify-center gap-4 w-full max-w-4xl my-auto">
        <div className="bg-white rounded-2xl max-w-lg w-full mx-auto lg:mx-0 p-6 shadow-2xl border border-slate-200 flex-shrink-0">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <h3 className="font-serif font-bold text-xl text-slate-900">
              Create new print job
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Add a new ticket to the production pipeline
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          <Input
            id="job-title"
            label="Job Title / Description"
            placeholder="e.g. Wedding invitation cards or Banner 6×3 ft"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            error={errors.title}
            required
          />

          <CustomerCombobox
            id="job-customer"
            label="Customer Name / Organization"
            placeholder="Select registered customer or type new name..."
            customers={customers}
            value={customer}
            selectedCustomerId={customerId}
            onChange={({ name, customerId: selectedId }) => {
              setCustomer(name);
              setCustomerId(selectedId);
            }}
            error={errors.customer}
            required
          />

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5 text-left">
              <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wide">
                Job Type
              </label>
              <select
                value={jobType}
                onChange={(e) => setJobType(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#131d33]/20 focus:border-[#131d33]"
              >
                {jobTypeOptions
                  .filter((t) => t !== 'All job types')
                  .map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
              </select>
            </div>

            <div className="space-y-1.5 text-left">
              <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wide">
                Assign Staff
              </label>
              <select
                value={staff}
                onChange={(e) => setStaff(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#131d33]/20 focus:border-[#131d33]"
              >
                {selectableStaff.length === 0 ? (
                  <option value="">No staff registered</option>
                ) : (
                  selectableStaff.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="job-due-datetime"
              label="Due Date & Time"
              type="datetime-local"
              value={dueDateTime}
              onChange={(e) => {
                setDueDateTime(e.target.value);
                if (errors.dueDateTime) {
                  setErrors((prev) => ({ ...prev, dueDateTime: undefined }));
                }
              }}
              error={errors.dueDateTime}
              required
            />

            <div className="space-y-1.5 text-left">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="job-amount"
                  className="block text-xs font-semibold text-slate-800 uppercase tracking-wide"
                >
                  Amount (Rs.) <span className="text-red-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowRateCard((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#b87d2b] hover:text-[#9a6720] transition-colors cursor-pointer"
                >
                  <Tag className="w-3 h-3" />
                  <span>{showRateCard ? 'Hide rates' : 'View rates'}</span>
                </button>
              </div>
              <input
                id="job-amount"
                type="text"
                placeholder="e.g. 3,500"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  if (errors.amount) {
                    setErrors((prev) => ({ ...prev, amount: undefined }));
                  }
                }}
                required
                className={`w-full px-3.5 py-2.5 bg-white border rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#131d33]/20 focus:border-[#131d33] ${
                  errors.amount ? 'border-red-400' : 'border-slate-200'
                }`}
              />
              {errors.amount && (
                <p className="text-xs text-red-500 mt-1">{errors.amount}</p>
              )}
            </div>
          </div>

          <div className="space-y-1.5 text-left">
            <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wide">
              Initial Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#131d33]/20 focus:border-[#131d33]"
            >
              {columns.map((col) => (
                <option key={col.id} value={col.id}>
                  {col.title}
                </option>
              ))}
            </select>
          </div>

          {/* Modal Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <Button
              type="submit"
              variant="primary"
              className="w-auto px-5 py-2.5 bg-[#e8a838] hover:bg-[#d89727] text-[#131d33] font-semibold"
            >
              Create Job
            </Button>
          </div>
        </form>
        </div>

        {/* Live Admin Rate Card Side Pop-up */}
        {showRateCard && (
          <RateCardSidePanel
            rateCards={rateCards}
            onClose={() => setShowRateCard(false)}
            onApplyAmount={(calculatedTotal) => {
              setAmount(String(calculatedTotal));
              if (errors.amount) {
                setErrors((prev) => ({ ...prev, amount: undefined }));
              }
            }}
          />
        )}
      </div>
    </div>
  );
};

export default NewJobModal;
