import { useState, useEffect, useMemo } from 'react';
import SupplierHeader from '../components/SupplierHeader';
import SupplierKpiCards from '../components/SupplierKpiCards';
import SupplierPOTable from '../components/SupplierPOTable';
import PODetailModal from '../components/PODetailModal';
import SupplierBillsLedger from '../components/SupplierBillsLedger';
import SupplierReorderAlerts from '../components/SupplierReorderAlerts';
import { subscribeToSuppliers } from '../../../services/supplierService';
import { subscribeToInventory } from '../../../services/inventoryService';
import {
  subscribeToPurchaseOrders,
  updatePurchaseOrderStatus,
  subscribeToSupplierBills,
  subscribeToRestockQuotations,
  createRestockQuotation,
} from '../../../services/portalService';
import { useAuth } from '../../../context/AuthContext';
import {
  Building2,
  Phone,
  Mail,
  MapPin,
  CreditCard,
  Truck,
} from 'lucide-react';

const EMPTY_SUPPLIER_PROFILE = {
  id: 'none',
  name: 'No Supplier Profile',
  category: '-',
  contactPerson: '-',
  phone: '-',
  email: '',
  address: '-',
  paymentTerms: '-',
  totalOrdersCount: 0,
  totalBilledAmount: 'Rs. 0',
  totalOutstanding: 'Rs. 0',
  avatarInitials: 'SP',
  avatarBg: 'bg-blue-700',
};

