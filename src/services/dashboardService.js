/**
 * Computes live operational dashboard metrics and summaries from Firestore datasets
 */

export const calculateDashboardMetrics = ({
  invoices = [],
  printJobs = [],
  inventory = [],
  orders = [],
}) => {
  // Exclude unpaid drafts from finalized sales revenue
  const finalizedInvoices = invoices.filter(
    (inv) =>
      !inv.isDraft &&
      (inv.status || '').toLowerCase() !== 'draft' &&
      (inv.status || '').toLowerCase() !== 'pending'
  );

  // 1. Calculate Today's Sales
  const totalSales = finalizedInvoices.reduce((sum, inv) => {
    const amt =
      Number(inv.numericAmount) ||
      Number(inv.totalDue) ||
      Number(String(inv.amount || '0').replace(/rs\.?/gi, '').replace(/[^0-9.]/g, '')) ||
      0;
    return sum + amt;
  }, 0);

  const todaySalesCount = finalizedInvoices.filter(
    (inv) =>
      inv.date === 'Today' ||
      inv.fullDate?.includes(
        new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
      )
  ).length;

  const todaySalesFormatted =
    totalSales > 0 ? `Rs. ${totalSales.toLocaleString()}` : 'Rs. 0';

  // 2. Calculate Active Print Jobs
  const activeJobs = printJobs.filter(
    (job) => job.status?.toLowerCase() !== 'completed' && job.status?.toLowerCase() !== 'delivered'
  );
  const dueTodayJobs = printJobs.filter((job) =>
    (job.timing || '').toLowerCase().includes('today')
  );

  // 3. Calculate Low Stock Items
  const lowStockList = inventory.filter((item) => {
    const stock = Number(item.stock) || 0;
    const reorder = Number(item.reorderLevel) || 0;
    return stock <= reorder;
  });

  // 4. Calculate Pending Orders
  const pendingOrdersList = orders.filter((o) =>
    ['new', 'processing'].includes((o.status || '').toLowerCase())
  );
  const newOrdersCount = orders.filter(
    (o) => (o.status || '').toLowerCase() === 'new'
  ).length;

  // 5. Print Job Status Breakdown
  const printJobStatuses = [
    {
      id: 'pending',
      label: 'Pending',
      count: printJobs.filter((j) => (j.status || '').toLowerCase() === 'pending').length,
      colorClass: 'bg-amber-100/70 text-amber-800 border-amber-200',
    },
    {
      id: 'prepress',
      label: 'Scanning / prepress',
      count: printJobs.filter((j) => (j.status || '').toLowerCase() === 'prepress').length,
      colorClass: 'bg-blue-100/70 text-blue-700 border-blue-200',
    },
    {
      id: 'printing',
      label: 'Printing',
      count: printJobs.filter((j) => (j.status || '').toLowerCase() === 'printing').length,
      colorClass: 'bg-orange-100/70 text-orange-800 border-orange-200',
    },
    {
      id: 'ready',
      label: 'Ready for collection',
      count: printJobs.filter((j) => (j.status || '').toLowerCase() === 'ready').length,
      colorClass: 'bg-emerald-100/70 text-emerald-800 border-emerald-200',
    },
  ];

  // 6. Recent Orders formatted
  const recentOrders = orders.slice(0, 5).map((ord) => ({
    id: ord.id,
    customer: ord.customer || ord.customerName || 'Customer',
    status: ord.status || 'New',
    statusVariant: (ord.status || 'new').toLowerCase(),
    amount: ord.amount || 'Rs. 0',
  }));

  // 7. Low Stock Alerts formatted
  const lowStockAlerts = lowStockList.slice(0, 5).map((item) => ({
    id: item.id,
    name: item.title,
    inStock: item.stock,
    reorderAt: item.reorderLevel,
  }));

  // 8. Sales Overview (live totals for Week, Month, and Year views)
  const now = new Date();
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const orderedDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const parseInvoiceAmount = (inv) =>
    Number(inv.numericAmount) ||
    Number(inv.totalDue) ||
    Number(String(inv.amount || '0').replace(/rs\.?/gi, '').replace(/[^0-9.]/g, '')) ||
    0;

  const parseInvoiceDate = (inv) => {
    if (inv.createdAt?.toDate) return inv.createdAt.toDate();
    if (inv.createdAt?.seconds) return new Date(inv.createdAt.seconds * 1000);
    if (inv.fullDate) {
      const parsed = new Date(inv.fullDate.split('·')[0].trim());
      if (!Number.isNaN(parsed.getTime())) return parsed;
    }
    return now;
  };

  // Current week range (Monday 00:00 to Sunday 23:59)
  const diffToMonday = (now.getDay() + 6) % 7;
  const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - diffToMonday, 0, 0, 0, 0);
  const endOfWeek = new Date(startOfWeek.getFullYear(), startOfWeek.getMonth(), startOfWeek.getDate() + 6, 23, 59, 59, 999);
  const todayDayName = dayNames[now.getDay()];

  const salesByDay = { Mon: 0, Tue: 0, Wed: 0, Thu: 0, Fri: 0, Sat: 0, Sun: 0 };

  // Current month weeks (Wk 1 .. Wk 4/5)
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  const currentMonthShort = monthNames[currentMonth];
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const weekBucketsCount = daysInMonth > 28 ? 5 : 4;
  const currentWeekOfMonth = Math.min(Math.ceil(now.getDate() / 7), weekBucketsCount);
  const salesByMonthWeek = Array.from({ length: weekBucketsCount }, (_, idx) => {
    const startDay = idx * 7 + 1;
    const endDay = Math.min((idx + 1) * 7, daysInMonth);
    return {
      day: `Wk ${idx + 1}`,
      tooltipLabel: `Week ${idx + 1} (${startDay}–${endDay} ${currentMonthShort})`,
      sales: 0,
      isHighlight: idx + 1 === currentWeekOfMonth,
    };
  });

  // Current year months (Jan .. Dec)
  const salesByMonth = monthNames.map((m, idx) => ({
    day: m,
    tooltipLabel: `${m} ${currentYear}`,
    sales: 0,
    isHighlight: idx === currentMonth,
  }));

  finalizedInvoices.forEach((inv) => {
    const amt = parseInvoiceAmount(inv);
    const d = parseInvoiceDate(inv);

    // Week bucket (only invoices within the current Mon-Sun week)
    if (d >= startOfWeek && d <= endOfWeek) {
      const key = dayNames[d.getDay()];
      if (salesByDay[key] !== undefined) {
        salesByDay[key] += amt;
      }
    }

    // Month bucket (current month & year)
    if (d.getFullYear() === currentYear && d.getMonth() === currentMonth) {
      const weekIdx = Math.min(Math.ceil(d.getDate() / 7), weekBucketsCount) - 1;
      if (salesByMonthWeek[weekIdx]) {
        salesByMonthWeek[weekIdx].sales += amt;
      }
    }

    // Year bucket (current year)
    if (d.getFullYear() === currentYear) {
      const mIdx = d.getMonth();
      if (salesByMonth[mIdx]) {
        salesByMonth[mIdx].sales += amt;
      }
    }
  });

  const liveWeeklySales = orderedDays.map((day) => ({
    day,
    tooltipLabel: day,
    sales: salesByDay[day],
    color: day === todayDayName ? '#e8a838' : '#131e36',
    isHighlight: day === todayDayName,
  }));

  const liveMonthlySales = salesByMonthWeek.map((entry) => ({
    ...entry,
    color: entry.isHighlight ? '#e8a838' : '#131e36',
  }));

  const liveYearlySales = salesByMonth.map((entry) => ({
    ...entry,
    color: entry.isHighlight ? '#e8a838' : '#131e36',
  }));

  return {
    metrics: {
      todaySales: {
        amount: todaySalesFormatted,
        subtext:
          todaySalesCount > 0
            ? `${todaySalesCount} invoice${todaySalesCount === 1 ? '' : 's'} today`
            : `${finalizedInvoices.length} finalized invoice${finalizedInvoices.length === 1 ? '' : 's'}`,
        isPositive: totalSales > 0,
      },
      activePrintJobs: {
        count: activeJobs.length,
        subtext: `${dueTodayJobs.length} due today`,
      },
      lowStockItems: {
        count: lowStockList.length,
        subtext: lowStockList.length > 0 ? 'needs reorder' : 'all stock healthy',
        isAlert: lowStockList.length > 0,
      },
      pendingOrders: {
        count: pendingOrdersList.length,
        subtext: `${newOrdersCount} awaiting confirmation`,
      },
    },
    weeklySalesData: liveWeeklySales,
    salesOverviewData: {
      Week: liveWeeklySales,
      Month: liveMonthlySales,
      Year: liveYearlySales,
    },
    printJobStatus: printJobStatuses,
    recentOrders,
    lowStockAlerts,
  };
};

