import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  onSnapshot,
  query,
  where,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';

const CUSTOMERS_COLLECTION = 'customers';
const SUPPLIERS_COLLECTION = 'suppliers';
const ORDERS_COLLECTION = 'orders';
const PRINT_JOBS_COLLECTION = 'print_jobs';
const INVOICES_COLLECTION = 'invoices';
const PURCHASE_ORDERS_COLLECTION = 'purchase_orders';
const SUPPLIER_BILLS_COLLECTION = 'supplier_bills';
const RESTOCK_QUOTATIONS_COLLECTION = 'restock_quotations';

/**
 * Subscribes to real-time purchase orders for the supplier portal
 */
export const subscribeToPurchaseOrders = (onUpdate, onError) => {
  try {
    const q = query(collection(db, PURCHASE_ORDERS_COLLECTION));
    return onSnapshot(
      q,
      (snapshot) => {
        const pos = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...docSnap.data(),
        }));
        onUpdate(pos);
      },
      (error) => {
        console.error('Error in purchase orders subscription:', error);
        if (onError) onError(error);
      }
    );
  } catch (error) {
    console.error('Failed to subscribe to purchase orders:', error);
    if (onError) onError(error);
    return () => {};
  }
};

/**
 * Updates a purchase order's status and timeline steps
 */
export const updatePurchaseOrderStatus = async (poId, newStatus, timeline) => {
  try {
    const docRef = doc(db, PURCHASE_ORDERS_COLLECTION, poId);
    const payload = {
      status: newStatus,
      updatedAt: serverTimestamp(),
    };
    if (timeline) {
      payload.timeline = timeline;
    }
    await updateDoc(docRef, payload);
    return { id: poId, ...payload };
  } catch (error) {
    console.error('Error updating purchase order status:', error);
    throw error;
  }
};

/**
 * Creates a Purchase Order, its matching Supplier Bill, and updates Supplier totals in Firestore
 */
export const createPurchaseOrderWithBill = async ({ poData, billData }) => {
  try {
    const poId = poData.id || `PO-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const billId = billData.id || `BILL-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const poPayload = {
      ...poData,
      id: poId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const billPayload = {
      ...billData,
      id: billId,
      poRef: poId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    // 1. Write purchase_orders document
    await setDoc(doc(db, PURCHASE_ORDERS_COLLECTION, poId), poPayload);

    // 2. Write linked supplier_bills document
    await setDoc(doc(db, SUPPLIER_BILLS_COLLECTION, billId), billPayload);

    // 3. Update supplier totals and recentOrders summary
    if (poData.supplierId) {
      try {
        const supRef = doc(db, SUPPLIERS_COLLECTION, poData.supplierId);
        const supSnap = await getDoc(supRef);
        if (supSnap.exists()) {
          const current = supSnap.data();
          const currentTotalRaw =
            Number(current.totalPurchasesRaw) ||
            Number(String(current.totalPurchases || '0').replace(/rs\.?/gi, '').replace(/[^0-9.]/g, '')) ||
            0;
          const currentOutRaw =
            Number(current.outstandingRaw) ||
            Number(String(current.outstanding || '0').replace(/rs\.?/gi, '').replace(/[^0-9.]/g, '')) ||
            0;

          const poTotalRaw = Number(poData.numericTotal) || 0;
          const balanceDueRaw = Number(billData.numericBalanceDue) || 0;

          const newTotalRaw = currentTotalRaw + poTotalRaw;
          const newOutRaw = currentOutRaw + balanceDueRaw;

          const itemsSummary = (poData.items || [])
            .map((it) => `${it.name} (${it.orderedQty})`)
            .join(', ');

          const newRecentOrder = {
            id: poId,
            date: poData.issueDate,
            items: itemsSummary || 'Purchase Order Items',
            amount: poData.totalAmount,
            status: poData.status,
          };

          const existingRecent = Array.isArray(current.recentOrders) ? current.recentOrders : [];

          await updateDoc(supRef, {
            lastPurchase: poData.issueDate,
            totalPurchasesRaw: newTotalRaw,
            totalPurchases: `Rs. ${newTotalRaw.toLocaleString()}`,
            outstandingRaw: newOutRaw,
            outstanding: `Rs. ${newOutRaw.toLocaleString()}`,
            recentOrders: [newRecentOrder, ...existingRecent].slice(0, 15),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (supErr) {
        console.warn('PO & Bill saved, but could not update supplier summary totals:', supErr);
      }
    }

    return { po: poPayload, bill: billPayload };
  } catch (error) {
    console.error('Error creating purchase order and supplier bill:', error);
    throw error;
  }
};

/**
 * Subscribes to real-time supplier bills for the supplier portal ledger
 */
export const subscribeToSupplierBills = (onUpdate, onError) => {
  try {
    const q = query(collection(db, SUPPLIER_BILLS_COLLECTION));
    return onSnapshot(
      q,
      (snapshot) => {
        const bills = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...docSnap.data(),
        }));
        onUpdate(bills);
      },
      (error) => {
        console.error('Error in supplier bills subscription:', error);
        if (onError) onError(error);
      }
    );
  } catch (error) {
    console.error('Failed to subscribe to supplier bills:', error);
    if (onError) onError(error);
    return () => {};
  }
};

/**
 * Subscribes to supplier restock quotations in Cloud Firestore
 */
export const subscribeToRestockQuotations = (onUpdate, onError) => {
  try {
    const q = query(collection(db, RESTOCK_QUOTATIONS_COLLECTION));
    return onSnapshot(
      q,
      (snapshot) => {
        const list = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...docSnap.data(),
        }));
        onUpdate(list);
      },
      (error) => {
        console.error('Error in restock quotations subscription:', error);
        if (onError) onError(error);
      }
    );
  } catch (error) {
    console.error('Failed to subscribe to restock quotations:', error);
    if (onError) onError(error);
    return () => {};
  }
};

/**
 * Saves a supplier restock quotation for a low-stock inventory item
 */
export const createRestockQuotation = async (quotationData) => {
  try {
    const quoteId =
      quotationData.id ||
      `RQ-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const payload = {
      ...quotationData,
      id: quoteId,
      status: 'Submitted',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, RESTOCK_QUOTATIONS_COLLECTION, quoteId), payload);
    return payload;
  } catch (error) {
    console.error('Error saving restock quotation:', error);
    throw error;
  }
};
