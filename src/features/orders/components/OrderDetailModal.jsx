import { useState, useEffect } from 'react';
import { X, Package, Calendar, User, Trash2, Check } from 'lucide-react';

const STATUS_OPTIONS = [
  { id: 1, status: 'New', label: 'Order placed' },
  { id: 2, status: 'Processing', label: 'Processing' },
  { id: 3, status: 'Ready', label: 'Ready' },
  { id: 4, status: 'Delivered', label: 'Delivered' },
];

export const OrderDetailModal = ({
  isOpen,
  order,
  onClose,
  onUpdateStatus,
  onDelete,
}) => {
  const [selectedStatus, setSelectedStatus] = useState(order?.status || 'New');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (order) {
      setSelectedStatus(order.status || 'New');
      setConfirmDelete(false);
    }
  }, [order]);

  if (!isOpen || !order) return null;

  const hasStructuredItems = Array.isArray(order.items) && order.items.length > 0;
  const statusChanged = selectedStatus !== (order.status || 'New');

  const handleSaveStatus = () => {
    const matched = STATUS_OPTIONS.find((s) => s.status === selectedStatus);
    if (matched && onUpdateStatus) {
      onUpdateStatus(order.id, matched.status, matched.id);
    }
  };

  const handleConfirmDelete = () => {
    if (onDelete) {
      onDelete(order.id);
    }
    setConfirmDelete(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-[#131d33] text-white">
          <div>
            <div className="flex items-center gap-2.5">
              <h3 className="font-serif font-bold text-lg tracking-tight">
                Order {order.id}
              </h3>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#dfa84a]/20 text-[#dfa84a] border border-[#dfa84a]/40">
                {order.status}
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Complete order breakdown &amp; status controls
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
            aria-label="Close order details"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 overflow-y-auto flex-1">
          {/* Meta Info Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <User className="w-3.5 h-3.5" />
                <span>Customer</span>
              </div>
              <p className="text-sm font-semibold text-slate-900 mt-1 truncate">
                {order.customer}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <Calendar className="w-3.5 h-3.5" />
                <span>Order Date</span>
              </div>
              <p className="text-sm font-semibold text-slate-900 mt-1">
                {order.orderDate || 'Today'}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <Package className="w-3.5 h-3.5" />
                <span>Total Amount</span>
              </div>
              <p className="text-sm font-bold text-[#131d33] mt-1">
                {order.amount}{' '}
                <span className="text-[11px] font-normal text-slate-500">
                  ({order.itemsCount})
                </span>
              </p>
            </div>
          </div>

          {/* Itemized Breakdown */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Ordered Items
            </h4>

            {hasStructuredItems ? (
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase">
                      <th className="py-2.5 px-3.5">Item</th>
                      <th className="py-2.5 px-3 text-center">Qty</th>
                      <th className="py-2.5 px-3 text-right">Unit Price</th>
                      <th className="py-2.5 px-3.5 text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {order.items.map((it, idx) => (
                      <tr key={it.id || idx} className="bg-white">
                        <td className="py-2.5 px-3.5">
                          <p className="font-semibold text-slate-900">{it.name}</p>
                          {it.category && (
                            <p className="text-[11px] text-slate-400">{it.category}</p>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-center font-medium text-slate-700">
                          {it.qty}
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-600">
                          {it.unitPrice}
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-semibold text-slate-900">
                          {it.total}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
                {order.itemsSummary || 'No itemized details recorded.'}
              </div>
            )}
          </div>

          {/* Update Status Controls */}
          {onUpdateStatus && (
            <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-2.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                Change Order Status
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="flex-1 min-w-[180px] px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#131d33]/20 focus:border-[#131d33]"
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.status} value={opt.status}>
                      {opt.status} ({opt.label})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!statusChanged}
                  onClick={handleSaveStatus}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    statusChanged
                      ? 'bg-[#131d33] hover:bg-[#1f2d4d] text-white'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Save Status</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/60 flex items-center justify-between gap-3">
          {onDelete ? (
            confirmDelete ? (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-red-700 font-semibold">Delete {order.id}?</span>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold transition-colors"
                >
                  Yes, Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-2.5 py-1.5 bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 rounded-lg font-medium"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Order</span>
              </button>
            )
          ) : (
            <div />
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default OrderDetailModal;
