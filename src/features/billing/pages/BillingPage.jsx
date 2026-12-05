import React, { useState, useEffect, useRef } from 'react';
import { Printer, CheckCircle2 } from 'lucide-react';
import DashboardLayout from '../../../components/layout/DashboardLayout';
import NewInvoiceCard from '../components/NewInvoiceCard';
import RecentInvoicesList from '../components/RecentInvoicesList';
import ReceiptModal from '../components/ReceiptModal';
import ViewAllInvoicesModal from '../components/ViewAllInvoicesModal';
import {
  subscribeToInvoices,
  createInvoice,
  generateNextInvoiceNumber,
} from '../../../services/billingService';
import { subscribeToInventory } from '../../../services/inventoryService';
import { subscribeToCustomers } from '../../../services/customerService';
import { subscribeToOrders } from '../../../services/orderService';
import { subscribeToPrintJobs } from '../../../services/printJobService';

const createEmptyInvoiceForm = (invoiceNumber = 'INV-2026-0001') => ({
  invoiceNumber,
  customerName: '',
  customerId: '',
  customerPhone: '',
  paymentMethod: 'Cash',
  linkedOrderIds: [],
  linkedPrintJobIds: [],
  items: [
    {
      id: `item-${Date.now()}`,
      description: '',
      qty: 1,
      rate: 0,
      amount: 0,
    },
  ],
  subtotal: 0,
  discount: 0,
  totalDue: 0,
});

