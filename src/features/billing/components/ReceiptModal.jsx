import { useRef } from 'react';
import { X, Printer } from 'lucide-react';
import BrandLogo from '../../../components/common/BrandLogo';
import { useAuth } from '../../../context/AuthContext';

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export const ReceiptModal = ({ isOpen, onClose, invoice }) => {
  const receiptRef = useRef(null);
  const { user } = useAuth();

  if (!isOpen || !invoice) return null;

  const billedByLabel =
    invoice.billedBy ||
    (user?.name ? `${user.name} (${user.role || 'Staff'})` : 'Pen Pal Plus Staff');

  const formatCurrency = (val) => {
    const num = parseFloat(val) || 0;
    return num.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const subtotal = invoice.subtotal || invoice.numericAmount || 0;
  const discount = invoice.discount || 0;
  const total = invoice.totalDue || invoice.total || invoice.numericAmount || (subtotal - discount);

  const handlePrint = () => {
    const invoiceNo = invoice.invoiceNumber || invoice.id || 'INV';
    const dateStr =
      invoice.fullDate ||
      new Date().toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
    const customerName = invoice.customerName || invoice.customer || 'General Customer';
    const paymentMethod = invoice.paymentMethod || 'Cash';

    const itemsRows =
      invoice.items && invoice.items.length > 0
        ? invoice.items
            .map(
              (item) => `
              <tr>
                <td>${escapeHtml(item.description || 'Custom Item')}</td>
                <td class="num">${escapeHtml(item.qty)}</td>
                <td class="num">${escapeHtml(parseFloat(item.rate || 0).toFixed(2))}</td>
                <td class="num bold">${escapeHtml(
                  formatCurrency(item.amount || (Number(item.qty) || 0) * (Number(item.rate) || 0))
                )}</td>
              </tr>`
            )
            .join('')
        : '<tr><td colspan="4" class="center muted">Standard service charges</td></tr>';

    const html = `<!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Receipt ${escapeHtml(invoiceNo)} - Pen Pal Plus</title>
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
              max-width: 480px;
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
            .meta {
              padding: 14px 0;
              border-bottom: 1px dashed #cbd5e1;
              font-size: 12px;
            }
            .meta-row { display: flex; justify-content: space-between; margin-bottom: 6px; }
            .meta-row:last-child { margin-bottom: 0; }
            .meta-label { color: #64748b; }
            .meta-val { font-weight: 600; color: #0f172a; }
            .mono { font-family: monospace; }
            table { width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 12px; }
            th {
              font-size: 10px;
              text-transform: uppercase;
              color: #64748b;
              border-bottom: 1px solid #e2e8f0;
              padding: 6px 4px;
              text-align: left;
            }
            td { padding: 7px 4px; border-bottom: 1px solid #f1f5f9; }
            .num { text-align: right; }
            .bold { font-weight: 700; }
            .center { text-align: center; }
            .muted { color: #94a3b8; }
            .totals {
              padding: 12px 0;
              border-top: 1px dashed #cbd5e1;
              border-bottom: 1px dashed #cbd5e1;
              font-size: 12px;
            }
            .total-row { display: flex; justify-content: space-between; margin-bottom: 6px; color: #475569; }
            .total-grand {
              display: flex;
              justify-content: space-between;
              font-size: 15px;
              font-weight: 700;
              color: #131d33;
              padding-top: 8px;
              margin-top: 6px;
              border-top: 1px solid #e2e8f0;
            }
            .footer { text-align: center; padding-top: 14px; }
            .footer strong { font-size: 12px; color: #0f172a; display: block; }
            .footer span { font-size: 11px; color: #94a3b8; }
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

            <div class="meta">
              <div class="meta-row"><span class="meta-label">Invoice No:</span><span class="meta-val mono">${escapeHtml(invoiceNo)}</span></div>
              <div class="meta-row"><span class="meta-label">Date:</span><span class="meta-val">${escapeHtml(dateStr)}</span></div>
              <div class="meta-row"><span class="meta-label">Customer:</span><span class="meta-val">${escapeHtml(customerName)}</span></div>
              <div class="meta-row"><span class="meta-label">Payment:</span><span class="meta-val">${escapeHtml(paymentMethod)}</span></div>
              <div class="meta-row"><span class="meta-label">Billed by:</span><span class="meta-val">${escapeHtml(billedByLabel)}</span></div>
            </div>

            <table>
              <thead>
                <tr>
                  <th>Description</th>
                  <th class="num">Qty</th>
                  <th class="num">Rate</th>
                  <th class="num">Amount</th>
                </tr>
              </thead>
              <tbody>${itemsRows}</tbody>
            </table>

            <div class="totals">
              <div class="total-row"><span>Subtotal</span><span>Rs. ${escapeHtml(formatCurrency(subtotal))}</span></div>
              ${
                discount > 0
                  ? `<div class="total-row" style="color:#059669;"><span>Discount</span><span>- Rs. ${escapeHtml(
                      formatCurrency(discount)
                    )}</span></div>`
                  : ''
              }
              <div class="total-grand"><span>TOTAL DUE</span><span>Rs. ${escapeHtml(formatCurrency(total))}</span></div>
            </div>

            <div class="footer">
              <strong>Thank you for your business!</strong>
              <span>Please retain this receipt for order tracking &amp; job pickup.</span>
            </div>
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl max-w-lg w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
        {/* Modal Top Bar */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <h3 className="font-bold text-sm text-slate-800">
              Receipt / Tax Invoice
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable Receipt Paper Container */}
        <div className="p-6 md:p-8 overflow-y-auto flex-1 bg-slate-100/50">
          <div
            ref={receiptRef}
            className="bg-white p-6 md:p-8 rounded-xl border border-slate-200/90 shadow-sm font-sans print:shadow-none print:border-none print:p-0"
            id="printable-receipt"
          >
            {/* Header: Shop Branding */}
            <div className="text-center pb-5 border-b border-dashed border-slate-300">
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

            {/* Invoice Meta */}
            <div className="py-4 border-b border-dashed border-slate-300 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Invoice No:</span>
                <span className="font-bold font-mono text-slate-800">
                  {invoice.invoiceNumber || invoice.id}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Date:</span>
                <span className="font-medium text-slate-700">
                  {invoice.fullDate || new Date().toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Customer:</span>
                <span className="font-semibold text-slate-800">
                  {invoice.customerName || invoice.customer || 'General Customer'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment:</span>
                <span className="font-semibold text-slate-800">
                  {invoice.paymentMethod || 'Cash'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Billed by:</span>
                <span className="text-slate-700">{billedByLabel}</span>
              </div>
            </div>

            {/* Items List */}
            <div className="py-4 border-b border-dashed border-slate-300">
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider grid grid-cols-12 pb-2">
                <span className="col-span-6">Description</span>
                <span className="col-span-2 text-right">Qty</span>
                <span className="col-span-2 text-right">Rate</span>
                <span className="col-span-2 text-right">Amount</span>
              </div>

              <div className="space-y-2.5 pt-1 text-xs">
                {invoice.items && invoice.items.length > 0 ? (
                  invoice.items.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-12 text-slate-800">
                      <span className="col-span-6 font-medium pr-1">
                        {item.description || 'Custom Item'}
                      </span>
                      <span className="col-span-2 text-right text-slate-600">
                        {item.qty}
                      </span>
                      <span className="col-span-2 text-right text-slate-600">
                        {parseFloat(item.rate || 0).toFixed(2)}
                      </span>
                      <span className="col-span-2 text-right font-semibold text-slate-900">
                        {formatCurrency(item.amount || (item.qty * item.rate))}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="text-center text-slate-400 text-xs py-2">
                    Standard service charges
                  </div>
                )}
              </div>
            </div>

            {/* Totals Summary */}
            <div className="py-4 space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>Rs. {formatCurrency(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Discount</span>
                  <span>– Rs. {formatCurrency(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-200">
                <span>TOTAL DUE</span>
                <span className="text-[#131d33]">Rs. {formatCurrency(total)}</span>
              </div>
            </div>

            {/* Footer */}
            <div className="text-center pt-4 border-t border-dashed border-slate-300 space-y-1">
              <p className="text-xs font-semibold text-slate-800">
                Thank you for your business!
              </p>
              <p className="text-[11px] text-slate-400">
                Please retain this receipt for order tracking & job pickup.
              </p>
            </div>
          </div>
        </div>

        {/* Modal Bottom Actions */}
        <div className="px-6 py-4 bg-white border-t border-slate-200 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
          >
            Close
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 bg-[#131d33] hover:bg-[#1a2642] text-white text-xs font-semibold rounded-lg flex items-center gap-2 shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#131d33]/30"
            >
              <Printer className="w-4 h-4" />
              <span>Print receipt</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReceiptModal;
