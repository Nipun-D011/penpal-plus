import { useState } from 'react';
import { jsPDF } from 'jspdf';
import { X, Download, FileText, CheckCircle2, Printer } from 'lucide-react';
import Button from '../../../components/common/Button';

const escapeCsv = (value) => {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const sanitizeFilename = (str) =>
  String(str || 'Report')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');

export const ExportReportModal = ({
  isOpen,
  onClose,
  currentPeriod = 'December 2026',
  timeframe = 'monthly',
  reportData = null,
}) => {
  const [format, setFormat] = useState('pdf');
  const [includeCharts, setIncludeCharts] = useState(true);
  const [includeItemBreakdown, setIncludeItemBreakdown] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [isDone, setIsDone] = useState(false);

  if (!isOpen) return null;

  const metrics = reportData?.metrics || [];
  const revenueTrend = reportData?.revenueTrend || [];
  const revenueByCategory = reportData?.revenueByCategory || [];
  const topSellingItems = reportData?.topSellingItems || [];
  const generatedAt = new Date().toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const generatePdf = () => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 15;
    const contentWidth = pageWidth - margin * 2;
    let y = 0;

    const ensureSpace = (neededHeight) => {
      if (y + neededHeight > pageHeight - 18) {
        doc.addPage();
        y = 18;
      }
    };

    // Navy Header Banner
    doc.setFillColor(19, 29, 51);
    doc.rect(0, 0, pageWidth, 34, 'F');
    doc.setFillColor(223, 168, 74);
    doc.rect(0, 34, pageWidth, 1.5, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text('Pen Pal Plus (Pvt) Ltd', margin, 14);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(223, 168, 74);
    doc.text('BOOKSHOP & PRINTING PRESS — SALES & ANALYTICS REPORT', margin, 21);

    doc.setTextColor(203, 213, 225);
    doc.setFontSize(8);
    doc.text('12 Kurunegala-Puttalam Rd, Kurunegala 60000', margin, 28);

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(`Period: ${currentPeriod}`, pageWidth - margin, 14, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(203, 213, 225);
    doc.text(`View: ${timeframe.charAt(0).toUpperCase() + timeframe.slice(1)}`, pageWidth - margin, 21, {
      align: 'right',
    });
    doc.text(`Generated: ${generatedAt}`, pageWidth - margin, 28, { align: 'right' });

    y = 44;

    // Section 1: KPI Summary Cards
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Executive KPI Summary', margin, y);
    y += 5;

    const cardGap = 4;
    const cardWidth = (contentWidth - cardGap * 3) / 4;
    const cardHeight = 22;

    metrics.slice(0, 4).forEach((m, idx) => {
      const x = margin + idx * (cardWidth + cardGap);
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(x, y, cardWidth, cardHeight, 2, 2, 'FD');

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(String(m.title || ''), x + 3, y + 6);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text(String(m.value || '0'), x + 3, y + 13.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(16, 185, 129);
      doc.text(String(m.change || ''), x + 3, y + 19);
    });

    y += cardHeight + 10;

    // Section 2: Revenue Trend & Category Breakdown (Optional)
    if (includeCharts) {
      ensureSpace(60);
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text(String(reportData?.trendTitle || 'Revenue Trend (Last 6 Months)'), margin, y);
      y += 6;

      if (revenueTrend.length > 0) {
        const maxVal = Math.max(...revenueTrend.map((r) => Number(r.amount) || 0), 1);
        const barMaxWidth = contentWidth - 52;

        revenueTrend.forEach((row) => {
          ensureSpace(9);
          const amt = Number(row.amount) || 0;
          const barW = Math.max((amt / maxVal) * barMaxWidth, amt > 0 ? 2 : 0);

          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8.5);
          doc.setTextColor(51, 65, 85);
          doc.text(String(row.month || ''), margin, y + 4);

          doc.setFillColor(241, 245, 249);
          doc.roundedRect(margin + 18, y, barMaxWidth, 5.5, 1.5, 1.5, 'F');

          if (barW > 0) {
            if (row.isCurrent) {
              doc.setFillColor(223, 168, 74);
            } else {
              doc.setFillColor(19, 29, 51);
            }
            doc.roundedRect(margin + 18, y, barW, 5.5, 1.5, 1.5, 'F');
          }

          doc.setFont('helvetica', 'bold');
          doc.setFontSize(8);
          doc.setTextColor(15, 23, 42);
          doc.text(
            String(row.displayAmount || `Rs. ${amt.toLocaleString()}`),
            pageWidth - margin,
            y + 4,
            { align: 'right' }
          );

          y += 8.5;
        });
      } else {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(8.5);
        doc.setTextColor(148, 163, 184);
        doc.text('No revenue trend data recorded for this period.', margin, y + 4);
        y += 10;
      }

      y += 6;

      // Revenue by Category
      ensureSpace(40);
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text('Revenue by Category', margin, y);
      y += 6;

      if (revenueByCategory.length > 0) {
        const barMaxWidth = contentWidth - 78;
        revenueByCategory.forEach((cat, idx) => {
          ensureSpace(10);
          const pct = Math.min(Math.max(Number(cat.percentage) || 0, 0), 100);
          const barW = (pct / 100) * barMaxWidth;

          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8.5);
          doc.setTextColor(51, 65, 85);
          doc.text(String(cat.name || 'Category').slice(0, 26), margin, y + 4);

          doc.setFillColor(241, 245, 249);
          doc.roundedRect(margin + 44, y, barMaxWidth, 5.5, 1.5, 1.5, 'F');

          if (barW > 0) {
            if (idx % 2 === 1) {
              doc.setFillColor(223, 168, 74);
            } else {
              doc.setFillColor(19, 29, 51);
            }
            doc.roundedRect(margin + 44, y, barW, 5.5, 1.5, 1.5, 'F');
          }

          doc.setFont('helvetica', 'bold');
          doc.setFontSize(8);
          doc.setTextColor(15, 23, 42);
          doc.text(
            `Rs. ${Number(cat.amount || 0).toLocaleString()} (${pct}%)`,
            pageWidth - margin,
            y + 4,
            { align: 'right' }
          );

          y += 9;
        });
      } else {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(8.5);
        doc.setTextColor(148, 163, 184);
        doc.text('No categorized revenue data recorded yet.', margin, y + 4);
        y += 10;
      }

      y += 6;
    }

    // Section 3: Top Selling Items Table (Optional)
    if (includeItemBreakdown) {
      ensureSpace(35);
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text('Top Selling Items', margin, y);
      y += 5;

      // Table Header
      doc.setFillColor(19, 29, 51);
      doc.rect(margin, y, contentWidth, 8, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.text('#', margin + 3, y + 5.3);
      doc.text('Item / Service', margin + 12, y + 5.3);
      doc.text('Category', margin + 100, y + 5.3);
      doc.text('Units', margin + 144, y + 5.3, { align: 'right' });
      doc.text('Revenue', pageWidth - margin - 3, y + 5.3, { align: 'right' });
      y += 8;

      if (topSellingItems.length > 0) {
        topSellingItems.forEach((item, idx) => {
          ensureSpace(8.5);
          if (idx % 2 === 1) {
            doc.setFillColor(248, 250, 252);
            doc.rect(margin, y, contentWidth, 8, 'F');
          }
          doc.setDrawColor(226, 232, 240);
          doc.line(margin, y + 8, margin + contentWidth, y + 8);

          doc.setTextColor(51, 65, 85);
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8.5);
          doc.text(String(idx + 1), margin + 3, y + 5.3);
          doc.text(String(item.name || '').slice(0, 46), margin + 12, y + 5.3);
          doc.text(String(item.category || '').slice(0, 22), margin + 100, y + 5.3);
          doc.text(String(item.unitsSold ?? 0), margin + 144, y + 5.3, { align: 'right' });

          doc.setFont('helvetica', 'bold');
          doc.setTextColor(15, 23, 42);
          doc.text(String(item.revenue || 'Rs. 0'), pageWidth - margin - 3, y + 5.3, {
            align: 'right',
          });
          y += 8;
        });
      } else {
        doc.setFillColor(248, 250, 252);
        doc.rect(margin, y, contentWidth, 10, 'F');
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(8.5);
        doc.setTextColor(148, 163, 184);
        doc.text('No paid sales items recorded for this period.', margin + 4, y + 6.5);
        y += 10;
      }
    }

    // Footer on all pages
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, pageHeight - 13, pageWidth - margin, pageHeight - 13);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(148, 163, 184);
      doc.text(
        'Generated by Pen Pal Plus Smart Bookshop & Printing Press Management System',
        margin,
        pageHeight - 8
      );
      doc.text(`Page ${i} of ${pageCount}`, pageWidth - margin, pageHeight - 8, { align: 'right' });
    }

    const fileName = `PenPalPlus_Sales_Report_${sanitizeFilename(currentPeriod)}.pdf`;
    doc.save(fileName);
  };

  const generateCsv = () => {
    const rows = [
      ['Pen Pal Plus (Pvt) Ltd - Sales & Analytics Report'],
      ['Period', currentPeriod],
      ['Timeframe', timeframe],
      ['Generated At', generatedAt],
      [],
      ['EXECUTIVE KPI SUMMARY'],
      ['Metric', 'Value', 'Summary'],
      ...metrics.map((m) => [m.title, m.value, m.change || '']),
    ];

    if (includeCharts) {
      rows.push(
        [],
        ['REVENUE TREND (LAST 6 MONTHS)'],
        ['Month', 'Revenue (LKR)', 'Formatted'],
        ...revenueTrend.map((r) => [r.month, r.amount, r.displayAmount])
      );

      rows.push(
        [],
        ['REVENUE BY CATEGORY'],
        ['Category', 'Revenue (LKR)', 'Share (%)'],
        ...revenueByCategory.map((c) => [c.name, c.amount, `${c.percentage}%`])
      );
    }

    if (includeItemBreakdown) {
      rows.push(
        [],
        ['TOP SELLING ITEMS'],
        ['Rank', 'Item / Service', 'Category', 'Units Sold', 'Revenue'],
        ...topSellingItems.map((item, idx) => [
          idx + 1,
          item.name,
          item.category,
          item.unitsSold,
          item.revenue,
        ])
      );
    }

    const csvContent = '\uFEFF' + rows.map((r) => r.map(escapeCsv).join(',')).join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `PenPalPlus_Sales_Report_${sanitizeFilename(currentPeriod)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const buildPrintableHtml = () => {
    const maxTrend = Math.max(...revenueTrend.map((r) => Number(r.amount) || 0), 1);

    const kpiHtml = metrics
      .slice(0, 4)
      .map(
        (m) => `
        <div class="kpi-card">
          <div class="kpi-title">${escapeHtml(m.title)}</div>
          <div class="kpi-value">${escapeHtml(m.value)}</div>
          <div class="kpi-sub">${escapeHtml(m.change || '')}</div>
        </div>`
      )
      .join('');

    const chartsHtml = includeCharts
      ? `
        <div class="section">
          <h2>${escapeHtml(reportData?.trendTitle || 'Revenue Trend (Last 6 Months)')}</h2>
          ${
            revenueTrend.length > 0
              ? revenueTrend
                  .map((r) => {
                    const amt = Number(r.amount) || 0;
                    const pct = amt > 0 ? Math.max(Math.round((amt / maxTrend) * 100), 2) : 0;
                    return `
                      <div class="bar-row">
                        <span class="bar-label">${escapeHtml(r.month)}</span>
                        <div class="bar-track">
                          <div class="bar-fill ${r.isCurrent ? 'gold' : ''}" style="width: ${pct}%"></div>
                        </div>
                        <span class="bar-val">${escapeHtml(r.displayAmount || `Rs. ${amt.toLocaleString()}`)}</span>
                      </div>`;
                  })
                  .join('')
              : '<p class="empty">No revenue trend data recorded for this period.</p>'
          }
        </div>

        <div class="section">
          <h2>Revenue by Category</h2>
          ${
            revenueByCategory.length > 0
              ? revenueByCategory
                  .map(
                    (c, idx) => `
                      <div class="bar-row">
                        <span class="bar-label wide">${escapeHtml(c.name)}</span>
                        <div class="bar-track">
                          <div class="bar-fill ${idx % 2 === 1 ? 'gold' : ''}" style="width: ${Math.min(
                      Math.max(Number(c.percentage) || 0, 0),
                      100
                    )}%"></div>
                        </div>
                        <span class="bar-val wide">Rs. ${Number(c.amount || 0).toLocaleString()} (${
                      c.percentage
                    }%)</span>
                      </div>`
                  )
                  .join('')
              : '<p class="empty">No categorized revenue recorded yet.</p>'
          }
        </div>`
      : '';

    const itemsHtml = includeItemBreakdown
      ? `
        <div class="section">
          <h2>Top Selling Items</h2>
          <table>
            <thead>
              <tr>
                <th style="width: 36px">#</th>
                <th>Item / Service</th>
                <th>Category</th>
                <th class="num">Units Sold</th>
                <th class="num">Revenue</th>
              </tr>
            </thead>
            <tbody>
              ${
                topSellingItems.length > 0
                  ? topSellingItems
                      .map(
                        (item, idx) => `
                        <tr>
                          <td>${idx + 1}</td>
                          <td>${escapeHtml(item.name)}</td>
                          <td>${escapeHtml(item.category)}</td>
                          <td class="num">${escapeHtml(item.unitsSold)}</td>
                          <td class="num bold">${escapeHtml(item.revenue)}</td>
                        </tr>`
                      )
                      .join('')
                  : '<tr><td colspan="5" class="empty">No paid sales items recorded for this period.</td></tr>'
              }
            </tbody>
          </table>
        </div>`
      : '';

    return `<!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Pen Pal Plus - Sales Report (${escapeHtml(currentPeriod)})</title>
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
            .header {
              background: #131d33;
              color: #ffffff;
              padding: 20px 24px;
              border-radius: 10px;
              border-bottom: 4px solid #dfa84a;
              display: flex;
              justify-content: space-between;
              align-items: center;
              margin-bottom: 22px;
            }
            .header h1 { margin: 0; font-size: 20px; }
            .header .sub { color: #dfa84a; font-size: 11px; font-weight: 700; letter-spacing: 0.5px; margin-top: 4px; }
            .header .addr { color: #cbd5e1; font-size: 11px; margin-top: 4px; }
            .header .meta { text-align: right; font-size: 11px; color: #cbd5e1; line-height: 1.6; }
            .header .meta strong { color: #ffffff; font-size: 13px; }
            .kpi-grid {
              display: grid;
              grid-template-columns: repeat(4, 1fr);
              gap: 12px;
              margin-bottom: 24px;
            }
            .kpi-card {
              background: #f8fafc;
              border: 1px solid #e2e8f0;
              border-radius: 8px;
              padding: 12px;
            }
            .kpi-title { font-size: 11px; color: #64748b; }
            .kpi-value { font-size: 18px; font-weight: 700; color: #0f172a; margin-top: 4px; }
            .kpi-sub { font-size: 10px; color: #059669; margin-top: 4px; }
            .section { margin-bottom: 22px; page-break-inside: avoid; }
            .section h2 {
              font-size: 13px;
              text-transform: uppercase;
              letter-spacing: 0.4px;
              color: #131d33;
              border-bottom: 1px solid #e2e8f0;
              padding-bottom: 6px;
              margin: 0 0 12px 0;
            }
            .bar-row { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; font-size: 12px; }
            .bar-label { width: 48px; color: #334155; flex-shrink: 0; }
            .bar-label.wide { width: 150px; }
            .bar-track { flex: 1; height: 10px; background: #f1f5f9; border-radius: 99px; overflow: hidden; }
            .bar-fill { height: 100%; background: #131d33; border-radius: 99px; }
            .bar-fill.gold { background: #dfa84a; }
            .bar-val { width: 84px; text-align: right; font-weight: 600; flex-shrink: 0; }
            .bar-val.wide { width: 130px; }
            table { width: 100%; border-collapse: collapse; font-size: 12px; }
            th { background: #131d33; color: #ffffff; text-align: left; padding: 8px 10px; font-size: 11px; }
            td { padding: 8px 10px; border-bottom: 1px solid #e2e8f0; color: #334155; }
            tr:nth-child(even) td { background: #f8fafc; }
            .num { text-align: right; }
            .bold { font-weight: 700; color: #0f172a; }
            .empty { color: #94a3b8; font-style: italic; font-size: 12px; }
            .footer {
              margin-top: 28px;
              padding-top: 10px;
              border-top: 1px solid #e2e8f0;
              font-size: 10px;
              color: #94a3b8;
              display: flex;
              justify-content: space-between;
            }
            @page { size: A4 portrait; margin: 12mm; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <h1>Pen Pal Plus (Pvt) Ltd</h1>
              <div class="sub">BOOKSHOP &amp; PRINTING PRESS — SALES &amp; ANALYTICS REPORT</div>
              <div class="addr">12 Kurunegala–Puttalam Rd, Kurunegala 60000</div>
            </div>
            <div class="meta">
              <div><strong>Period: ${escapeHtml(currentPeriod)}</strong></div>
              <div>View: ${escapeHtml(timeframe.charAt(0).toUpperCase() + timeframe.slice(1))}</div>
              <div>Generated: ${escapeHtml(generatedAt)}</div>
            </div>
          </div>

          <div class="kpi-grid">${kpiHtml}</div>
          ${chartsHtml}
          ${itemsHtml}

          <div class="footer">
            <span>Pen Pal Plus Smart Bookshop &amp; Printing Press Management System</span>
            <span>Printed on ${escapeHtml(generatedAt)}</span>
          </div>
        </body>
      </html>`;
  };

  const handleExport = () => {
    setIsExporting(true);
    try {
      if (format === 'pdf') {
        generatePdf();
      } else {
        generateCsv();
      }
      setIsExporting(false);
      setIsDone(true);
      setTimeout(() => {
        setIsDone(false);
        onClose();
      }, 1200);
    } catch (error) {
      console.error('Error exporting report:', error);
      setIsExporting(false);
    }
  };

  const handlePrint = () => {
    const html = buildPrintableHtml();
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <h3 className="font-serif font-bold text-xl text-slate-900">
              Export Sales Report
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Period: {currentPeriod}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isDone ? (
          <div className="py-8 flex flex-col items-center justify-center text-center">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 animate-in zoom-in-75 duration-200" />
            <h4 className="font-serif font-bold text-lg text-slate-900 mt-3">
              Report exported successfully!
            </h4>
            <p className="text-xs text-slate-500 mt-1">
              Your {format.toUpperCase()} file has been downloaded.
            </p>
          </div>
        ) : (
          <div className="py-4 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Export Format
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setFormat('pdf')}
                  className={`flex items-center gap-2.5 p-3 rounded-xl border text-xs font-medium transition-all ${
                    format === 'pdf'
                      ? 'border-[#131d33] bg-[#131d33]/5 text-[#131d33] font-semibold'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <FileText className="w-4 h-4 text-rose-500" />
                  <span>PDF Document</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFormat('csv')}
                  className={`flex items-center gap-2.5 p-3 rounded-xl border text-xs font-medium transition-all ${
                    format === 'csv'
                      ? 'border-[#131d33] bg-[#131d33]/5 text-[#131d33] font-semibold'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Download className="w-4 h-4 text-emerald-600" />
                  <span>CSV / Excel</span>
                </button>
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Report Inclusions
              </label>
              <label className="flex items-center gap-2.5 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeCharts}
                  onChange={(e) => setIncludeCharts(e.target.checked)}
                  className="rounded border-slate-300 text-[#131d33] focus:ring-[#131d33]"
                />
                Include revenue trend & category charts
              </label>
              <label className="flex items-center gap-2.5 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeItemBreakdown}
                  onChange={(e) => setIncludeItemBreakdown(e.target.checked)}
                  className="rounded border-slate-300 text-[#131d33] focus:ring-[#131d33]"
                />
                Include top selling items table
              </label>
            </div>

            <div className="flex items-center gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={handlePrint}
                className="px-3.5 py-2.5 border border-slate-200 hover:bg-slate-50 rounded-lg text-slate-700 text-xs font-medium flex items-center gap-1.5 transition-colors"
              >
                <Printer className="w-4 h-4 text-slate-500" />
                <span>Print</span>
              </button>

              <div className="flex-1">
                <Button
                  type="button"
                  onClick={handleExport}
                  isLoading={isExporting}
                  className="w-full !py-2.5 text-xs"
                >
                  Download {format.toUpperCase()}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ExportReportModal;
