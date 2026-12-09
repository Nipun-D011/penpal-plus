import { X, Printer, CheckCircle } from 'lucide-react';
import BrandLogo from '../../../components/common/BrandLogo';

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export const CustomerReceiptModal = ({ isOpen, onClose, order, customer }) => {
  if (!isOpen || !order) return null;

  const handlePrint = () => {
    const customerName = customer?.name || order.customerName || order.customer || 'Valued Customer';
    const customerPhone = customer?.phone || '';
    const rowsHtml =
      order.items && order.items.length > 0
        ? order.items
            .map(
              (item) => `
              <tr>
                <td>${escapeHtml(item.name || item.description || 'Item')}</td>
                <td class="num">${escapeHtml(item.qty ?? 1)}</td>
                <td class="num">${escapeHtml(item.unitPrice || item.rate || '-')}</td>
                <td class="num bold">${escapeHtml(item.total || item.amount || '-')}</td>
              </tr>`
            )
            .join('')
        : '<tr><td colspan="4" class="center muted">Standard order charges</td></tr>';

    const html = `<!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Official Receipt ${escapeHtml(order.id)} - Pen Pal Plus</title>
          <style>
            * { box-sizing: border-box; }
            body {
              font-family: 'Segoe UI', Arial, sans-serif;
              color: #0f172a;
              margin: 0;
              padding: 24px;
              background: #ffffff;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            .receipt {
              max-width: 520px;
              margin: 0 auto;
              border: 1px solid #e2e8f0;
              border-radius: 12px;
              padding: 28px;
            }
            .brand {
              text-align: center;
              padding-bottom: 16px;
              border-bottom: 1px dashed #cbd5e1;
            }
            .logo-badge {
              display: inline-flex;
              align-items: center;
              justify-content: center;
              width: 40px;
              height: 40px;
              border-radius: 8px;
              background: #dfa84a;
              color: #131d33;
              font-family: Georgia, serif;
              font-weight: 900;
              font-size: 16px;
              margin-bottom: 8px;
            }
            .brand h1 { margin: 0; font-size: 18px; color: #131d33; }
            .brand .sub { font-size: 10px; font-weight: 700; color: #b87d2b; letter-spacing: 0.6px; margin-top: 2px; }
            .brand p { margin: 4px 0 0; font-size: 11px; color: #64748b; }
            .meta-grid {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 12px;
              background: #f8fafc;
              border: 1px solid #e2e8f0;
              border-radius: 8px;
              padding: 12px;
              margin: 16px 0;
              font-size: 12px;
            }
            .meta-label { font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: 700; display: block; margin-bottom: 2px; }
            .right { text-align: right; }
            .mono { font-family: monospace; }
            table { width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 14px; }
            th { background: #f1f5f9; color: #475569; text-align: left; padding: 8px; font-size: 11px; border-bottom: 1px solid #e2e8f0; }
            td { padding: 8px; border-bottom: 1px solid #f1f5f9; }
            .num { text-align: right; }
            .bold { font-weight: 700; }
            .center { text-align: center; }
            .muted { color: #94a3b8; }
            .summary { font-size: 12px; margin-top: 8px; }
            .summary-row { display: flex; justify-content: space-between; margin-bottom: 6px; color: #64748b; }
            .summary-total {
              display: flex;
              justify-content: space-between;
              font-size: 15px;
              font-weight: 700;
              color: #0f172a;
              border-top: 1px solid #e2e8f0;
              padding-top: 8px;
              margin-top: 6px;
            }
            .badge {
              margin-top: 16px;
              padding: 10px 12px;
              background: #ecfdf5;
              border: 1px solid #a7f3d0;
              border-radius: 8px;
              display: flex;
              justify-content: space-between;
              align-items: center;
              font-size: 11px;
              color: #065f46;
            }
            .footer { text-align: center; margin-top: 18px; font-size: 11px; color: #94a3b8; }
            @page { size: A4 portrait; margin: 12mm; }
          </style>
        </head>
        <body>
          <div class="receipt">
            <div class="brand">
              <div class="logo-badge">PP</div>
              <h1>Pen Pal Plus</h1>
              <div class="sub">PEN PAL PLUS (PVT) LTD - BOOKSHOP &amp; PRESS</div>
              <p>12 Kurunegala-Puttalam Rd, Kurunegala</p>
              <p>Tel: 037 222 4471 &middot; 077 233 1190</p>
            </div>

            <div class="meta-grid">
              <div>
                <span class="meta-label">Billed To</span>
                <strong>${escapeHtml(customerName)}</strong>
                ${customerPhone ? `<div style="color:#64748b;font-size:11px;">${escapeHtml(customerPhone)}</div>` : ''}
              </div>
              <div class="right">
                <span class="meta-label">Receipt / Job Ref</span>
                <strong class="mono">${escapeHtml(order.id)}</strong>
                <div style="color:#64748b;font-size:11px;">${escapeHtml(order.orderDate || '')}</div>
              </div>
            </div>

            <table>
              <thead>
                <tr>
                  <th>Description</th>
                  <th class="num">Qty</th>
                  <th class="num">Price</th>
                  <th class="num">Total</th>
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>

            <div class="summary">
              <div class="summary-row"><span>Subtotal</span><span class="mono">${escapeHtml(order.totalAmount || 'Rs. 0')}</span></div>
              <div class="summary-row"><span>Tax / Charges</span><span class="mono">Rs. 0.00</span></div>
              <div class="summary-total"><span>Total Amount</span><span class="mono">${escapeHtml(order.totalAmount || 'Rs. 0')}</span></div>
            </div>

            <div class="badge">
              <div>
                <strong>PAYMENT VERIFIED</strong><br/>
                <span>${escapeHtml(order.paymentStatus || 'Settled in full')}</span>
              </div>
              <span class="mono">POS-TERM-01</span>
            </div>

            <div class="footer">Thank you for choosing Pen Pal Plus!</div>
          </div>
        </body>
      </html>`;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const frameDoc = iframe.contentWindow.document;
    frameDoc.open();
    frameDoc.write(html);
    frameDoc.close();

    setTimeout(() => {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
      setTimeout(() => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, 1000);
    }, 150);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Top Bar */}
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#dfa84a]" />
            <h3 className="font-bold text-sm tracking-wide">
              Official Digital Receipt · {order.id}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable Receipt Paper Container */}
        <div className="p-6 sm:p-8 space-y-6 text-slate-800" id="customer-printable-receipt">
          {/* Shop Header */}
          <div className="text-center border-b border-dashed border-slate-300 pb-5">
            <BrandLogo
              size="lg"
              variant="light"
              centered={true}
              subtitle="PEN PAL PLUS (PVT) LTD - BOOKSHOP & PRESS"
            />
            <p className="text-xs text-slate-500 mt-2">
              12 Kurunegala-Puttalam Rd, Kurunegala
            </p>
            <p className="text-xs text-slate-500">
              Tel: 037 222 4471 · 077 233 1190
            </p>
          </div>

          {/* Metadata Grid */}
          <div className="grid grid-cols-2 text-xs gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-100">
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">
                Billed To
              </span>
              <span className="font-bold text-slate-900">
                {customer?.name || order.customer || 'Valued Customer'}
              </span>
              <p className="text-slate-500 text-[11px]">{customer?.phone}</p>
            </div>
            <div className="text-right">
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">
                Receipt / Job Ref
              </span>
              <span className="font-mono font-bold text-slate-900">
                {order.id}
              </span>
              <p className="text-slate-500 text-[11px]">{order.orderDate}</p>
            </div>
          </div>

          {/* Items Table */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Description</th>
                  <th className="py-2.5 px-2 text-center">Qty</th>
                  <th className="py-2.5 px-3 text-right">Price</th>
                  <th className="py-2.5 px-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {order.items?.map((item, idx) => (
                  <tr key={idx}>
                    <td className="py-2 px-3 font-medium text-slate-800">
                      {item.name}
                    </td>
                    <td className="py-2 px-2 text-center font-mono">
                      {item.qty}
                    </td>
                    <td className="py-2 px-3 text-right font-mono text-slate-500">
                      {item.unitPrice || item.rate}
                    </td>
                    <td className="py-2 px-3 text-right font-mono font-semibold text-slate-900">
                      {item.total}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Calculation Summary */}
          <div className="space-y-1.5 text-xs pt-2">
            <div className="flex justify-between text-slate-500">
              <span>Subtotal</span>
              <span className="font-mono">{order.totalAmount}</span>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>Tax / Charges</span>
              <span className="font-mono">Rs. 0.00</span>
            </div>
            <div className="flex justify-between text-sm font-bold text-slate-900 border-t border-slate-200 pt-2">
              <span>Total Amount</span>
              <span className="font-mono text-base text-slate-900">
                {order.totalAmount}
              </span>
            </div>
          </div>

          {/* Payment & Status Stamp */}
          <div className="flex items-center justify-between p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-emerald-600" />
              <div>
                <span className="text-[11px] font-bold text-emerald-900 uppercase tracking-wide block">
                  Payment Verified
                </span>
                <span className="text-[10px] text-emerald-700">
                  {order.paymentStatus || 'Settled in full'}
                </span>
              </div>
            </div>
            <span className="font-mono text-[10px] text-slate-400">
              POS-TERM-01
            </span>
          </div>

          {/* Barcode simulation */}
          <div className="text-center pt-2">
            <div className="inline-block font-mono text-[9px] tracking-[6px] text-slate-400 select-none border-t border-b border-slate-200 py-1 px-4">
              ||| | |||| | ||| || |||| | ||||| | ||
            </div>
            <p className="text-[10px] text-slate-400 mt-1">
              Thank you for choosing Pen Pal Plus!
            </p>
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className="bg-slate-50 px-6 py-3.5 border-t border-slate-200 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 rounded-lg hover:bg-slate-200/60 transition-colors"
          >
            Close
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="px-4 py-2 text-xs font-semibold text-[#131d33] bg-[#dfa84a] hover:bg-[#d49e3f] rounded-lg shadow-sm flex items-center gap-1.5 transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default CustomerReceiptModal;