/**
 * Computes live report metrics and category aggregations from invoices and orders
 */
export const calculateReportsMetrics = ({
  invoices = [],
  orders = [],
  timeframe = 'monthly',
}) => {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  const currentDate = now.getDate();

  const parseRecordDate = (record) => {
    if (record?.createdAt?.toDate) return record.createdAt.toDate();
    if (record?.createdAt?.seconds) return new Date(record.createdAt.seconds * 1000);
    if (record?.fullDate) {
      const parsed = new Date(String(record.fullDate).split('·')[0].trim());
      if (!Number.isNaN(parsed.getTime())) return parsed;
    }
    if (record?.date && record.date !== 'Today') {
      const parsed = new Date(record.date);
      if (!Number.isNaN(parsed.getTime())) return parsed;
    }
    return now;
  };

  const getInvoiceAmount = (inv) =>
    Number(inv.numericAmount) ||
    Number(inv.totalDue) ||
    Number(String(inv.amount || '0').replace(/rs\.?/gi, '').replace(/[^0-9.]/g, '')) ||
    0;

  const isInTimeframe = (record) => {
    const d = parseRecordDate(record);
    if (timeframe === 'daily') {
      return (
        record?.date === 'Today' ||
        (d.getFullYear() === currentYear &&
          d.getMonth() === currentMonth &&
          d.getDate() === currentDate)
      );
    }
    if (timeframe === 'monthly') {
      return d.getFullYear() === currentYear && d.getMonth() === currentMonth;
    }
    // yearly
    return d.getFullYear() === currentYear;
  };

  // Exclude unpaid drafts from financial reports
  const allFinalizedInvoices = invoices.filter(
    (inv) =>
      !inv.isDraft &&
      (inv.status || '').toLowerCase() !== 'draft' &&
      (inv.status || '').toLowerCase() !== 'pending'
  );

  // Scope invoices & orders to the selected timeframe (Daily / Monthly / Yearly)
  const finalizedInvoices = allFinalizedInvoices.filter(isInTimeframe);
  const scopedOrders = orders.filter(isInTimeframe);

  // Total Revenue from finalized invoices in selected timeframe
  const totalRev = finalizedInvoices.reduce((sum, inv) => sum + getInvoiceAmount(inv), 0);

  // Split into Print Job Revenue and Retail Sales based on invoice line items
  let printRev = 0;
  let retailRev = 0;
  const categoryMap = new Map();
  const itemSalesMap = new Map();

  finalizedInvoices.forEach((inv) => {
    if (Array.isArray(inv.items) && inv.items.length > 0) {
      inv.items.forEach((item) => {
        const itemAmt = Number(item.amount) || (Number(item.qty) || 1) * (Number(item.rate) || 0);
        const desc = item.description || 'General Item';

        const isPrint =
          desc.toLowerCase().includes('print') ||
          desc.toLowerCase().includes('lamination') ||
          desc.toLowerCase().includes('binding') ||
          desc.toLowerCase().includes('photocopy') ||
          desc.toLowerCase().includes('banner') ||
          desc.toLowerCase().includes('stamp') ||
          desc.toLowerCase().includes('cards');

        if (isPrint) {
          printRev += itemAmt;
        } else {
          retailRev += itemAmt;
        }

        const currentItem = itemSalesMap.get(desc) || {
          name: desc,
          unitsSold: 0,
          revenue: 0,
          category: isPrint ? 'Printing services' : 'Stationery & Books',
        };
        currentItem.unitsSold += Number(item.qty) || 1;
        currentItem.revenue += itemAmt;
        itemSalesMap.set(desc, currentItem);

        const catName = isPrint ? 'Printing services' : 'Stationery & Books';
        categoryMap.set(catName, (categoryMap.get(catName) || 0) + itemAmt);
      });
    } else {
      const invAmt = getInvoiceAmount(inv);
      retailRev += invAmt;
      if (invAmt > 0) {
        categoryMap.set('Retail Sales', (categoryMap.get('Retail Sales') || 0) + invAmt);
      }
    }
  });

  const ordersFulfilled = scopedOrders.filter(
    (o) => (o.status || '').toLowerCase() === 'delivered'
  ).length;

  const formatCurrency = (val) => {
    if (val >= 1000000) return `Rs. ${(val / 1000000).toFixed(2)}M`;
    if (val >= 1000) return `Rs. ${(val / 1000).toFixed(1)}K`;
    return `Rs. ${val.toLocaleString()}`;
  };

  // Build timeframe-specific revenue trend from live finalized invoices
  let revenueTrend = [];

  if (timeframe === 'daily') {
    const slots = [
      { label: '08–10', startHour: 0, endHour: 10 },
      { label: '10–12', startHour: 10, endHour: 12 },
      { label: '12–14', startHour: 12, endHour: 14 },
      { label: '14–16', startHour: 14, endHour: 16 },
      { label: '16–18', startHour: 16, endHour: 18 },
      { label: '18+', startHour: 18, endHour: 24 },
    ];
    const currentHour = now.getHours();
    const bucketTotals = slots.map((s) => ({
      month: s.label,
      amount: 0,
      isCurrent: currentHour >= s.startHour && currentHour < s.endHour,
    }));

    finalizedInvoices.forEach((inv) => {
      const d = parseRecordDate(inv);
      const hr = d.getHours();
      const idx = slots.findIndex((s) => hr >= s.startHour && hr < s.endHour);
      const targetIdx = idx >= 0 ? idx : bucketTotals.length - 1;
      bucketTotals[targetIdx].amount += getInvoiceAmount(inv);
    });

    revenueTrend = bucketTotals.map((b) => ({
      month: b.month,
      amount: b.amount,
      displayAmount: formatCurrency(b.amount),
      isCurrent: b.isCurrent,
    }));
  } else if (timeframe === 'yearly') {
    const trendYears = [];
    for (let i = 5; i >= 0; i--) {
      const yr = currentYear - i;
      trendYears.push({
        year: yr,
        month: String(yr),
        amount: 0,
        isCurrent: i === 0,
      });
    }

    allFinalizedInvoices.forEach((inv) => {
      const d = parseRecordDate(inv);
      const slot = trendYears.find((y) => y.year === d.getFullYear());
      if (slot) {
        slot.amount += getInvoiceAmount(inv);
      }
    });

    revenueTrend = trendYears.map((y) => ({
      month: y.month,
      amount: y.amount,
      displayAmount: formatCurrency(y.amount),
      isCurrent: y.isCurrent,
    }));
  } else {
    // Monthly: last 6 months trend
    const trendMonths = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(currentYear, currentMonth - i, 1);
      trendMonths.push({
        key: `${d.getFullYear()}-${d.getMonth()}`,
        month: d.toLocaleDateString('en-GB', { month: 'short' }),
        amount: 0,
        isCurrent: i === 0,
      });
    }

    allFinalizedInvoices.forEach((inv) => {
      const d = parseRecordDate(inv);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      const slot = trendMonths.find((m) => m.key === key);
      if (slot) {
        slot.amount += getInvoiceAmount(inv);
      }
    });

    revenueTrend = trendMonths.map((m) => ({
      month: m.month,
      amount: m.amount,
      displayAmount: formatCurrency(m.amount),
      isCurrent: m.isCurrent,
    }));
  }

  // Build category percentages from live revenue
  const categoryColors = ['#131d33', '#dfa84a', '#3b82f6', '#f97316'];
  const totalCatRev = Array.from(categoryMap.values()).reduce((a, b) => a + b, 0);
  const revenueByCategory = Array.from(categoryMap.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name, amount], idx) => ({
      id: `cat-${idx + 1}`,
      name,
      amount,
      percentage: totalCatRev > 0 ? Math.round((amount / totalCatRev) * 100) : 0,
      color: categoryColors[idx % categoryColors.length],
    }));

  const topSellingItems = Array.from(itemSalesMap.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5)
    .map((item, idx) => ({
      id: `top-${idx + 1}`,
      name: item.name,
      category: item.category,
      unitsSold: item.unitsSold,
      revenue: `Rs. ${item.revenue.toLocaleString()}`,
    }));

  return {
    label:
      timeframe === 'daily'
        ? now.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
        : timeframe === 'yearly'
        ? `${currentYear}`
        : `${now.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}`,
    trendTitle:
      timeframe === 'daily'
        ? "Today's hourly revenue"
        : timeframe === 'yearly'
        ? 'Revenue trend – last 6 years'
        : 'Revenue trend – last 6 months',
    topItemsTitle: `Top selling items (${timeframe})`,
    metrics: [
      {
        id: 'total-revenue',
        title: 'Total revenue',
        value: formatCurrency(totalRev),
        rawAmount: totalRev,
        change: `${finalizedInvoices.length} paid invoice${finalizedInvoices.length === 1 ? '' : 's'}`,
        period: '',
        trend: 'up',
      },
      {
        id: 'print-job-revenue',
        title: 'Print job revenue',
        value: formatCurrency(printRev),
        rawAmount: printRev,
        change: totalRev > 0 ? `${Math.round((printRev / totalRev) * 100)}% share` : '0% share',
        trend: 'up',
      },
      {
        id: 'retail-sales',
        title: 'Retail sales',
        value: formatCurrency(retailRev),
        rawAmount: retailRev,
        change: totalRev > 0 ? `${Math.round((retailRev / totalRev) * 100)}% share` : '0% share',
        trend: 'up',
      },
      {
        id: 'orders-fulfilled',
        title: 'Orders fulfilled',
        value: String(ordersFulfilled),
        change: `${scopedOrders.length} order${scopedOrders.length === 1 ? '' : 's'} in period`,
        trend: 'up',
      },
    ],
    revenueTrend,
    revenueByCategory,
    topSellingItems,
  };
};
