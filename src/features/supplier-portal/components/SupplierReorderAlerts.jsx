import { useState } from 'react';
import { AlertTriangle, CheckCircle2, PackagePlus, X } from 'lucide-react';

const getDefaultDispatchDate = () => {
  const d = new Date();
  d.setDate(d.getDate() + 3);
  return d.toISOString().split('T')[0];
};

const getTodayIso = () => new Date().toISOString().split('T')[0];

const parsePriceNumber = (raw) => {
  const cleaned = String(raw ?? '0')
    .replace(/rs\.?/gi, '')
    .replace(/[^0-9.]/g, '');
  const num = parseFloat(cleaned);
  return Number.isNaN(num) ? 0 : num;
};

export const SupplierReorderAlerts = ({
  alerts = [],
  supplier,
  quotations = [],
  onSubmitQuotation,
}) => {
  const [activeAlert, setActiveAlert] = useState(null);
  const [quantity, setQuantity] = useState('');
  const [unitPrice, setUnitPrice] = useState('');
  const [dispatchDate, setDispatchDate] = useState(getDefaultDispatchDate());
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successBanner, setSuccessBanner] = useState('');

  const supplierCategory = supplier?.category || 'General Supplies';

  const getExistingQuotation = (alertItem) =>
    quotations.find(
      (q) =>
        q.itemId === alertItem.id ||
        (q.sku && alertItem.sku && q.sku === alertItem.sku)
    );

  const openModal = (alertItem) => {
    setActiveAlert(alertItem);
    setQuantity(String(alertItem.suggestedQty || 20));
    const parsedRate = parsePriceNumber(alertItem.unitPrice);
    setUnitPrice(parsedRate > 0 ? String(parsedRate) : '');
    setDispatchDate(getDefaultDispatchDate());
    setNotes('');
    setFormError('');
  };

  const closeModal = () => {
    if (isSubmitting) return;
    setActiveAlert(null);
    setFormError('');
  };

  const numericQty = parseInt(quantity, 10) || 0;
  const numericRate = parseFloat(unitPrice) || 0;
  const estimatedTotal = numericQty * numericRate;

  const handleConfirmQuotation = async (e) => {
    e.preventDefault();
    if (!activeAlert) return;

    if (numericQty <= 0) {
      setFormError('Please enter a valid restock quantity greater than 0.');
      return;
    }
    if (numericRate <= 0) {
      setFormError('Please enter a valid unit rate (Rs.).');
      return;
    }
    if (!dispatchDate) {
      setFormError('Please select an expected dispatch date.');
      return;
    }

    setFormError('');
    setIsSubmitting(true);
    try {
      const payload = {
        supplierId: supplier?.id || '',
        supplierName: supplier?.name || 'Supplier',
        itemId: activeAlert.id,
        itemName: activeAlert.item,
        sku: activeAlert.sku,
        category: activeAlert.category,
        quantity: numericQty,
        unitPrice: `Rs. ${numericRate.toLocaleString()}`,
        numericUnitPrice: numericRate,
        estimatedTotal: `Rs. ${estimatedTotal.toLocaleString()}`,
        numericTotal: estimatedTotal,
        dispatchDate,
        notes: notes.trim(),
      };

      if (onSubmitQuotation) {
        await onSubmitQuotation(payload);
      }

      setSuccessBanner(
        `Restock quotation submitted for ${activeAlert.item} (+${numericQty} units · Rs. ${estimatedTotal.toLocaleString()}). Pen Pal Plus purchasing has been notified.`
      );
      setActiveAlert(null);
      setTimeout(() => setSuccessBanner(''), 5000);
    } catch (err) {
      console.error('Failed to submit restock quotation:', err);
      setFormError('Could not save quotation right now. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Inline Confirmation Banner */}
      {successBanner && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-xs text-emerald-800 shadow-xs">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span className="font-medium">{successBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessBanner('')}
            className="text-emerald-600 hover:text-emerald-800 p-1 rounded"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Alert Header Banner */}
      <div className="bg-amber-500/10 border border-amber-300 rounded-2xl p-5 flex items-start gap-3.5">
        <div className="w-9 h-9 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center flex-shrink-0 mt-0.5 font-bold shadow-xs">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-bold text-amber-950 text-sm sm:text-base">
            Automated Low-Stock Reorder Signals
          </h3>
          <p className="text-xs text-amber-800 mt-1 max-w-2xl leading-relaxed">
            The items below are currently below minimum safety stock levels in Pen Pal Plus's warehouse. As their designated supplier for <strong>{supplierCategory}</strong>, you can review inventory demand and prepare upcoming restock shipments.
          </p>
        </div>
      </div>

      {/* Low-stock Table / Cards */}
      <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-sm">
        <div className="p-5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-sm sm:text-base">
            Low-Stock Inventory Items ({supplierCategory})
          </h3>
          <span className="text-xs font-semibold text-amber-800 bg-amber-100 px-3 py-1 rounded-full">
            {alerts.length} Items Require Restock
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200 text-[10px]">
              <tr>
                <th className="py-3 px-4">Item & SKU</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 text-center">Current Stock</th>
                <th className="py-3 px-4 text-center">Safety Threshold</th>
                <th className="py-3 px-4 text-center">Suggested Batch</th>
                <th className="py-3 px-4 text-center">Stock Urgency</th>
                <th className="py-3 px-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {alerts.length > 0 ? (
                alerts.map((al) => {
                  const existingQuote = getExistingQuotation(al);
                  return (
                    <tr key={al.id} className="hover:bg-amber-50/40 transition-colors">
                      <td className="py-3.5 px-4 font-medium text-slate-900">
                        {al.item}
                        <span className="block text-[10px] font-mono text-slate-400">
                          {al.sku}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">{al.category}</td>
                      <td className="py-3.5 px-4 text-center font-mono font-bold text-red-600 text-sm">
                        {al.currentStock}
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono text-slate-600">
                        {al.reorderLevel}
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono font-semibold text-slate-800">
                        +{al.suggestedQty} units
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-700 border border-red-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse" />
                          {al.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {existingQuote ? (
                          <span
                            title={`Submitted ${existingQuote.quantity} units · Est. ${existingQuote.estimatedTotal}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-md font-semibold text-xs"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Quotation Sent (+{existingQuote.quantity})</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openModal(al)}
                            className="px-3 py-1 bg-[#131d33] hover:bg-[#1e2d4d] text-white rounded-md font-semibold text-xs transition-colors shadow-xs cursor-pointer"
                          >
                            Prepare Stock
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="7" className="py-10 text-center text-slate-400">
                    No low-stock items for this supplier category at present. All stocks optimal!
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Prepare Restock Quotation Modal */}
      {activeAlert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
            {/* Header */}
            <div className="bg-[#131d33] text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#dfa84a]/20 border border-[#dfa84a]/40 flex items-center justify-center">
                  <PackagePlus className="w-4 h-4 text-[#dfa84a]" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-base leading-tight">
                    Prepare Restock Quotation
                  </h3>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    Notify Pen Pal Plus purchasing team
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <form onSubmit={handleConfirmQuotation} className="p-6 space-y-4">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                <div className="text-xs font-bold text-slate-900">{activeAlert.item}</div>
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span className="font-mono">{activeAlert.sku}</span>
                  <span>
                    In stock: <strong className="text-red-600">{activeAlert.currentStock}</strong> / Threshold:{' '}
                    <strong className="text-slate-700">{activeAlert.reorderLevel}</strong>
                  </span>
                </div>
              </div>

              {formError && (
                <div className="p-2.5 text-xs bg-red-50 border border-red-200 text-red-700 rounded-lg">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wide mb-1">
                    Batch Quantity *
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#131d33]/20 focus:border-[#131d33]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wide mb-1">
                    Unit Rate (Rs.) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    placeholder="e.g. 95"
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#131d33]/20 focus:border-[#131d33]"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wide mb-1">
                  Expected Dispatch Date *
                </label>
                <input
                  type="date"
                  min={getTodayIso()}
                  value={dispatchDate}
                  onChange={(e) => setDispatchDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#131d33]/20 focus:border-[#131d33]"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wide mb-1">
                  Dispatch Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Stock ready at Kurunegala warehouse, can deliver within 2 days."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#131d33]/20 focus:border-[#131d33] resize-none"
                />
              </div>

              <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200/80 flex items-center justify-between text-xs">
                <span className="text-amber-900 font-medium">Estimated Quotation Total</span>
                <span className="font-mono font-bold text-sm text-slate-900">
                  Rs. {estimatedTotal.toLocaleString()}
                </span>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-semibold bg-[#131d33] hover:bg-[#1e2d4d] text-white rounded-lg shadow-sm transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? 'Sending...' : 'Send Restock Quotation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SupplierReorderAlerts;