export const BillingPage = () => {
  const [invoices, setInvoices] = useState([]);
  const [inventoryItems, setInventoryItems] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [printJobs, setPrintJobs] = useState([]);
  const [invoiceForm, setInvoiceForm] = useState(() => createEmptyInvoiceForm());
  const [editingDraftId, setEditingDraftId] = useState(null);
  const editingDraftRef = useRef(null);
  const [activeReceipt, setActiveReceipt] = useState(null);
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);
  const [isViewAllOpen, setIsViewAllOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    editingDraftRef.current = editingDraftId;
  }, [editingDraftId]);

  // Subscribe to live invoices from Cloud Firestore
  useEffect(() => {
    setLoading(true);
    const unsubscribe = subscribeToInvoices(
      (liveInvoices) => {
        const list = liveInvoices || [];
        setInvoices(list);
        // Do not overwrite the invoice number while editing an existing draft
        if (!editingDraftRef.current) {
          setInvoiceForm((prev) => ({
            ...prev,
            invoiceNumber: generateNextInvoiceNumber(list),
          }));
        }
        setLoading(false);
      },
      (error) => {
        console.error('Error listening to live invoices:', error);
        setInvoices([]);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // Subscribe to live inventory items so they can be billed and stocks shown
  useEffect(() => {
    const unsubscribe = subscribeToInventory(
      (items) => {
        setInventoryItems(items || []);
      },
      (error) => {
        console.error('Error listening to inventory items for billing:', error);
      }
    );

    return () => unsubscribe();
  }, []);

  // Subscribe to live customers, orders, and print jobs for billing
  useEffect(() => {
    const unsubCustomers = subscribeToCustomers(
      (custs) => {
        setCustomers(custs || []);
      },
      (error) => {
        console.error('Error listening to customers for billing:', error);
      }
    );

    const unsubOrders = subscribeToOrders(
      (liveOrders) => {
        setOrders(liveOrders || []);
      },
      (error) => {
        console.error('Error listening to orders for billing:', error);
      }
    );

    const unsubJobs = subscribeToPrintJobs(
      (liveJobs) => {
        setPrintJobs(liveJobs || []);
      },
      (error) => {
        console.error('Error listening to print jobs for billing:', error);
      }
    );

    return () => {
      unsubCustomers();
      unsubOrders();
      unsubJobs();
    };
  }, []);

  // Helper to show temporary notification
  const showToast = (message) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  // Header action: "Print last receipt"
  const handlePrintLastReceipt = () => {
    const lastInvoice = invoices[0] || invoiceForm;
    setActiveReceipt(lastInvoice);
    setIsReceiptOpen(true);
  };

  // Click on a recent invoice: reopen Pending/Draft for editing, or preview Paid receipt
  const handleSelectRecentInvoice = (inv) => {
    const isPendingDraft =
      inv.isDraft ||
      inv.status?.toLowerCase() === 'pending' ||
      inv.status?.toLowerCase() === 'draft';

    if (isPendingDraft) {
      const draftId = inv.invoiceNumber || inv.id;
      const loadedItems =
        Array.isArray(inv.items) && inv.items.length > 0
          ? inv.items
          : [
              {
                id: `item-${Date.now()}`,
                description: '',
                qty: 1,
                rate: 0,
                amount: 0,
              },
            ];

      setEditingDraftId(draftId);
      setInvoiceForm({
        invoiceNumber: draftId,
        customerName: inv.customerName || inv.customer || '',
        customerId: inv.customerId || '',
        customerPhone: inv.customerPhone || '',
        paymentMethod: inv.paymentMethod || 'Cash',
        linkedOrderIds: inv.linkedOrderIds || [],
        linkedPrintJobIds: inv.linkedPrintJobIds || [],
        items: loadedItems,
        subtotal: Number(inv.subtotal) || Number(inv.numericAmount) || 0,
        discount: Number(inv.discount) || 0,
        totalDue: Number(inv.totalDue) || Number(inv.numericAmount) || 0,
      });
      showToast(`Loaded draft ${draftId}. Click "Save & generate invoice" to finalize as Paid.`);
      return;
    }

    setActiveReceipt(inv);
    setIsReceiptOpen(true);
  };

  // Cancel editing a draft and return to a blank new invoice
  const handleCancelDraftEdit = () => {
    setEditingDraftId(null);
    setInvoiceForm(createEmptyInvoiceForm(generateNextInvoiceNumber(invoices)));
  };

  // Save & Generate Invoice (persists to Firestore and deducts inventory)
  const handleSaveAndGenerate = async () => {
    // Validate items
    const validItems = invoiceForm.items.filter(
      (item) => item.description?.trim() !== '' && (parseFloat(item.amount) > 0 || parseFloat(item.rate) > 0)
    );

    if (validItems.length === 0) {
      showToast('Please add at least one line item or service before generating.');
      return;
    }

    setIsSubmitting(true);
    try {
      const rawCustomer = invoiceForm.customerName || 'General Customer';
      const cleanCustomer = rawCustomer.split(' - ')[0].split(' · ')[0];
      const initials =
        cleanCustomer
          .split(' ')
          .map((n) => n[0])
          .join('')
          .substring(0, 2)
          .toUpperCase() || 'PP';

      const now = new Date();
      const fullDate = `${now.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })} · ${now.toLocaleTimeString('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
      })}`;

      const newInvoiceRecord = {
        invoiceNumber: invoiceForm.invoiceNumber,
        customer: cleanCustomer,
        customerId: invoiceForm.customerId || '',
        customerName: rawCustomer,
        customerPhone: invoiceForm.customerPhone || '',
        initials: initials,
        avatarBg: 'bg-[#15803d]',
        date: 'Today',
        fullDate: fullDate,
        amount: `Rs. ${invoiceForm.totalDue.toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`,
        numericAmount: invoiceForm.totalDue,
        status: 'Paid',
        statusVariant: 'paid',
        isDraft: false,
        paymentMethod: invoiceForm.paymentMethod || 'Cash',
        linkedOrderIds: invoiceForm.linkedOrderIds || [],
        linkedPrintJobIds: invoiceForm.linkedPrintJobIds || [],
        items: validItems,
        subtotal: invoiceForm.subtotal,
        discount: invoiceForm.discount,
        totalDue: invoiceForm.totalDue,
      };

      // Save to Cloud Firestore & deduct inventory (updates draft in-place if editing a draft)
      const created = await createInvoice(newInvoiceRecord);

      // Open receipt modal for preview / printing
      setActiveReceipt(created);
      setIsReceiptOpen(true);
      showToast(
        editingDraftId
          ? `Draft ${invoiceForm.invoiceNumber} finalized as Paid & stock deducted!`
          : `Invoice ${invoiceForm.invoiceNumber} saved & stock deducted!`
      );

      // Clear draft edit mode and prepare next invoice form
      setEditingDraftId(null);
      const nextInvNumber = generateNextInvoiceNumber([...invoices, created]);
      setInvoiceForm(createEmptyInvoiceForm(nextInvNumber));
    } catch (error) {
      console.error('Error saving invoice:', error);
      showToast('Error saving invoice. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Save as Draft (does not deduct stock; resets form cleanly to prevent duplicates)
  const handleSaveAsDraft = async () => {
    const validItems = invoiceForm.items.filter((i) => i.description?.trim() !== '');
    if (validItems.length === 0 && !invoiceForm.customerName?.trim()) {
      showToast('Enter a customer or at least one line item before saving a draft.');
      return;
    }

    setIsSubmitting(true);
    try {
      const rawCustomer = invoiceForm.customerName || 'General Customer';
      const cleanCustomer = rawCustomer.split(' - ')[0].split(' · ')[0];
      const initials =
        cleanCustomer
          .split(' ')
          .map((n) => n[0])
          .join('')
          .substring(0, 2)
          .toUpperCase() || 'PP';

      const now = new Date();
      const fullDate = `${now.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })} · ${now.toLocaleTimeString('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
      })}`;

      const draftRecord = {
        invoiceNumber: invoiceForm.invoiceNumber,
        customer: cleanCustomer,
        customerId: invoiceForm.customerId || '',
        customerName: rawCustomer,
        customerPhone: invoiceForm.customerPhone || '',
        initials: initials,
        avatarBg: 'bg-[#64748b]',
        date: 'Today',
        fullDate: fullDate,
        amount: `Rs. ${invoiceForm.totalDue.toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`,
        numericAmount: invoiceForm.totalDue,
        status: 'Pending',
        statusVariant: 'pending',
        paymentMethod: invoiceForm.paymentMethod || 'Cash',
        linkedOrderIds: invoiceForm.linkedOrderIds || [],
        linkedPrintJobIds: invoiceForm.linkedPrintJobIds || [],
        items: validItems,
        subtotal: invoiceForm.subtotal,
        discount: invoiceForm.discount,
        totalDue: invoiceForm.totalDue,
        isDraft: true,
      };

      const created = await createInvoice(draftRecord);
      showToast(
        editingDraftId
          ? `Draft ${invoiceForm.invoiceNumber} updated.`
          : `Invoice ${invoiceForm.invoiceNumber} saved as draft.`
      );

      setEditingDraftId(null);
      const nextInvNumber = generateNextInvoiceNumber([...invoices, created]);
      setInvoiceForm(createEmptyInvoiceForm(nextInvNumber));
    } catch (error) {
      console.error('Error saving draft:', error);
      showToast('Error saving draft invoice.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const headerActions = (
    <button
      type="button"
      onClick={handlePrintLastReceipt}
      className="bg-white hover:bg-slate-50 border border-slate-200/90 text-slate-800 text-xs md:text-sm font-medium px-4 py-2.5 rounded-xl flex items-center gap-2 shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-slate-300"
    >
      <Printer className="w-4 h-4 text-slate-700" />
      <span>Print last receipt</span>
    </button>
  );

  return (
    <DashboardLayout
      title="Billing & invoices"
      subtitle="Generate a digital invoice and printable receipt"
      headerActions={headerActions}
    >
      {/* Toast notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#131d33] text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 text-xs md:text-sm animate-in fade-in slide-in-from-bottom-2 duration-200 border border-slate-700">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: New invoice Card (60% on desktop) */}
        <div className="lg:col-span-7 xl:col-span-7">
          <NewInvoiceCard
            invoiceData={invoiceForm}
            inventoryItems={inventoryItems}
            customers={customers}
            orders={orders}
            printJobs={printJobs}
            isEditingDraft={!!editingDraftId}
            onCancelDraftEdit={handleCancelDraftEdit}
            isSubmitting={isSubmitting}
            onUpdateInvoice={setInvoiceForm}
            onSaveAndGenerate={handleSaveAndGenerate}
            onSaveAsDraft={handleSaveAsDraft}
          />
        </div>

        {/* Right Column: Recent invoices Card (40% on desktop) */}
        <div className="lg:col-span-5 xl:col-span-5">
          <RecentInvoicesList
            invoices={invoices}
            loading={loading}
            onSelectInvoice={handleSelectRecentInvoice}
            onViewAll={() => setIsViewAllOpen(true)}
          />
        </div>
      </div>

      {/* Printable Receipt Modal */}
      <ReceiptModal
        isOpen={isReceiptOpen}
        onClose={() => setIsReceiptOpen(false)}
        invoice={activeReceipt}
      />

      {/* View All Invoices Ledger Modal */}
      <ViewAllInvoicesModal
        isOpen={isViewAllOpen}
        onClose={() => setIsViewAllOpen(false)}
        invoices={invoices}
        onSelectInvoice={handleSelectRecentInvoice}
      />
    </DashboardLayout>
  );
};

export default BillingPage;
