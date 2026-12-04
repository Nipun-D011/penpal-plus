import React, { useState, useEffect } from 'react';
import {
  X,
  Phone,
  Mail,
  MapPin,
  CreditCard,
  ShoppingBag,
  Pencil,
  Check,
  User,
} from 'lucide-react';
import Input from '../../../components/common/Input';

const SUPPLY_CATEGORIES = [
  'Stationery & Books',
  'Paper & Board',
  'Inks & Toners',
  'Equipment Spares',
  'Packaging Materials',
  'General Supplies',
];

const PAYMENT_TERMS_LIST = [
  'Credit 30 Days',
  'Credit 15 Days',
  'Net 30',
  'Cash on Delivery',
  'Advance Payment',
];

export const SupplierDetailModal = ({
  supplier,
  isOpen,
  initialEditMode = false,
  onClose,
  onUpdate,
}) => {
  const [isEditing, setIsEditing] = useState(initialEditMode);
  const [name, setName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [contact, setContact] = useState('');
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState(SUPPLY_CATEGORIES[0]);
  const [paymentTerms, setPaymentTerms] = useState(PAYMENT_TERMS_LIST[0]);
  const [address, setAddress] = useState('');
  const [status, setStatus] = useState('Active');
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (supplier && isOpen) {
      setIsEditing(initialEditMode);
      setName(supplier.name || supplier.companyName || '');
      setContactPerson(supplier.contactPerson || '');
      setContact(supplier.phone || supplier.contact || '');
      setEmail(supplier.email || '');
      setCategory(supplier.category || SUPPLY_CATEGORIES[0]);
      setPaymentTerms(supplier.paymentTerms || PAYMENT_TERMS_LIST[0]);
      setAddress(supplier.address || '');
      setStatus(supplier.status || 'Active');
      setErrors({});
    }
  }, [supplier, isOpen, initialEditMode]);

  if (!isOpen || !supplier) return null;

  const isOutstanding = (Number(supplier.outstandingRaw) || 0) > 0;

  const handleSave = async (e) => {
    e.preventDefault();
    const newErrors = {};
    if (!name.trim()) newErrors.name = 'Supplier name is required';
    if (!contact.trim()) newErrors.contact = 'Phone / contact number is required';
    if (email.trim() && !/\S+@\S+\.\S+/.test(email.trim())) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsSaving(true);
    try {
      if (onUpdate) {
        await onUpdate(supplier.id, {
          name: name.trim(),
          companyName: name.trim(),
          contactPerson: contactPerson.trim(),
          contact: contact.trim(),
          phone: contact.trim(),
          email: email.trim(),
          category,
          paymentTerms,
          address: address.trim(),
          status,
        });
      }
      setIsEditing(false);
    } catch (err) {
      console.error('Failed to update supplier:', err);
      setErrors({ form: 'Failed to save changes. Please try again.' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 flex flex-col max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-serif font-bold text-xl text-slate-900">
                {isEditing ? 'Edit Supplier Details' : supplier.name}
              </h3>
              {!isEditing && (
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${
                    supplier.status === 'Inactive'
                      ? 'bg-slate-100 text-slate-600 border-slate-200'
                      : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  }`}
                >
                  {supplier.status || 'Active'}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {isEditing ? `Updating ${supplier.name}` : supplier.category}
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            {!isEditing && onUpdate && (
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#131d33] bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition-colors"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {isEditing ? (
          <form onSubmit={handleSave} className="space-y-4 pt-5">
            {errors.form && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {errors.form}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                id="edit-supplier-name"
                label="Supplier / Company Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                error={errors.name}
                required
              />
              <Input
                id="edit-supplier-contact-person"
                label="Contact Person"
                placeholder="e.g. Rohan Dias"
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                id="edit-supplier-phone"
                label="Phone Number"
                placeholder="e.g. 011 258 3390"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                error={errors.contact}
                required
              />
              <Input
                id="edit-supplier-email"
                label="Email Address"
                type="email"
                placeholder="orders@supplier.lk"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={errors.email}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5 text-left">
                <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wide">
                  Supply Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#131d33]/20 focus:border-[#131d33]"
                >
                  {!SUPPLY_CATEGORIES.includes(category) && category && (
                    <option value={category}>{category}</option>
                  )}
                  {SUPPLY_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5 text-left">
                <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wide">
                  Payment Terms
                </label>
                <select
                  value={paymentTerms}
                  onChange={(e) => setPaymentTerms(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#131d33]/20 focus:border-[#131d33]"
                >
                  {!PAYMENT_TERMS_LIST.includes(paymentTerms) && paymentTerms && (
                    <option value={paymentTerms}>{paymentTerms}</option>
                  )}
                  {PAYMENT_TERMS_LIST.map((term) => (
                    <option key={term} value={term}>
                      {term}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5 text-left">
                <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wide">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#131d33]/20 focus:border-[#131d33]"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>

            <Input
              id="edit-supplier-address"
              label="Address"
              placeholder="e.g. No. 30 Colombo Rd, Kurunegala"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />

            <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#131d33] hover:bg-[#1f2d4d] text-white text-xs font-semibold rounded-lg transition-colors disabled:opacity-60"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </div>
          </form>
        ) : (
          <>
            {/* Overview Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 my-5">
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                <span className="text-[11px] font-medium text-slate-500 block">Total Purchases</span>
                <span className="font-serif font-bold text-base md:text-lg text-slate-900 mt-1 block">
                  {supplier.totalPurchases || 'Rs. 0'}
                </span>
              </div>
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                <span className="text-[11px] font-medium text-slate-500 block">Outstanding</span>
                <span
                  className={`font-serif font-bold text-base md:text-lg mt-1 block ${
                    isOutstanding ? 'text-rose-600' : 'text-emerald-700'
                  }`}
                >
                  {supplier.outstanding || 'Rs. 0'}
                </span>
              </div>
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 col-span-2 sm:col-span-1">
                <span className="text-[11px] font-medium text-slate-500 block">Last Purchase</span>
                <span className="font-serif font-bold text-sm md:text-base text-slate-900 mt-1 block">
                  {supplier.lastPurchase || '—'}
                </span>
              </div>
            </div>

            {/* Contact & Terms Info */}
            <div className="bg-slate-50/60 rounded-xl p-4 border border-slate-100 space-y-2.5 text-xs text-slate-700 mb-5">
              {supplier.contactPerson && (
                <div className="flex items-center gap-2.5">
                  <User className="w-4 h-4 text-slate-400 flex-shrink-0" />
                  <span>
                    Contact person: <strong className="text-slate-900">{supplier.contactPerson}</strong>
                  </span>
                </div>
              )}
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-slate-400 flex-shrink-0" />
                <span className="font-medium text-slate-900">
                  {supplier.phone || supplier.contact || '—'}
                </span>
              </div>
              {supplier.email && (
                <div className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-slate-400 flex-shrink-0" />
                  <span>{supplier.email}</span>
                </div>
              )}
              {supplier.address && (
                <div className="flex items-center gap-2.5">
                  <MapPin className="w-4 h-4 text-slate-400 flex-shrink-0" />
                  <span>{supplier.address}</span>
                </div>
              )}
              {supplier.paymentTerms && (
                <div className="flex items-center gap-2.5">
                  <CreditCard className="w-4 h-4 text-slate-400 flex-shrink-0" />
                  <span>
                    Payment terms: <strong>{supplier.paymentTerms}</strong>
                  </span>
                </div>
              )}
            </div>

            {/* Recent Purchase Orders */}
            <div>
              <h4 className="text-xs md:text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-slate-500" />
                Recent Purchase Orders
              </h4>

              {supplier.recentOrders && supplier.recentOrders.length > 0 ? (
                <div className="space-y-2.5">
                  {supplier.recentOrders.map((order, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-white border border-slate-200/80 rounded-xl flex items-center justify-between text-xs hover:border-slate-300 transition-colors"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900">{order.id}</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-medium">
                            {order.date}
                          </span>
                        </div>
                        <p className="text-slate-500 text-[11px] mt-0.5">{order.items}</p>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-slate-900 block">{order.amount}</span>
                        <span className="text-[10px] text-emerald-600 font-medium">{order.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400 py-3 text-center border border-dashed border-slate-200 rounded-xl">
                  No recent purchase orders logged.
                </p>
              )}
            </div>

            {/* Footer */}
            <div className="flex justify-end pt-5 mt-5 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
              >
                Close
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default SupplierDetailModal;
