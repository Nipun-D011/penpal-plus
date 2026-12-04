import { useState, useMemo, useEffect } from 'react';
import { X, Plus, Trash2, Package, PenLine, AlertCircle, FileSpreadsheet } from 'lucide-react';
import Input from '../../../components/common/Input';
import Button from '../../../components/common/Button';

const PO_STATUS_OPTIONS = [
  { value: 'Ordered', step: 1 },
  { value: 'Confirmed', step: 2 },
  { value: 'In Transit', step: 3 },
  { value: 'Partially Received', step: 3 },
  { value: 'Fulfilled', step: 4 },
];

const PAYMENT_TERMS_OPTIONS = [
  'Credit 30 Days',
  'Credit 15 Days',
  'Net 30',
  'Cash on Delivery',
  'Advance Payment',
];

const parsePriceNum = (val) => {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  const cleaned = String(val || '0')
    .replace(/rs\.?/gi, '')
    .replace(/[^0-9.]/g, '');
  return parseFloat(cleaned) || 0;
};

const getDefaultExpectedDate = () => {
  const d = new Date();
  d.setDate(d.getDate() + 5);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const formatDisplayDate = (dateInput) => {
  const d = dateInput ? new Date(dateInput) : new Date();
  if (Number.isNaN(d.getTime())) {
    return new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const computeDueDate = (paymentTerms) => {
  const d = new Date();
  const lower = (paymentTerms || '').toLowerCase();
  if (lower.includes('30')) {
    d.setDate(d.getDate() + 30);
  } else if (lower.includes('15')) {
    d.setDate(d.getDate() + 15);
  }
  return formatDisplayDate(d);
};

export const CreatePOModal = ({
  isOpen,
  onClose,
  onCreate,
  suppliers = [],
  inventoryItems = [],
  ownerName = 'Aravinda Perera (Owner)',
}) => {
  const [supplierId, setSupplierId] = useState('');
  const [expectedDate, setExpectedDate] = useState(() => getDefaultExpectedDate());
  const [status, setStatus] = useState('Ordered');
  const [paymentTerms, setPaymentTerms] = useState('Credit 30 Days');
  const [amountPaidNow, setAmountPaidNow] = useState('0');
  const [notes, setNotes] = useState('');

  // Item entry mode: 'inventory' | 'manual'
  const [entryMode, setEntryMode] = useState('inventory');
  const [selectedInvId, setSelectedInvId] = useState('');
  const [invQty, setInvQty] = useState('20');
  const [invUnitCost, setInvUnitCost] = useState('');

  const [manualName, setManualName] = useState('');
  const [manualSku, setManualSku] = useState('');
  const [manualQty, setManualQty] = useState('10');
  const [manualUnitCost, setManualUnitCost] = useState('');

  const [poItems, setPoItems] = useState([]);
  const [itemError, setItemError] = useState('');
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sync default supplier & payment terms when modal opens
  useEffect(() => {
    if (!isOpen) return;
    if (suppliers.length > 0 && !supplierId) {
      setSupplierId(suppliers[0].id);
      if (suppliers[0].paymentTerms) {
        setPaymentTerms(suppliers[0].paymentTerms);
      }
    }
  }, [isOpen, suppliers, supplierId]);

  const selectedSupplier = useMemo(() => {
    return suppliers.find((s) => s.id === supplierId) || suppliers[0] || null;
  }, [suppliers, supplierId]);

  const selectedInvItem = useMemo(() => {
    return inventoryItems.find((i) => i.id === selectedInvId) || inventoryItems[0] || null;
  }, [inventoryItems, selectedInvId]);

  // Pre-fill wholesale cost suggestion (~75% of retail price) when picking an inventory item
  useEffect(() => {
    if (selectedInvItem && entryMode === 'inventory') {
      const retail = parsePriceNum(selectedInvItem.unitPrice);
      const suggestedCost = retail > 0 ? Math.round(retail * 0.75) : '';
      setInvUnitCost(suggestedCost ? String(suggestedCost) : '');
    }
  }, [selectedInvItem?.id, entryMode]);

  const totalAmountNum = useMemo(() => {
    return poItems.reduce((sum, it) => sum + (Number(it.orderedQty) || 0) * (Number(it.unitRateNum) || 0), 0);
  }, [poItems]);

  const paidNum = Math.min(Math.max(0, parsePriceNum(amountPaidNow)), totalAmountNum);
  const balanceDueNum = Math.max(0, totalAmountNum - paidNum);
  const derivedBillStatus =
    totalAmountNum === 0
      ? 'Pending'
      : balanceDueNum === 0
      ? 'Paid'
      : paidNum > 0
      ? 'Partially Paid'
      : 'Pending';

  if (!isOpen) return null;

  const handleSupplierChange = (newSupId) => {
    setSupplierId(newSupId);
    const sup = suppliers.find((s) => s.id === newSupId);
    if (sup?.paymentTerms) {
      setPaymentTerms(sup.paymentTerms);
    }
  };

  const handleAddInventoryLine = () => {
    setItemError('');
    if (!selectedInvItem) {
      setItemError('No inventory items available. Use Manual Item to enter stock.');
      return;
    }
    const qty = parseInt(invQty, 10);
    const cost = parsePriceNum(invUnitCost);
    if (!qty || qty <= 0) {
      setItemError('Ordered quantity must be at least 1.');
      return;
    }
    if (!cost || cost <= 0) {
      setItemError('Please enter a valid unit cost rate (Rs.).');
      return;
    }

    const existing = poItems.find((it) => it.inventoryId === selectedInvItem.id);
    if (existing) {
      setPoItems((prev) =>
        prev.map((it) =>
          it.inventoryId === selectedInvItem.id
            ? {
                ...it,
                orderedQty: it.orderedQty + qty,
                unitRateNum: cost,
              }
            : it
        )
      );
    } else {
      setPoItems((prev) => [
        ...prev,
        {
          localId: `po-line-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          inventoryId: selectedInvItem.id,
          name: selectedInvItem.title || selectedInvItem.name,
          sku: selectedInvItem.code || selectedInvItem.id,
          orderedQty: qty,
          unitRateNum: cost,
        },
      ]);
    }
    setInvQty('20');
    if (errors.items) setErrors((prev) => ({ ...prev, items: undefined }));
  };

  const handleAddManualLine = () => {
    setItemError('');
    const cleanName = manualName.trim();
    const qty = parseInt(manualQty, 10);
    const cost = parsePriceNum(manualUnitCost);

    if (!cleanName) {
      setItemError('Please enter an item name.');
      return;
    }
    if (!qty || qty <= 0) {
      setItemError('Ordered quantity must be at least 1.');
      return;
    }
    if (!cost || cost <= 0) {
      setItemError('Please enter a valid unit cost rate (Rs.).');
      return;
    }

    setPoItems((prev) => [
      ...prev,
      {
        localId: `po-manual-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        inventoryId: null,
        name: cleanName,
        sku: manualSku.trim() || 'CUSTOM-SKU',
        orderedQty: qty,
        unitRateNum: cost,
      },
    ]);

    setManualName('');
    setManualSku('');
    setManualQty('10');
    setManualUnitCost('');
    if (errors.items) setErrors((prev) => ({ ...prev, items: undefined }));
  };

  const handleRemoveLine = (localId) => {
    setPoItems((prev) => prev.filter((it) => it.localId !== localId));
  };

  const handleResetAndClose = () => {
    setPoItems([]);
    setNotes('');
    setAmountPaidNow('0');
    setStatus('Ordered');
    setExpectedDate(getDefaultExpectedDate());
    setItemError('');
    setErrors({});
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};
    if (!selectedSupplier) newErrors.supplier = 'Please select a registered supplier';
    if (poItems.length === 0) newErrors.items = 'Please add at least one item to the Purchase Order';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      const year = new Date().getFullYear();
      const randNum = Math.floor(400 + Math.random() * 599);
      const poId = `PO-${year}-0${randNum}`;
      const billId = `BILL-${year}-0${randNum}`;
      const issueDate = formatDisplayDate(new Date());
      const expectedDelivery = formatDisplayDate(expectedDate);
      const dueDate = computeDueDate(paymentTerms);
      const stepObj = PO_STATUS_OPTIONS.find((s) => s.value === status) || PO_STATUS_OPTIONS[0];
      const step = stepObj.step;

      const formattedItems = poItems.map((it, idx) => {
        const lineSubtotal = it.orderedQty * it.unitRateNum;
        const receivedQty =
          status === 'Fulfilled'
            ? it.orderedQty
            : status === 'Partially Received'
            ? Math.floor(it.orderedQty / 2)
            : 0;
        const pendingQty = Math.max(0, it.orderedQty - receivedQty);
        return {
          id: idx + 1,
          inventoryId: it.inventoryId || null,
          name: it.name,
          sku: it.sku,
          orderedQty: it.orderedQty,
          receivedQty,
          pendingQty,
          unitRate: `Rs. ${it.unitRateNum.toLocaleString()}`,
          subtotal: `Rs. ${lineSubtotal.toLocaleString()}`,
        };
      });

      const timeline = [
        {
          step: 1,
          title: 'PO Issued by Pen Pal Plus',
          time: issueDate,
          desc: `Purchase order issued by ${ownerName}`,
          completed: true,
          current: step === 1,
        },
        {
          step: 2,
          title: 'Supplier Confirmation',
          time: step >= 2 ? 'Confirmed' : 'Pending',
          desc: `${selectedSupplier.name} acknowledges purchase order`,
          completed: step >= 2,
          current: step === 2,
        },
        {
          step: 3,
          title: 'Dispatched & In Transit',
          time: step >= 3 ? 'In transit' : `Est. ${expectedDelivery}`,
          desc: 'Shipment dispatched to Pen Pal Plus Kurunegala',
          completed: step >= 3,
          current: step === 3,
        },
        {
          step: 4,
          title: 'Warehouse Receipt & Verification',
          time: step >= 4 ? 'Fulfilled' : `Est. ${expectedDelivery}`,
          desc: 'Stock verified and checked into store inventory',
          completed: step >= 4,
          current: step === 4,
        },
      ];

      const poData = {
        id: poId,
        supplierId: selectedSupplier.id,
        supplier: selectedSupplier.name,
        issueDate,
        expectedDelivery,
        status,
        statusStep: step,
        totalAmount: `Rs. ${totalAmountNum.toLocaleString()}`,
        numericTotal: totalAmountNum,
        deliveryLocation: 'Pen Pal Plus Store, Kurunegala',
        orderedBy: ownerName,
        notes: notes.trim() || `Standard procurement order for ${selectedSupplier.category || 'supplies'}`,
        items: formattedItems,
        timeline,
      };

      const billData = {
        id: billId,
        supplierId: selectedSupplier.id,
        supplierName: selectedSupplier.name,
        poRef: poId,
        invoiceDate: issueDate,
        dueDate,
        amount: `Rs. ${totalAmountNum.toLocaleString()}`,
        amountPaid: `Rs. ${paidNum.toLocaleString()}`,
        balanceDue: `Rs. ${balanceDueNum.toLocaleString()}`,
        numericAmount: totalAmountNum,
        numericPaid: paidNum,
        numericBalanceDue: balanceDueNum,
        status: derivedBillStatus,
        paymentTerms,
      };

      await onCreate({ poData, billData });
      handleResetAndClose();
    } catch (err) {
      console.error('Failed to create Purchase Order:', err);
      setErrors({ form: 'Failed to save Purchase Order. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-[#131d33] text-white flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#dfa84a]/20 text-[#dfa84a] flex items-center justify-center">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-lg leading-tight">
                Create Purchase Order &amp; Vendor Bill
              </h3>
              <p className="text-[11px] text-slate-300 mt-0.5">
                Automatically creates both the PO and linked supplier bill for the Supplier Portal
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="p-6 space-y-4 overflow-y-auto flex-1">
            {errors.form && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {errors.form}
              </div>
            )}

            {/* Supplier + Delivery Date + Status */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
              <div className="sm:col-span-6 space-y-1.5 text-left">
                <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wide">
                  Supplier <span className="text-red-500">*</span>
                </label>
                <select
                  value={selectedSupplier?.id || ''}
                  onChange={(e) => handleSupplierChange(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#131d33]/20 focus:border-[#131d33]"
                >
                  {suppliers.length === 0 ? (
                    <option value="">No suppliers registered</option>
                  ) : (
                    suppliers.map((sup) => (
                      <option key={sup.id} value={sup.id}>
                        {sup.name} ({sup.category})
                      </option>
                    ))
                  )}
                </select>
                {errors.supplier && <p className="text-xs text-red-600">{errors.supplier}</p>}
              </div>

              <div className="sm:col-span-3">
                <Input
                  id="po-expected-date"
                  label="Expected Delivery"
                  type="date"
                  value={expectedDate}
                  onChange={(e) => setExpectedDate(e.target.value)}
                  required
                />
              </div>

              <div className="sm:col-span-3 space-y-1.5 text-left">
                <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wide">
                  PO Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#131d33]/20 focus:border-[#131d33]"
                >
                  {PO_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.value}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Item Picker */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wide text-slate-700">
                  Purchase Order Items
                </span>
                <div className="inline-flex bg-white border border-slate-200 rounded-lg p-0.5 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => {
                      setEntryMode('inventory');
                      setItemError('');
                    }}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-colors ${
                      entryMode === 'inventory'
                        ? 'bg-[#131d33] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Package className="w-3.5 h-3.5" />
                    <span>From Inventory</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEntryMode('manual');
                      setItemError('');
                    }}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-colors ${
                      entryMode === 'manual'
                        ? 'bg-[#131d33] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <PenLine className="w-3.5 h-3.5" />
                    <span>Manual Item</span>
                  </button>
                </div>
              </div>

              {entryMode === 'inventory' ? (
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                  <div className="sm:col-span-5 space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-600 uppercase">
                      Item (Includes Consumables)
                    </label>
                    <select
                      value={selectedInvItem?.id || ''}
                      onChange={(e) => setSelectedInvId(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#131d33]/20 focus:border-[#131d33]"
                    >
                      {inventoryItems.length === 0 ? (
                        <option value="">No inventory items</option>
                      ) : (
                        inventoryItems.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.title} ({item.category} · Stock: {item.stock})
                          </option>
                        ))
                      )}
                    </select>
                  </div>

                  <div className="sm:col-span-2 space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-600 uppercase">
                      Qty
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={invQty}
                      onChange={(e) => setInvQty(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-800"
                    />
                  </div>

                  <div className="sm:col-span-3 space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-600 uppercase">
                      Unit Cost (Rs.)
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={invUnitCost}
                      onChange={(e) => setInvUnitCost(e.target.value)}
                      placeholder="e.g. 500"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-800"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <button
                      type="button"
                      onClick={handleAddInventoryLine}
                      className="w-full py-2 px-3 bg-[#131d33] hover:bg-[#1e2d4f] text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                  <div className="sm:col-span-4">
                    <Input
                      id="po-manual-name"
                      label="Item Name"
                      placeholder="e.g. Glossy Art Board 300gsm"
                      value={manualName}
                      onChange={(e) => setManualName(e.target.value)}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Input
                      id="po-manual-sku"
                      label="SKU"
                      placeholder="SKU-001"
                      value={manualSku}
                      onChange={(e) => setManualSku(e.target.value)}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Input
                      id="po-manual-qty"
                      label="Qty"
                      type="number"
                      min="1"
                      value={manualQty}
                      onChange={(e) => setManualQty(e.target.value)}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Input
                      id="po-manual-cost"
                      label="Cost (Rs.)"
                      type="number"
                      min="1"
                      placeholder="850"
                      value={manualUnitCost}
                      onChange={(e) => setManualUnitCost(e.target.value)}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <button
                      type="button"
                      onClick={handleAddManualLine}
                      className="w-full py-2.5 px-3 bg-[#131d33] hover:bg-[#1e2d4f] text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  </div>
                </div>
              )}

              {itemError && (
                <div className="flex items-center gap-1.5 text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>{itemError}</span>
                </div>
              )}
            </div>

            {/* PO Line Items List */}
            {poItems.length === 0 ? (
              <div
                className={`rounded-xl border-2 border-dashed p-4 text-center text-xs ${
                  errors.items
                    ? 'border-red-300 bg-red-50/40 text-red-600'
                    : 'border-slate-200 text-slate-400'
                }`}
              >
                {errors.items || 'No items added yet. Select stock items above and click Add.'}
              </div>
            ) : (
              <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100">
                {poItems.map((it) => (
                  <div
                    key={it.localId}
                    className="px-3.5 py-2.5 bg-white flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900 truncate">{it.name}</p>
                      <p className="text-[11px] text-slate-500">
                        {it.sku} · {it.orderedQty} units × Rs. {it.unitRateNum.toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <span className="font-bold text-slate-900">
                        Rs. {(it.orderedQty * it.unitRateNum).toLocaleString()}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveLine(it.localId)}
                        className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Billing & Payment Settings */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-1">
              <div className="space-y-1.5 text-left">
                <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wide">
                  Payment Terms
                </label>
                <select
                  value={paymentTerms}
                  onChange={(e) => setPaymentTerms(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-800"
                >
                  {PAYMENT_TERMS_OPTIONS.map((term) => (
                    <option key={term} value={term}>
                      {term}
                    </option>
                  ))}
                </select>
              </div>

              <Input
                id="po-amount-paid"
                label="Amount Paid Now (Rs.)"
                type="number"
                min="0"
                max={totalAmountNum || undefined}
                value={amountPaidNow}
                onChange={(e) => setAmountPaidNow(e.target.value)}
                placeholder="0 for credit bill"
              />

              <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2 flex flex-col justify-center">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Auto Vendor Bill Status
                </span>
                <div className="flex items-center justify-between mt-1">
                  <span className="text-xs font-bold text-slate-900">{derivedBillStatus}</span>
                  <span className="text-xs font-semibold text-amber-700">
                    Due: Rs. {balanceDueNum.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Notes */}
            <Input
              id="po-notes"
              label="Procurement Notes (Optional)"
              placeholder="e.g. Please deliver latest syllabus editions before Friday"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          {/* Sticky Footer */}
          <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3 flex-shrink-0">
            <div>
              <p className="text-[11px] uppercase font-semibold tracking-wide text-slate-500">
                Total Purchase Order &amp; Bill Value
              </p>
              <p className="text-lg font-bold text-[#131d33]">
                Rs. {totalAmountNum.toLocaleString()}{' '}
                <span className="text-xs font-medium text-slate-500">
                  ({poItems.length} {poItems.length === 1 ? 'line' : 'lines'})
                </span>
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleResetAndClose}
                className="px-4 py-2.5 text-xs font-medium text-slate-600 hover:bg-slate-200/70 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <Button
                type="submit"
                variant="primary"
                disabled={isSubmitting}
                className="w-auto px-5 py-2.5 bg-[#e8a838] hover:bg-[#d89727] text-[#131d33] font-semibold"
              >
                {isSubmitting ? 'Saving...' : 'Create PO & Bill'}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreatePOModal;
