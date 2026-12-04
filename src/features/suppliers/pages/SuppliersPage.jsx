import React, { useState, useEffect, useMemo } from 'react';
import { Plus, FileSpreadsheet, CheckCircle2 } from 'lucide-react';
import DashboardLayout from '../../../components/layout/DashboardLayout';
import SupplierListTable from '../components/SupplierListTable';
import AddSupplierModal from '../components/AddSupplierModal';
import SupplierDetailModal from '../components/SupplierDetailModal';
import CreatePOModal from '../components/CreatePOModal';
import {
  subscribeToSuppliers,
  addSupplier,
  updateSupplier,
} from '../../../services/supplierService';
import { subscribeToInventory } from '../../../services/inventoryService';
import { createPurchaseOrderWithBill } from '../../../services/portalService';
import { useAuth } from '../../../context/AuthContext';

export const SuppliersPage = () => {
  const { user } = useAuth();
  const [suppliers, setSuppliers] = useState([]);
  const [inventoryItems, setInventoryItems] = useState([]);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isPOModalOpen, setIsPOModalOpen] = useState(false);
  const [selectedSupplierId, setSelectedSupplierId] = useState(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [openInEditMode, setOpenInEditMode] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  const [loading, setLoading] = useState(true);

  const selectedSupplier = useMemo(() => {
    if (!selectedSupplierId) return null;
    return suppliers.find((s) => s.id === selectedSupplierId) || null;
  }, [suppliers, selectedSupplierId]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Subscribe to real-time suppliers and inventory from Cloud Firestore
  useEffect(() => {
    setLoading(true);
    const unsubSuppliers = subscribeToSuppliers(
      (liveSuppliers) => {
        setSuppliers(liveSuppliers || []);
        setLoading(false);
      },
      (error) => {
        console.error('Error listening to suppliers:', error);
        setSuppliers([]);
        setLoading(false);
      }
    );

    const unsubInventory = subscribeToInventory(
      (items) => {
        setInventoryItems(items || []);
      },
      (error) => {
        console.error('Error listening to inventory:', error);
      }
    );

    return () => {
      unsubSuppliers();
      unsubInventory();
    };
  }, []);

  const handleAddSupplier = async (newSupplier) => {
    try {
      await addSupplier(newSupplier);
      showToast(`Supplier "${newSupplier.name}" added.`);
    } catch (error) {
      console.error('Error adding supplier to Firestore:', error);
      setSuppliers((prev) => [newSupplier, ...prev]);
    }
  };

  const handleCreatePO = async ({ poData, billData }) => {
    const result = await createPurchaseOrderWithBill({ poData, billData });
    showToast(`Created ${result.po.id} and linked vendor bill ${result.bill.id} for ${poData.supplier}.`);
  };

  const handleUpdateSupplier = async (id, updatedData) => {
    await updateSupplier(id, updatedData);
    showToast(`Supplier "${updatedData.name}" updated.`);
  };

  const handleViewSupplier = (supplier) => {
    setSelectedSupplierId(supplier.id);
    setOpenInEditMode(false);
    setIsDetailModalOpen(true);
  };

  const handleEditSupplier = (supplier) => {
    setSelectedSupplierId(supplier.id);
    setOpenInEditMode(true);
    setIsDetailModalOpen(true);
  };

  const activeCount = suppliers.filter((s) => s.status !== 'Inactive').length;

  const headerActions = (
    <div className="flex items-center gap-2.5">
      <button
        type="button"
        onClick={() => setIsPOModalOpen(true)}
        className="bg-[#131d33] hover:bg-[#1f2d4d] text-white font-semibold text-xs md:text-sm px-4 py-2.5 rounded-lg flex items-center gap-1.5 shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#131d33]/40"
      >
        <FileSpreadsheet className="w-4 h-4" />
        <span>New PO &amp; Bill</span>
      </button>
      <button
        type="button"
        onClick={() => setIsAddModalOpen(true)}
        className="bg-[#e8a838] hover:bg-[#d89727] text-[#131d33] font-semibold text-xs md:text-sm px-4 py-2.5 rounded-lg flex items-center gap-1.5 shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#e8a838]/50"
      >
        <Plus className="w-4 h-4 stroke-[2.5]" />
        <span>Add supplier</span>
      </button>
    </div>
  );

  return (
    <DashboardLayout
      title="Suppliers"
      subtitle={`${activeCount} active suppliers · purchase & contact records`}
      headerActions={headerActions}
    >
      {toastMessage && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2 shadow-sm">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-600" />
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="space-y-6">
        <SupplierListTable
          suppliers={suppliers}
          loading={loading}
          onViewSupplier={handleViewSupplier}
          onEditSupplier={handleEditSupplier}
        />
      </div>

      {/* Add Supplier Modal */}
      <AddSupplierModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAdd={handleAddSupplier}
      />

      {/* Create Purchase Order & Supplier Bill Modal */}
      <CreatePOModal
        isOpen={isPOModalOpen}
        onClose={() => setIsPOModalOpen(false)}
        onCreate={handleCreatePO}
        suppliers={suppliers}
        inventoryItems={inventoryItems}
        ownerName={user?.name ? `${user.name} (${user.role || 'Admin'})` : 'Aravinda Perera (Owner)'}
      />

      {/* Supplier View / Edit Details Modal */}
      <SupplierDetailModal
        supplier={selectedSupplier}
        isOpen={isDetailModalOpen}
        initialEditMode={openInEditMode}
        onUpdate={handleUpdateSupplier}
        onClose={() => {
          setIsDetailModalOpen(false);
          setSelectedSupplierId(null);
          setOpenInEditMode(false);
        }}
      />
    </DashboardLayout>
  );
};

export default SuppliersPage;
