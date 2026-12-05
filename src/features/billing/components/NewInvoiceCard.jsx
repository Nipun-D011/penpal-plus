import React, { useState, useMemo } from 'react';
import { Plus, Trash2, ChevronDown, Check, Package, Sparkles, Printer, ShoppingBag } from 'lucide-react';
import { paymentMethods, quickServiceCatalog } from '../data/mockBillingData';

const parseCurrencyValue = (val) => {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  const cleaned = String(val || '0')
    .replace(/rs\.?/gi, '')
    .replace(/[^0-9.]/g, '');
  return parseFloat(cleaned) || 0;
};

export const NewInvoiceCard = ({
  invoiceData,
  inventoryItems = [],
  customers = [],
  orders = [],
  printJobs = [],
  isEditingDraft = false,
  onCancelDraftEdit,
  isSubmitting = false,
  onUpdateInvoice,
  onSaveAndGenerate,
  onSaveAsDraft,
}) => {
  const customerList = customers || [];
  const [showCatalogDropdown, setShowCatalogDropdown] = useState(false);
  const [catalogTab, setCatalogTab] = useState('inventory'); // 'inventory' | 'services'
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [isEditingDiscount, setIsEditingDiscount] = useState(false);

  // Extract clean customer name for matching unbilled orders & print jobs
  const cleanCustomerName = useMemo(() => {
    return (invoiceData.customerName || '')
      .split(' - ')[0]
      .split(' · ')[0]
      .trim()
      .toLowerCase();
  }, [invoiceData.customerName]);

  // Filter registered customers dropdown as user types
  const filteredCustomerList = useMemo(() => {
    const q = (invoiceData.customerName || '').toLowerCase().trim();
    if (!q) return customerList;
    return customerList.filter(
      (c) =>
        (c.name || '').toLowerCase().includes(q) ||
        (c.phone || '').toLowerCase().includes(q) ||
        `${c.name} - ${c.phone}`.toLowerCase() === q
    );
  }, [customerList, invoiceData.customerName]);

  // Find unbilled orders for the selected/typed customer
  const unbilledOrders = useMemo(() => {
    if (!invoiceData.customerId && cleanCustomerName.length < 2) return [];
    return (orders || []).filter((o) => {
      if (o.invoiced) return false;
      const matchesId = invoiceData.customerId && o.customerId && o.customerId === invoiceData.customerId;
      const matchesName =
        cleanCustomerName &&
        o.customer &&
        o.customer.toLowerCase().trim() === cleanCustomerName;
      return matchesId || matchesName;
    });
  }, [orders, invoiceData.customerId, cleanCustomerName]);

  // Find unbilled print jobs for the selected/typed customer
  const unbilledPrintJobs = useMemo(() => {
    if (!invoiceData.customerId && cleanCustomerName.length < 2) return [];
    return (printJobs || []).filter((j) => {
      if (j.invoiced) return false;
      const matchesId = invoiceData.customerId && j.customerId && j.customerId === invoiceData.customerId;
      const matchesName =
        cleanCustomerName &&
        j.customer &&
        j.customer.toLowerCase().trim() === cleanCustomerName;
      return matchesId || matchesName;
    });
  }, [printJobs, invoiceData.customerId, cleanCustomerName]);

  // Update item field
  const handleItemChange = (index, field, value) => {
    const updatedItems = [...invoiceData.items];
    const item = { ...updatedItems[index] };

    if (field === 'qty') {
      const parsedQty = parseFloat(value) || 0;
      item.qty = value === '' ? '' : parsedQty;
      item.amount = (parseFloat(item.qty) || 0) * (parseFloat(item.rate) || 0);
    } else if (field === 'rate') {
      const parsedRate = parseFloat(value) || 0;
      item.rate = value === '' ? '' : parsedRate;
      item.amount = (parseFloat(item.qty) || 0) * (parseFloat(item.rate) || 0);
    } else {
      item[field] = value;
    }

    updatedItems[index] = item;
    recalculateTotals(updatedItems, invoiceData.discount);
  };

  // Add a new empty line item
  const handleAddEmptyLineItem = () => {
    const newItem = {
      id: `item-${Date.now()}`,
      description: '',
      qty: 1,
      rate: 0,
      amount: 0,
    };
    const updatedItems = [...invoiceData.items, newItem];
    recalculateTotals(updatedItems, invoiceData.discount);
  };

  // Add line item from live inventory (auto-captures inventoryId & rate)
  const handleAddInventoryItem = (invItem) => {
    const rawPrice = String(invItem.unitPrice || '0')
      .replace(/rs\.?/gi, '')
      .replace(/[^0-9.]/g, '');
    const rate = parseFloat(rawPrice) || 0;

    const newItem = {
      id: `item-${Date.now()}`,
      inventoryId: invItem.id,
      description: invItem.title,
      qty: 1,
      rate: rate,
      amount: rate,
      availableStock: invItem.stock,
    };

    let updatedItems;
    if (
      invoiceData.items.length === 1 &&
      (!invoiceData.items[0].description || invoiceData.items[0].description.trim() === '') &&
      (!invoiceData.items[0].rate || invoiceData.items[0].rate === 0)
    ) {
      updatedItems = [newItem];
    } else {
      updatedItems = [...invoiceData.items, newItem];
    }

    recalculateTotals(updatedItems, invoiceData.discount);
    setShowCatalogDropdown(false);
  };

  // Add line item from quick printing service catalog
  const handleAddCatalogItem = (service) => {
    const newItem = {
      id: `item-${Date.now()}`,
      description: service.description,
      qty: service.defaultQty || 1,
      rate: service.defaultRate || 0,
      amount: (service.defaultQty || 1) * (service.defaultRate || 0),
    };

    let updatedItems;
    if (
      invoiceData.items.length === 1 &&
      (!invoiceData.items[0].description || invoiceData.items[0].description.trim() === '') &&
      (!invoiceData.items[0].rate || invoiceData.items[0].rate === 0)
    ) {
      updatedItems = [newItem];
    } else {
      updatedItems = [...invoiceData.items, newItem];
    }

    recalculateTotals(updatedItems, invoiceData.discount);
    setShowCatalogDropdown(false);
  };

  // Helper to append new items cleanly (replaces initial blank row if empty)
  const appendLineItems = (newItems, extraUpdates = {}) => {
    const isSingleBlankRow =
      invoiceData.items.length === 1 &&
      (!invoiceData.items[0].description || invoiceData.items[0].description.trim() === '') &&
      (!invoiceData.items[0].rate || invoiceData.items[0].rate === 0);

    const updatedItems = isSingleBlankRow ? [...newItems] : [...invoiceData.items, ...newItems];
    recalculateTotals(updatedItems, invoiceData.discount, extraUpdates);
  };

  // Add an unbilled Customer Order to this invoice
  const handleAddUnbilledOrder = (order) => {
    const existingIds = invoiceData.linkedOrderIds || [];
    if (existingIds.includes(order.id)) return;

    let orderLines = [];
    if (Array.isArray(order.items) && order.items.length > 0) {
      orderLines = order.items.map((it, idx) => {
        const rate = parseCurrencyValue(it.unitPrice);
        const qty = Number(it.qty) || 1;
        const amount = parseCurrencyValue(it.total) || qty * rate;
        return {
          id: `ord-${order.id}-${idx}-${Date.now()}`,
          inventoryId: it.inventoryId || undefined,
          sourceOrderId: order.id,
          description: `${it.name} (${order.id})`,
          qty,
          rate,
          amount,
        };
      });
    } else {
      const totalVal = parseCurrencyValue(order.numericAmount ?? order.amount);
      orderLines = [
        {
          id: `ord-${order.id}-${Date.now()}`,
          sourceOrderId: order.id,
          description: `Order ${order.id}: ${order.itemsSummary || order.itemsCount || 'Customer Order'}`,
          qty: 1,
          rate: totalVal,
          amount: totalVal,
        },
      ];
    }

    appendLineItems(orderLines, {
      linkedOrderIds: [...existingIds, order.id],
    });
  };

  // Add an unbilled Print Job to this invoice
  const handleAddUnbilledPrintJob = (job) => {
    const existingIds = invoiceData.linkedPrintJobIds || [];
    if (existingIds.includes(job.id)) return;

    const jobAmt = parseCurrencyValue(job.amount);
    const jobLine = {
      id: `job-${job.id}-${Date.now()}`,
      sourcePrintJobId: job.id,
      description: `Print Job ${job.id}: ${job.title}`,
      qty: 1,
      rate: jobAmt,
      amount: jobAmt,
    };

    appendLineItems([jobLine], {
      linkedPrintJobIds: [...existingIds, job.id],
    });
  };

  // Remove a line item
  const handleRemoveItem = (index) => {
    if (invoiceData.items.length <= 1) {
      // Keep at least one line item (cleared)
      const clearedItems = [
        {
          id: `item-${Date.now()}`,
          description: '',
          qty: 1,
          rate: 0,
          amount: 0,
        },
      ];
      recalculateTotals(clearedItems, invoiceData.discount, {
        linkedOrderIds: [],
        linkedPrintJobIds: [],
      });
      return;
    }
    const updatedItems = invoiceData.items.filter((_, idx) => idx !== index);
    const remainingOrderIds = Array.from(
      new Set(updatedItems.map((it) => it.sourceOrderId).filter(Boolean))
    );
    const remainingJobIds = Array.from(
      new Set(updatedItems.map((it) => it.sourcePrintJobId).filter(Boolean))
    );
    recalculateTotals(updatedItems, invoiceData.discount, {
      linkedOrderIds: remainingOrderIds,
      linkedPrintJobIds: remainingJobIds,
    });
  };

  // Recalculate subtotal and total
  const recalculateTotals = (items, discountValue, extraUpdates = {}) => {
    const subtotal = items.reduce(
      (sum, item) => sum + (parseFloat(item.amount) || 0),
      0
    );
    const discount = parseFloat(discountValue) || 0;
    const totalDue = Math.max(0, subtotal - discount);

    onUpdateInvoice({
      ...invoiceData,
      ...extraUpdates,
      items,
      subtotal,
      discount,
      totalDue,
    });
  };

  const handleDiscountChange = (val) => {
    const discount = parseFloat(val) || 0;
    const totalDue = Math.max(0, invoiceData.subtotal - discount);
    onUpdateInvoice({
      ...invoiceData,
      discount,
      totalDue,
    });
  };

  const handleSelectCustomer = (cust) => {
    onUpdateInvoice({
      ...invoiceData,
      customerName: `${cust.name} - ${cust.phone}`,
      customerId: cust.id,
      customerPhone: cust.phone,
    });
    setShowCustomerDropdown(false);
  };

  const formatCurrency = (val) => {
    const num = parseFloat(val) || 0;
    return num.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-6 md:p-7 shadow-sm flex flex-col justify-between">
      <div>
        {/* Card Header */}
        <div className="flex items-center justify-between pb-6 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg md:text-[19px] font-bold text-slate-900 tracking-tight">
              {isEditingDraft ? 'Edit draft invoice' : 'New invoice'}
            </h2>
            {isEditingDraft && (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800 border border-amber-200">
                Draft
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            {isEditingDraft && onCancelDraftEdit && (
              <button
                type="button"
                onClick={onCancelDraftEdit}
                className="text-xs font-medium text-slate-500 hover:text-slate-800 underline"
              >
                New blank invoice
              </button>
            )}
            <span className="text-xs font-semibold text-slate-400 tracking-wider uppercase font-mono">
              {invoiceData.invoiceNumber || 'INV-2026-0001'}
            </span>
          </div>
        </div>

        {/* Form Fields: Customer & Payment Method */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4.5 my-6">
          {/* Customer Input with Auto-Suggest Dropdown */}
          <div className="relative">
            <label className="block text-xs font-medium text-slate-400 italic mb-1.5">
              Customer
            </label>
            <div className="relative">
              <input
                type="text"
                value={invoiceData.customerName}
                onChange={(e) =>
                  onUpdateInvoice({ ...invoiceData, customerName: e.target.value })
                }
                onFocus={() => setShowCustomerDropdown(true)}
                placeholder="Customer name - phone number"
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs md:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#131d33]/15 focus:border-[#131d33] transition-all"
              />
              <button
                type="button"
                onClick={() => setShowCustomerDropdown(!showCustomerDropdown)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>

            {/* Customer Dropdown */}
            {showCustomerDropdown && (
              <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl z-30 max-h-56 overflow-y-auto py-1">
                <div className="px-3 py-1.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                  Select existing customer ({filteredCustomerList.length})
                </div>
                {filteredCustomerList.length === 0 ? (
                  <div className="px-3 py-2.5 text-xs text-slate-400">
                    No matching registered customer — continue typing for walk-in billing.
                  </div>
                ) : (
                  filteredCustomerList.map((cust) => (
                    <button
                      key={cust.id}
                      type="button"
                      onClick={() => handleSelectCustomer(cust)}
                      className="w-full px-3 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 flex items-center justify-between transition-colors"
                    >
                      <div>
                        <span className="font-semibold text-slate-900">{cust.name}</span>
                        <span className="text-slate-400 text-[11px] ml-2">({cust.phone})</span>
                      </div>
                      {invoiceData.customerName?.includes(cust.name) && (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      )}
                    </button>
                  ))
                )}
                <div
                  className="px-3 py-1.5 text-[11px] text-center text-slate-400 hover:text-slate-600 cursor-pointer border-t border-slate-100 bg-slate-50/50"
                  onClick={() => setShowCustomerDropdown(false)}
                >
                  Close list
                </div>
              </div>
            )}
          </div>

          {/* Payment Method Selector */}
          <div>
            <label className="block text-xs font-medium text-slate-400 italic mb-1.5">
              Payment method
            </label>
            <div className="relative">
              <select
                value={invoiceData.paymentMethod}
                onChange={(e) =>
                  onUpdateInvoice({ ...invoiceData, paymentMethod: e.target.value })
                }
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs md:text-sm text-slate-800 appearance-none focus:outline-none focus:ring-2 focus:ring-[#131d33]/15 focus:border-[#131d33] transition-all cursor-pointer"
              >
                {paymentMethods.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
              <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                <ChevronDown className="w-4 h-4" />
              </div>
            </div>
          </div>
        </div>

        {/* Unbilled Orders & Print Jobs Panel for Selected Customer */}
        {(unbilledOrders.length > 0 || unbilledPrintJobs.length > 0) && (
          <div className="mb-6 rounded-xl border border-amber-200/90 bg-amber-50/50 p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-900">
                Unbilled Orders &amp; Print Jobs ({unbilledOrders.length + unbilledPrintJobs.length})
              </span>
              <span className="text-[11px] text-amber-700">
                Click to pull into invoice, or add manual items below
              </span>
            </div>

            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {unbilledOrders.map((ord) => {
                const isAdded = (invoiceData.linkedOrderIds || []).includes(ord.id);
                return (
                  <div
                    key={ord.id}
                    className="flex items-center justify-between gap-3 bg-white border border-amber-200/70 rounded-lg px-3 py-2 text-xs"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <ShoppingBag className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-slate-900">{ord.id}</span>
                          <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-semibold">
                            Order · {ord.status}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {ord.itemsSummary || ord.itemsCount}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 flex-shrink-0">
                      <span className="font-bold text-slate-900">{ord.amount}</span>
                      <button
                        type="button"
                        disabled={isAdded}
                        onClick={() => handleAddUnbilledOrder(ord)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
                          isAdded
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                            : 'bg-[#131d33] hover:bg-[#1f2d4d] text-white'
                        }`}
                      >
                        {isAdded ? (
                          <>
                            <Check className="w-3 h-3" />
                            <span>Added</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3 h-3" />
                            <span>Add</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}

              {unbilledPrintJobs.map((job) => {
                const isAdded = (invoiceData.linkedPrintJobIds || []).includes(job.id);
                return (
                  <div
                    key={job.id}
                    className="flex items-center justify-between gap-3 bg-white border border-amber-200/70 rounded-lg px-3 py-2 text-xs"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Printer className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-slate-900">{job.id}</span>
                          <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-semibold capitalize">
                            Print Job · {job.status}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {job.title}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 flex-shrink-0">
                      <span className="font-bold text-slate-900">{job.amount}</span>
                      <button
                        type="button"
                        disabled={isAdded}
                        onClick={() => handleAddUnbilledPrintJob(job)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
                          isAdded
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                            : 'bg-[#131d33] hover:bg-[#1f2d4d] text-white'
                        }`}
                      >
                        {isAdded ? (
                          <>
                            <Check className="w-3 h-3" />
                            <span>Added</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3 h-3" />
                            <span>Add</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Line Items Table */}
        <div className="mt-8 mb-4">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  <th className="pb-3 pr-4 font-semibold">ITEM / SERVICE</th>
                  <th className="pb-3 px-3 text-right font-semibold w-20">QTY</th>
                  <th className="pb-3 px-3 text-right font-semibold w-24">RATE</th>
                  <th className="pb-3 pl-3 text-right font-semibold w-28">AMOUNT</th>
                  <th className="pb-3 pl-2 w-8"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100/70">
                {invoiceData.items.map((item, index) => (
                  <tr key={item.id || index} className="group hover:bg-slate-50/60 transition-colors">
                    {/* Item Description */}
                    <td className="py-3.5 pr-3">
                      <div className="flex flex-col">
                        <input
                          type="text"
                          value={item.description}
                          onChange={(e) => handleItemChange(index, 'description', e.target.value)}
                          placeholder="Item or service description"
                          className="w-full bg-transparent text-xs md:text-sm text-slate-800 font-medium placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-1 focus:ring-slate-300 rounded px-2 py-1 -mx-2 transition-all"
                        />
                        {item.inventoryId && (
                          <span className="text-[10px] text-emerald-600 font-medium -mt-0.5">
                            Linked to Inventory ({item.availableStock !== undefined ? `${item.availableStock} in stock` : 'Live'})
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Quantity */}
                    <td className="py-3.5 px-3 text-right">
                      <input
                        type="number"
                        min="1"
                        value={item.qty}
                        onChange={(e) => handleItemChange(index, 'qty', e.target.value)}
                        className="w-16 bg-transparent text-right text-xs md:text-sm text-slate-800 font-normal focus:outline-none focus:bg-white focus:ring-1 focus:ring-slate-300 rounded px-1.5 py-1 transition-all"
                      />
                    </td>

                    {/* Unit Rate */}
                    <td className="py-3.5 px-3 text-right">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={item.rate}
                        onChange={(e) => handleItemChange(index, 'rate', e.target.value)}
                        className="w-20 bg-transparent text-right text-xs md:text-sm text-slate-800 font-normal focus:outline-none focus:bg-white focus:ring-1 focus:ring-slate-300 rounded px-1.5 py-1 transition-all"
                      />
                    </td>

                    {/* Calculated Line Amount */}
                    <td className="py-3.5 pl-3 text-right font-medium text-xs md:text-sm text-slate-800 tabular-nums">
                      {formatCurrency(item.amount)}
                    </td>

                    {/* Delete row action */}
                    <td className="py-3.5 pl-2 text-right">
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(index)}
                        title="Remove line item"
                        className="opacity-0 group-hover:opacity-100 p-1 text-slate-300 hover:text-rose-500 rounded transition-opacity"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Add Line Item Action */}
          <div className="relative mt-3 pt-2">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleAddEmptyLineItem}
                className="text-xs font-normal text-slate-400 hover:text-slate-600 transition-colors flex items-center gap-1.5 py-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add line item...</span>
              </button>

              <button
                type="button"
                onClick={() => setShowCatalogDropdown(!showCatalogDropdown)}
                className="text-[11px] font-medium text-blue-600 hover:text-blue-700 hover:underline py-1 transition-colors flex items-center gap-1"
              >
                <span>Choose from catalog</span>
                <ChevronDown className="w-3 h-3" />
              </button>
            </div>

            {/* Catalog Dropdown with Tabs for Inventory Stock & Printing Services */}
            {showCatalogDropdown && (
              <div className="absolute left-0 top-full mt-2 w-88 sm:w-96 bg-white border border-slate-200 rounded-xl shadow-xl z-20 py-2">
                {/* Catalog Tab Toggle */}
                <div className="px-3 pb-2 border-b border-slate-100 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCatalogTab('inventory')}
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-colors ${
                      catalogTab === 'inventory'
                        ? 'bg-[#131d33] text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    <Package className="w-3.5 h-3.5" />
                    <span>Inventory ({inventoryItems.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCatalogTab('services')}
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-colors ${
                      catalogTab === 'services'
                        ? 'bg-[#131d33] text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Printing Services</span>
                  </button>
                </div>

                {/* Tab 1: Live Inventory Items */}
                {catalogTab === 'inventory' && (
                  <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
                    {inventoryItems.length === 0 ? (
                      <div className="p-4 text-center text-xs text-slate-400">
                        No inventory items found.
                      </div>
                    ) : (
                      inventoryItems.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleAddInventoryItem(item)}
                          className="w-full px-3.5 py-2.5 text-left hover:bg-slate-50 flex items-center justify-between text-xs transition-colors"
                        >
                          <div className="min-w-0 pr-2">
                            <p className="text-slate-800 font-medium truncate">{item.title}</p>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-[10px] text-slate-400">{item.code}</span>
                              <span
                                className={`text-[10px] font-semibold px-1.5 py-0.2 rounded ${
                                  item.stock > 0
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-rose-50 text-rose-700'
                                }`}
                              >
                                Stock: {item.stock}
                              </span>
                            </div>
                          </div>
                          <span className="text-slate-900 font-bold whitespace-nowrap">
                            {item.unitPrice || 'Rs. 0'}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                )}

                {/* Tab 2: Quick Service Catalog */}
                {catalogTab === 'services' && (
                  <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
                    {quickServiceCatalog.map((service, sIdx) => (
                      <button
                        key={sIdx}
                        type="button"
                        onClick={() => handleAddCatalogItem(service)}
                        className="w-full px-3.5 py-2 text-left hover:bg-slate-50 flex items-center justify-between text-xs transition-colors"
                      >
                        <span className="text-slate-800 font-medium">{service.description}</span>
                        <span className="text-slate-600 font-semibold ml-2">
                          Rs. {service.defaultRate.toFixed(2)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                <div
                  className="px-3 py-1.5 text-[11px] text-center text-slate-400 hover:text-slate-600 cursor-pointer border-t border-slate-100 bg-slate-50/50"
                  onClick={() => setShowCatalogDropdown(false)}
                >
                  Close catalog
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Calculation Section: Subtotal & Discount */}
        <div className="border-t border-slate-100 pt-5 space-y-2.5">
          {/* Subtotal */}
          <div className="flex items-center justify-between text-xs md:text-sm">
            <span className="text-slate-500">Subtotal</span>
            <span className="font-semibold text-slate-700 tabular-nums">
              Rs. {formatCurrency(invoiceData.subtotal)}
            </span>
          </div>

          {/* Discount */}
          <div className="flex items-center justify-between text-xs md:text-sm">
            <span className="text-slate-500 flex items-center gap-1.5">
              <span>Discount</span>
              {!isEditingDiscount ? (
                <button
                  type="button"
                  onClick={() => setIsEditingDiscount(true)}
                  className="text-[10px] text-blue-600 hover:underline"
                >
                  (edit)
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsEditingDiscount(false)}
                  className="text-[10px] text-emerald-600 font-medium"
                >
                  done
                </button>
              )}
            </span>

            {isEditingDiscount ? (
              <div className="flex items-center gap-1">
                <span className="text-xs text-slate-400">Rs.</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={invoiceData.discount}
                  onChange={(e) => handleDiscountChange(e.target.value)}
                  className="w-20 px-2 py-0.5 border border-slate-300 rounded text-xs text-right focus:outline-none focus:ring-1 focus:ring-slate-400"
                  autoFocus
                />
              </div>
            ) : (
              <span className="font-normal text-slate-500 tabular-nums">
                – Rs. {formatCurrency(invoiceData.discount)}
              </span>
            )}
          </div>
        </div>

        {/* Total Due */}
        <div className="border-t border-slate-100 mt-5 pt-4 flex items-center justify-between">
          <span className="text-base md:text-lg font-bold text-slate-900">
            Total due
          </span>
          <span className="text-base md:text-lg font-bold text-slate-900 tabular-nums">
            Rs. {formatCurrency(invoiceData.totalDue)}
          </span>
        </div>
      </div>

      {/* Action Buttons: Save & generate invoice | Save as draft */}
      <div className="mt-8 flex flex-col sm:flex-row items-center gap-3.5">
        <button
          type="button"
          disabled={isSubmitting}
          onClick={onSaveAndGenerate}
          className="w-full sm:w-auto flex-1 bg-[#131d33] hover:bg-[#1a2642] disabled:opacity-60 text-white font-semibold text-xs md:text-sm py-3 px-6 rounded-xl shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#131d33]/40 text-center"
        >
          {isSubmitting ? 'Saving to Firestore...' : 'Save & generate invoice'}
        </button>

        <button
          type="button"
          disabled={isSubmitting}
          onClick={onSaveAsDraft}
          className="w-full sm:w-auto flex-1 bg-white hover:bg-slate-50 disabled:opacity-60 border border-slate-200 text-slate-700 font-semibold text-xs md:text-sm py-3 px-6 rounded-xl shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-slate-200 text-center"
        >
          Save as draft
        </button>
      </div>
    </div>
  );
};

export default NewInvoiceCard;
