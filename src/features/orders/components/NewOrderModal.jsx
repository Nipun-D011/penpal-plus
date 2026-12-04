import { useState, useMemo, useEffect } from 'react';
import { X, Plus, Trash2, Package, PenLine, AlertCircle } from 'lucide-react';
import Input from '../../../components/common/Input';
import Button from '../../../components/common/Button';
import CustomerCombobox from '../../../components/common/CustomerCombobox';
import { subscribeToInventory } from '../../../services/inventoryService';

const ALLOWED_ORDER_CATEGORIES = [
  'Stationery',
  'Reference',
  'Novels',
  'School books',
];

const parseUnitPrice = (price) => {
  if (typeof price === 'number') return Number.isFinite(price) ? price : 0;
  const cleaned = String(price || '0')
    .replace(/rs\.?/gi, '')
    .replace(/[^0-9.]/g, '');
  return parseFloat(cleaned) || 0;
};

export const NewOrderModal = ({
  isOpen,
  onClose,
  onAdd,
  customers = [],
  inventoryItems = [],
}) => {
  const [liveInventory, setLiveInventory] = useState([]);
  const [customer, setCustomer] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [status, setStatus] = useState('New');

  // Ensure inventory is always subscribed live when modal is open
  useEffect(() => {
    if (!isOpen) return;
    if (inventoryItems && inventoryItems.length > 0) {
      setLiveInventory(inventoryItems);
      return;
    }
    const unsub = subscribeToInventory(
      (items) => setLiveInventory(items || []),
      (err) => console.error('Modal inventory subscription error:', err)
    );
    return () => unsub();
  }, [isOpen, inventoryItems]);

  const effectiveInventory =
    inventoryItems && inventoryItems.length > 0 ? inventoryItems : liveInventory;

  // Item entry mode: 'inventory' | 'manual'
  const [entryMode, setEntryMode] = useState('inventory');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [selectedInventoryId, setSelectedInventoryId] = useState('');
  const [inventoryQty, setInventoryQty] = useState('1');

  // Manual item inputs
  const [manualName, setManualName] = useState('');
  const [manualQty, setManualQty] = useState('1');
  const [manualPrice, setManualPrice] = useState('');

  // Added order line items
  const [orderItems, setOrderItems] = useState([]);
  const [itemError, setItemError] = useState('');
  const [errors, setErrors] = useState({});

  // Exclude Consumables strictly; allow all retail categories (Stationery, Reference, Novels, School books, etc.)
  const sellableInventory = useMemo(() => {
    return (effectiveInventory || []).filter((item) => {
      const cat = (item.category || '').toLowerCase().trim();
      return !cat.includes('consumable');
    });
  }, [effectiveInventory]);

  const filteredInventory = useMemo(() => {
    if (categoryFilter === 'All') return sellableInventory;
    const target = categoryFilter.toLowerCase().trim();
    return sellableInventory.filter((item) => {
      const cat = (item.category || '').toLowerCase().trim();
      return cat === target || cat.includes(target);
    });
  }, [sellableInventory, categoryFilter]);

  const selectedInvItem = useMemo(() => {
    return (
      filteredInventory.find((i) => i.id === selectedInventoryId) ||
      filteredInventory[0] ||
      null
    );
  }, [filteredInventory, selectedInventoryId]);

  const totalUnitsCount = useMemo(() => {
    return orderItems.reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
  }, [orderItems]);

  const totalAmountNum = useMemo(() => {
    return orderItems.reduce(
      (sum, item) => sum + (Number(item.qty) || 0) * (Number(item.unitPrice) || 0),
      0
    );
  }, [orderItems]);

  if (!isOpen) return null;

  const handleAddInventoryItem = () => {
    setItemError('');
    if (!selectedInvItem) {
      setItemError('No sellable inventory items available in this category.');
      return;
    }

    const qty = parseInt(inventoryQty, 10);
    if (!qty || qty <= 0) {
      setItemError('Quantity must be at least 1.');
      return;
    }

    const availableStock = Number(selectedInvItem.stock) || 0;
    const existingItem = orderItems.find((it) => it.inventoryId === selectedInvItem.id);
    const combinedQty = (existingItem ? existingItem.qty : 0) + qty;

    if (availableStock <= 0) {
      setItemError(`${selectedInvItem.title} is currently out of stock.`);
      return;
    }
    if (combinedQty > availableStock) {
      setItemError(
        `Only ${availableStock} unit(s) of ${selectedInvItem.title} available in stock.`
      );
      return;
    }

    const unitPrice = parseUnitPrice(selectedInvItem.unitPrice);

    if (existingItem) {
      setOrderItems((prev) =>
        prev.map((it) =>
          it.inventoryId === selectedInvItem.id
            ? {
                ...it,
                qty: combinedQty,
                total: combinedQty * unitPrice,
              }
            : it
        )
      );
    } else {
      setOrderItems((prev) => [
        ...prev,
        {
          id: `line-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          inventoryId: selectedInvItem.id,
          name: selectedInvItem.title,
          category: selectedInvItem.category,
          qty,
          unitPrice,
          total: qty * unitPrice,
          maxStock: availableStock,
          isManual: false,
        },
      ]);
    }

    setInventoryQty('1');
    if (errors.items) setErrors((prev) => ({ ...prev, items: undefined }));
  };

  const handleAddManualItem = () => {
    setItemError('');
    const cleanName = manualName.trim();
    const qty = parseInt(manualQty, 10);
    const price = parseUnitPrice(manualPrice);

    if (!cleanName) {
      setItemError('Please enter a custom item name.');
      return;
    }
    if (!qty || qty <= 0) {
      setItemError('Quantity must be at least 1.');
      return;
    }
    if (!price || price <= 0) {
      setItemError('Please enter a valid unit price (Rs.).');
      return;
    }

    setOrderItems((prev) => [
      ...prev,
      {
        id: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        inventoryId: null,
        name: cleanName,
        category: 'Custom',
        qty,
        unitPrice: price,
        total: qty * price,
        isManual: true,
      },
    ]);

    setManualName('');
    setManualQty('1');
    setManualPrice('');
    if (errors.items) setErrors((prev) => ({ ...prev, items: undefined }));
  };

  const handleUpdateLineQty = (lineId, nextQtyRaw) => {
    const qty = Math.max(1, parseInt(nextQtyRaw, 10) || 1);
    setOrderItems((prev) =>
      prev.map((it) => {
        if (it.id !== lineId) return it;
        const clampedQty = it.maxStock ? Math.min(qty, it.maxStock) : qty;
        return {
          ...it,
          qty: clampedQty,
          total: clampedQty * it.unitPrice,
        };
      })
    );
  };

  const handleRemoveLineItem = (lineId) => {
    setOrderItems((prev) => prev.filter((it) => it.id !== lineId));
  };

  const handleResetAndClose = () => {
    setCustomer('');
    setCustomerId('');
    setStatus('New');
    setOrderItems([]);
    setCategoryFilter('All');
    setSelectedInventoryId('');
    setInventoryQty('1');
    setManualName('');
    setManualQty('1');
    setManualPrice('');
    setItemError('');
    setErrors({});
    onClose();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const newErrors = {};

    if (!customer.trim()) newErrors.customer = 'Customer name is required';
    if (orderItems.length === 0) {
      newErrors.items = 'Please add at least one item to the order';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const randomOrderNum = Math.floor(513 + Math.random() * 500);
    const orderId = `ORD-0${randomOrderNum}`;
    const today = new Date().toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    const formattedAmount = `Rs. ${totalAmountNum.toLocaleString()}`;
    const summaryText = orderItems.map((it) => `${it.name} × ${it.qty}`).join(', ');

    let statusStep = 1;
    if (status === 'Processing') statusStep = 2;
    if (status === 'Ready') statusStep = 3;
    if (status === 'Delivered') statusStep = 4;

    const newOrder = {
      id: orderId,
      customer: customer.trim(),
      ...(customerId ? { customerId } : {}),
      itemsCount: `${totalUnitsCount} ${totalUnitsCount === 1 ? 'item' : 'items'}`,
      orderDate: today,
      placedInfo: `Placed ${today} · ${customer.trim()} · ${totalUnitsCount} ${
        totalUnitsCount === 1 ? 'item' : 'items'
      } · ${formattedAmount}`,
      status,
      statusStep,
      amount: formattedAmount,
      numericAmount: totalAmountNum,
      itemsSummary: summaryText,
      items: orderItems.map((it, idx) => ({
        id: idx + 1,
        inventoryId: it.inventoryId,
        name: it.name,
        category: it.category,
        qty: it.qty,
        unitPrice: `Rs. ${it.unitPrice.toLocaleString()}`,
        total: `Rs. ${it.total.toLocaleString()}`,
      })),
    };

    onAdd(newOrder);
    handleResetAndClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 flex-shrink-0">
          <div>
            <h3 className="font-serif font-bold text-xl text-slate-900">
              Create new customer order
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Select retail books/stationery from inventory or add a custom item — total calculates automatically
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="p-6 space-y-4 overflow-y-auto flex-1">
            {/* Customer + Status Row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <CustomerCombobox
                  id="order-customer"
                  label="Customer Name / Organization"
                  placeholder="Select registered customer or type new name..."
                  customers={customers}
                  value={customer}
                  selectedCustomerId={customerId}
                  onChange={({ name, customerId: selectedId }) => {
                    setCustomer(name);
                    setCustomerId(selectedId);
                    if (errors.customer) {
                      setErrors((prev) => ({ ...prev, customer: undefined }));
                    }
                  }}
                  error={errors.customer}
                  required
                />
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
                  <option value="New">New</option>
                  <option value="Processing">Processing</option>
                  <option value="Ready">Ready</option>
                  <option value="Delivered">Delivered</option>
                </select>
              </div>
            </div>

            {/* Item Picker Card */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wide text-slate-700">
                  Add Order Items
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
                <div className="space-y-3">
                  {/* Category Filter Pills (Consumables excluded) */}
                  <div className="flex flex-wrap gap-1.5">
                    {['All', ...ALLOWED_ORDER_CATEGORIES].map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          setCategoryFilter(cat);
                          setSelectedInventoryId('');
                          setItemError('');
                        }}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                          categoryFilter === cat
                            ? 'bg-[#dfa84a] text-[#131d33] border-[#dfa84a]'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  {/* Inventory Item Dropdown + Qty + Add Button */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                    <div className="sm:col-span-7 space-y-1">
                      <label className="block text-[11px] font-semibold text-slate-600 uppercase">
                        Select Item (Retail Stock Only)
                      </label>
                      <select
                        value={selectedInvItem?.id || ''}
                        onChange={(e) => {
                          setSelectedInventoryId(e.target.value);
                          setItemError('');
                        }}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#131d33]/20 focus:border-[#131d33]"
                      >
                        {filteredInventory.length === 0 ? (
                          <option value="">No items in this category</option>
                        ) : (
                          filteredInventory.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.title || item.name || item.id} — {item.unitPrice || 'Rs. 0'} (Stock: {item.stock ?? 0})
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
                        max={selectedInvItem?.stock || undefined}
                        value={inventoryQty}
                        onChange={(e) => setInventoryQty(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#131d33]/20 focus:border-[#131d33]"
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <button
                        type="button"
                        onClick={handleAddInventoryItem}
                        className="w-full py-2 px-3 bg-[#131d33] hover:bg-[#1e2d4f] text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Item</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                  <div className="sm:col-span-5">
                    <Input
                      id="manual-item-name"
                      label="Custom Item Name"
                      placeholder="e.g. Custom Book Cover Set"
                      value={manualName}
                      onChange={(e) => setManualName(e.target.value)}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Input
                      id="manual-item-qty"
                      label="Qty"
                      type="number"
                      min="1"
                      value={manualQty}
                      onChange={(e) => setManualQty(e.target.value)}
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <Input
                      id="manual-item-price"
                      label="Unit Price (Rs.)"
                      type="number"
                      min="0"
                      placeholder="e.g. 450"
                      value={manualPrice}
                      onChange={(e) => setManualPrice(e.target.value)}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <button
                      type="button"
                      onClick={handleAddManualItem}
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

            {/* Added Order Items Table */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-800 uppercase tracking-wide">
                  Order Items ({totalUnitsCount} {totalUnitsCount === 1 ? 'unit' : 'units'})
                </label>
                {orderItems.length > 0 && (
                  <span className="text-xs font-bold text-[#131d33]">
                    Total: Rs. {totalAmountNum.toLocaleString()}
                  </span>
                )}
              </div>

              {orderItems.length === 0 ? (
                <div
                  className={`rounded-xl border-2 border-dashed p-5 text-center text-xs ${
                    errors.items
                      ? 'border-red-300 bg-red-50/40 text-red-600'
                      : 'border-slate-200 text-slate-400'
                  }`}
                >
                  {errors.items ||
                    'No items added yet. Choose items from Stationery, Reference, Novels, or School books, or add a manual item above.'}
                </div>
              ) : (
                <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100">
                  {orderItems.map((it) => (
                    <div
                      key={it.id}
                      className="px-3.5 py-2.5 bg-white flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-slate-900 truncate">{it.name}</p>
                        <p className="text-[11px] text-slate-500">
                          {it.category} · Rs. {it.unitPrice.toLocaleString()} each
                        </p>
                      </div>

                      <div className="flex items-center gap-2.5 flex-shrink-0">
                        <input
                          type="number"
                          min="1"
                          max={it.maxStock || undefined}
                          value={it.qty}
                          onChange={(e) => handleUpdateLineQty(it.id, e.target.value)}
                          className="w-16 px-2 py-1 border border-slate-200 rounded-md text-center font-semibold text-slate-800"
                          aria-label={`Quantity for ${it.name}`}
                        />
                        <span className="w-24 text-right font-bold text-slate-900">
                          Rs. {it.total.toLocaleString()}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveLineItem(it.id)}
                          className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                          aria-label={`Remove ${it.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Sticky Footer with Live Calculated Totals */}
          <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3 flex-shrink-0">
            <div>
              <p className="text-[11px] uppercase font-semibold tracking-wide text-slate-500">
                Auto-Calculated Order Total
              </p>
              <p className="text-lg font-bold text-[#131d33]">
                Rs. {totalAmountNum.toLocaleString()}{' '}
                <span className="text-xs font-medium text-slate-500">
                  ({totalUnitsCount} {totalUnitsCount === 1 ? 'item' : 'items'})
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
                className="w-auto px-5 py-2.5 bg-[#e8a838] hover:bg-[#d89727] text-[#131d33] font-semibold"
              >
                Create Order
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default NewOrderModal;