export const SupplierPortalPage = () => {
  const { user } = useAuth();
  const [suppliersList, setSuppliersList] = useState([]);
  const [activeTab, setActiveTab] = useState('orders'); // 'orders', 'bills', 'alerts', 'profile'
  const [selectedPOId, setSelectedPOId] = useState(null);
  const [poModalOpen, setPOModalOpen] = useState(false);
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [supplierBills, setSupplierBills] = useState([]);
  const [liveInventory, setLiveInventory] = useState([]);
  const [restockQuotations, setRestockQuotations] = useState([]);

  // Synthesize supplier profile for authenticated user
  const currentAuthSupplier = useMemo(() => {
    if (!user) return null;
    const name = user.businessName || user.name || user.fullName || 'Supplier';
    const nameParts = name.trim().split(' ').filter(Boolean);
    const initials =
      nameParts.length > 1
        ? `${nameParts[0][0]}${nameParts[1][0]}`.toUpperCase()
        : name.slice(0, 2).toUpperCase();

    return {
      id: `sup-${user.uid?.slice(0, 8) || 'user'}`,
      uid: user.uid,
      name: user.companyName || user.businessName || user.name || user.fullName || 'Supplier',
      category: user.category || 'Wholesale & Consumables',
      contactPerson: user.contactPerson || user.name || 'Sales Rep',
      phone: user.phoneNumber || '011 258 3390',
      email: user.email || '',
      address: user.address || 'Industrial Estate, Kurunegala',
      paymentTerms: user.paymentTerms || 'Credit 30 Days',
      totalOrdersCount: 0,
      totalBilledAmount: 'Rs. 0',
      totalOutstanding: 'Rs. 0',
      avatarInitials: initials,
      avatarBg: 'bg-blue-700',
    };
  }, [user]);

  // Subscribe to live suppliers, purchase orders, vendor bills, and inventory
  useEffect(() => {
    const unsubSuppliers = subscribeToSuppliers((liveSups) => {
      const mapped = (liveSups || []).map((s) => ({
        ...s,
        id: s.id,
        name: s.name,
        category: s.category || 'Supplies',
        contactPerson: s.contactPerson || s.contact,
        phone: s.phone || s.contact || '-',
        email: s.email || '',
        address: s.address || '-',
        paymentTerms: s.paymentTerms || 'Credit 30 Days',
        totalOrdersCount: s.recentOrders?.length || 0,
        totalBilledAmount: s.totalPurchases || 'Rs. 0',
        totalOutstanding: s.outstanding || 'Rs. 0',
        avatarInitials: s.name
          ? s.name
              .split(' ')
              .map((n) => n[0])
              .join('')
              .slice(0, 2)
              .toUpperCase()
          : 'SP',
        avatarBg: s.avatarBg || 'bg-blue-600 text-white',
      }));
      setSuppliersList(mapped);
    });

    const unsubPOs = subscribeToPurchaseOrders((livePOs) => {
      setPurchaseOrders(livePOs || []);
    });

    const unsubBills = subscribeToSupplierBills((liveBills) => {
      setSupplierBills(liveBills || []);
    });

    const unsubInventory = subscribeToInventory((items) => {
      setLiveInventory(items || []);
    });

    const unsubQuotations = subscribeToRestockQuotations((quotes) => {
      setRestockQuotations(quotes || []);
    });

    return () => {
      unsubSuppliers();
      unsubPOs();
      unsubBills();
      unsubInventory();
      unsubQuotations();
    };
  }, []);

  // Ensure current auth supplier appears in list
  const displaySuppliersList = useMemo(() => {
    if (
      currentAuthSupplier &&
      !suppliersList.some(
        (s) =>
          s.id === currentAuthSupplier.id ||
          (s.email && s.email.toLowerCase() === currentAuthSupplier.email.toLowerCase())
      )
    ) {
      return [currentAuthSupplier, ...suppliersList];
    }
    return suppliersList;
  }, [currentAuthSupplier, suppliersList]);

  // Derive active supplier
  const activeSupplier = useMemo(() => {
    if (user && user.role === 'Supplier') {
      const userEmail = (user.email || '').toLowerCase().trim();
      const userUid = user.uid || user.id || '';
      const userName = (user.companyName || user.businessName || user.name || '').toLowerCase().trim();

      const matched = displaySuppliersList.find(
        (s) =>
          (userEmail && s.email && s.email.toLowerCase().trim() === userEmail) ||
          (userUid && (s.uid === userUid || s.id === userUid || s.id === `sup-${userUid.slice(0, 8)}`)) ||
          (userName && s.name && s.name.toLowerCase().trim() === userName)
      );

      return matched || currentAuthSupplier || EMPTY_SUPPLIER_PROFILE;
    }

    return displaySuppliersList[0] || currentAuthSupplier || EMPTY_SUPPLIER_PROFILE;
  }, [displaySuppliersList, user, currentAuthSupplier]);

  // Filter items for current supplier
  const supplierPOs = useMemo(() => {
    return purchaseOrders.filter(
      (po) =>
        po.supplierId === activeSupplier.id ||
        (po.supplier &&
          activeSupplier.name &&
          po.supplier.toLowerCase().includes(activeSupplier.name.toLowerCase()))
    );
  }, [purchaseOrders, activeSupplier]);

  const currentSupplierBills = useMemo(() => {
    return supplierBills.filter(
      (b) =>
        b.supplierId === activeSupplier.id ||
        (b.supplierName &&
          activeSupplier.name &&
          b.supplierName.toLowerCase().includes(activeSupplier.name.toLowerCase()))
    );
  }, [supplierBills, activeSupplier]);

  // Calculate bill metrics dynamically
  const calculatedBills = useMemo(() => {
    const totalBilled = currentSupplierBills.reduce((acc, b) => {
      const raw = parseInt(String(b.amount || '0').replace(/[^0-9]/g, ''), 10) || 0;
      return acc + raw;
    }, 0);

    const totalPaid = currentSupplierBills.reduce((acc, b) => {
      const raw = parseInt(String(b.amountPaid || '0').replace(/[^0-9]/g, ''), 10) || 0;
      return acc + raw;
    }, 0);

    const outstanding = totalBilled - totalPaid;
    return {
      totalBilled: `Rs. ${totalBilled.toLocaleString()}`,
      outstanding: `Rs. ${outstanding.toLocaleString()}`,
      hasBills: currentSupplierBills.length > 0,
    };
  }, [currentSupplierBills]);

  const supplierAlerts = useMemo(() => {
    return liveInventory
      .filter((item) => (Number(item.stock) || 0) <= (Number(item.reorderLevel) || 0))
      .map((item) => ({
        id: item.id,
        item: item.title,
        sku: item.code || item.id,
        category: item.category || 'General',
        currentStock: Number(item.stock) || 0,
        reorderLevel: Number(item.reorderLevel) || 0,
        unitPrice: item.unitPrice || 'Rs. 0',
        status: (Number(item.stock) || 0) === 0 ? 'Out of stock' : 'Low stock',
        suggestedQty: Math.max((Number(item.reorderLevel) || 10) * 2 - (Number(item.stock) || 0), 10),
        urgent: (Number(item.stock) || 0) <= Math.floor((Number(item.reorderLevel) || 10) / 2),
      }));
  }, [liveInventory]);

  const openPOCount = supplierPOs.filter((po) =>
    ['ordered', 'issued', 'processing', 'confirmed', 'partially received'].includes(
      (po.status || '').toLowerCase()
    )
  ).length;

  const inTransitCount = supplierPOs.filter((po) =>
    ['dispatched', 'in transit'].includes((po.status || '').toLowerCase())
  ).length;

  const selectedPO = useMemo(
    () => purchaseOrders.find((po) => po.id === selectedPOId) || null,
    [purchaseOrders, selectedPOId]
  );

  const handleOpenPODetails = (po) => {
    setSelectedPOId(po?.id || null);
    setPOModalOpen(true);
  };

  const handleUpdatePOStatus = async (poId, newStatus) => {
    const targetPO = purchaseOrders.find((po) => po.id === poId);
    const nowTime = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const updatedTimeline = (targetPO?.timeline || []).map((stepItem, idx) => {
      const next = { ...stepItem };
      if (newStatus === 'Processing' && idx <= 1) {
        next.completed = true;
        if (idx === 1) {
          next.current = true;
          next.time = `Confirmed ${nowTime}`;
        }
      } else if (newStatus === 'Dispatched' && idx <= 2) {
        next.completed = true;
        if (idx === 2) {
          next.current = true;
          next.time = `Dispatched ${nowTime}`;
        }
      } else if (newStatus === 'Fulfilled') {
        next.completed = true;
        if (idx === 3) {
          next.current = true;
          next.time = `Received ${nowTime}`;
        }
      }
      return next;
    });

    try {
      await updatePurchaseOrderStatus(
        poId,
        newStatus,
        updatedTimeline.length > 0 ? updatedTimeline : undefined
      );
    } catch (error) {
      console.error('Error updating purchase order status:', error);
    }

    // Update local state for immediate responsive feedback
    setPurchaseOrders((prev) =>
      prev.map((po) =>
        po.id === poId
          ? {
              ...po,
              status: newStatus,
              timeline: updatedTimeline.length > 0 ? updatedTimeline : po.timeline,
            }
          : po
      )
    );
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 flex flex-col">
      {/* Branded Supplier Header (Without demo switcher) */}
      <SupplierHeader
        activeSupplier={activeSupplier}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        openPOCount={openPOCount}
        alertsCount={supplierAlerts.length}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Clean Enterprise Vendor Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-1">
          <div>
            <h1 className="text-2xl lg:text-[26px] font-serif font-bold text-slate-900 tracking-tight leading-tight">
              {activeSupplier.name}
            </h1>
            <p className="text-xs text-slate-500 font-normal mt-0.5">
              Authorized Supplier Portal · {activeSupplier.category} · Credit Terms: {activeSupplier.paymentTerms}
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200/80 text-xs font-semibold text-slate-700 shadow-xs">
              <span className="w-2 h-2 rounded-full bg-blue-500" />
              <span>{activeSupplier.category}</span>
            </span>
          </div>
        </div>

        {/* Global Supplier KPI Cards */}
        <SupplierKpiCards
          supplier={activeSupplier}
          openPOCount={openPOCount}
          inTransitCount={inTransitCount}
          totalOutstanding={
            calculatedBills.hasBills
              ? calculatedBills.outstanding
              : activeSupplier.totalOutstanding || activeSupplier.outstanding || 'Rs. 0'
          }
          lifetimePurchases={
            calculatedBills.hasBills
              ? calculatedBills.totalBilled
              : activeSupplier.totalBilledAmount || activeSupplier.totalPurchases || 'Rs. 0'
          }
        />

        {/* Dynamic Tab Contents */}
        {activeTab === 'orders' && (
          <SupplierPOTable
            purchaseOrders={supplierPOs}
            onSelectPO={handleOpenPODetails}
            onViewDetails={handleOpenPODetails}
            onUpdateStatus={handleUpdatePOStatus}
          />
        )}

        {activeTab === 'deliveries' && (
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Dispatched & In-Transit Shipments</h3>
                <p className="text-xs text-slate-500">Track current consignments on their way to the Pen Pal Plus Kurunegala store</p>
              </div>
            </div>
            <SupplierPOTable
              purchaseOrders={supplierPOs.filter((po) =>
                ['dispatched', 'in transit', 'confirmed', 'processing'].includes(
                  (po.status || '').toLowerCase()
                )
              )}
              onSelectPO={handleOpenPODetails}
              onViewDetails={handleOpenPODetails}
              onUpdateStatus={handleUpdatePOStatus}
            />
          </div>
        )}

        {activeTab === 'bills' && (
          <SupplierBillsLedger
            bills={currentSupplierBills}
            supplier={activeSupplier}
          />
        )}

        {activeTab === 'alerts' && (
          <SupplierReorderAlerts
            alerts={supplierAlerts}
            supplier={activeSupplier}
            quotations={restockQuotations.filter(
              (q) =>
                q.supplierId === activeSupplier.id ||
                (q.supplierName &&
                  activeSupplier.name &&
                  q.supplierName.toLowerCase() === activeSupplier.name.toLowerCase())
            )}
            onSubmitQuotation={async (quoteData) => {
              const saved = await createRestockQuotation(quoteData);
              setRestockQuotations((prev) => [saved, ...prev]);
            }}
          />
        )}

        {activeTab === 'profile' && (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 md:p-8 shadow-sm max-w-2xl">
            <div className="flex items-center gap-4 pb-6 border-b border-slate-100">
              <div
                className={`w-14 h-14 rounded-2xl ${activeSupplier.avatarBg} text-white flex items-center justify-center font-bold text-xl shadow-md`}
              >
                {activeSupplier.avatarInitials}
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900 font-serif">
                  {activeSupplier.name}
                </h2>
                <div className="flex items-center gap-2 mt-1">
                  <span className="bg-blue-500/15 text-blue-700 font-semibold text-[10px] px-2 py-0.5 rounded-md border border-blue-400/20 uppercase tracking-wider">
                    {activeSupplier.category}
                  </span>
                  <span className="text-xs text-slate-500">
                    Vendor Partner ID: {activeSupplier.id}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 text-xs text-slate-700">
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <Building2 className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <span className="font-semibold text-slate-900 block">
                      Contact Representative
                    </span>
                    <span className="text-slate-600">
                      {activeSupplier.contactPerson || 'Vendor Rep'}
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <span className="font-semibold text-slate-900 block">
                      Phone Number
                    </span>
                    <span className="text-slate-600">{activeSupplier.phone}</span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <span className="font-semibold text-slate-900 block">
                      Email Address
                    </span>
                    <span className="text-slate-600">{activeSupplier.email}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <span className="font-semibold text-slate-900 block">
                      Office / Warehouse Address
                    </span>
                    <span className="text-slate-600">{activeSupplier.address}</span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <CreditCard className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <span className="font-semibold text-slate-900 block">
                      Approved Credit Terms
                    </span>
                    <span className="text-slate-600">
                      {activeSupplier.paymentTerms}
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Truck className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <span className="font-semibold text-slate-900 block">
                      Lifetime Order Fulfillment
                    </span>
                    <span className="text-slate-600">
                      {activeSupplier.totalOrdersCount || supplierPOs.length} Shipments ({calculatedBills.hasBills ? calculatedBills.totalBilled : activeSupplier.totalBilledAmount || 'Rs. 0'})
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Purchase Order Details Modal */}
      <PODetailModal
        isOpen={poModalOpen}
        onClose={() => setPOModalOpen(false)}
        purchaseOrder={selectedPO}
        onUpdateStatus={handleUpdatePOStatus}
      />
    </div>
  );
};

export default SupplierPortalPage;
