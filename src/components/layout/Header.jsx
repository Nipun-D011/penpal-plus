import { useState, useRef, useEffect, useMemo } from 'react';
import {
  Search,
  Bell,
  Menu,
  LogOut,
  User,
  AlertTriangle,
  Printer,
  Layers,
  Package,
  Users,
  X,
  Mail,
  Phone,
  Building2,
  ShieldCheck,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import BrandLogo from '../common/BrandLogo';
import { subscribeToInventory } from '../../services/inventoryService';
import { subscribeToPrintJobs } from '../../services/printJobService';
import { subscribeToCustomers } from '../../services/customerService';
import { subscribeToOrders } from '../../services/orderService';

export const Header = ({
  onToggleSidebar,
  title = 'Dashboard',
  subtitle = '',
  actions = null,
}) => {
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  const [inventory, setInventory] = useState([]);
  const [printJobs, setPrintJobs] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [orders, setOrders] = useState([]);

  const dropdownRef = useRef(null);
  const notifRef = useRef(null);
  const searchRef = useRef(null);

  const navigate = useNavigate();
  const { logout, user } = useAuth();

  // Only subscribe to live global search & notification data when default header controls are shown
  useEffect(() => {
    if (actions) return undefined;

    const unsubInventory = subscribeToInventory((data) => setInventory(data || []));
    const unsubJobs = subscribeToPrintJobs((data) => setPrintJobs(data || []));
    const unsubCustomers = subscribeToCustomers((data) => setCustomers(data || []));
    const unsubOrders = subscribeToOrders((data) => setOrders(data || []));

    return () => {
      unsubInventory();
      unsubJobs();
      unsubCustomers();
      unsubOrders();
    };
  }, [actions]);

  // Close popovers on click outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    setProfileOpen(false);
    setProfileModalOpen(false);
    logout();
    navigate('/login');
  };

  const userInitials = user?.name
    ? user.name
        .trim()
        .split(/\s+/)
        .map((part) => part[0])
        .join('')
        .toUpperCase()
        .substring(0, 2)
    : 'PP';

  // Live operational notifications (low stock + active print jobs due today / ready)
  const notifications = useMemo(() => {
    const items = [];

    inventory.forEach((item) => {
      const stock = Number(item.stock) || 0;
      const reorder = Number(item.reorderLevel) || 0;
      if (stock <= reorder) {
        items.push({
          id: `stock-${item.id}`,
          type: 'stock',
          title: stock === 0 ? `Out of stock: ${item.title}` : `Low stock: ${item.title}`,
          detail: `${stock} left (reorder at ${reorder})`,
          path: '/inventory',
        });
      }
    });

    printJobs.forEach((job) => {
      const status = (job.status || '').toLowerCase();
      if (status === 'ready') {
        items.push({
          id: `job-ready-${job.id}`,
          type: 'job',
          title: `Ready for pickup: ${job.title}`,
          detail: `${job.customer || 'Customer'} · ${job.id}`,
          path: '/print-jobs',
        });
      } else if (
        status !== 'completed' &&
        status !== 'delivered' &&
        (job.timing || '').toLowerCase().includes('today')
      ) {
        items.push({
          id: `job-due-${job.id}`,
          type: 'job',
          title: `Due today: ${job.title}`,
          detail: `${job.customer || 'Customer'} · ${job.timing}`,
          path: '/print-jobs',
        });
      }
    });

    return items.slice(0, 8);
  }, [inventory, printJobs]);

  // Live global search matches across inventory, print jobs, orders, and customers
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];

    const results = [];

    inventory.forEach((item) => {
      if (
        (item.title || '').toLowerCase().includes(q) ||
        (item.code || '').toLowerCase().includes(q) ||
        (item.category || '').toLowerCase().includes(q)
      ) {
        results.push({
          id: `inv-${item.id}`,
          category: 'Inventory',
          title: item.title,
          subtitle: `${item.code || ''} · Stock: ${item.stock ?? 0}`,
          path: '/inventory',
          icon: Layers,
        });
      }
    });

    printJobs.forEach((job) => {
      if (
        (job.title || '').toLowerCase().includes(q) ||
        (job.id || '').toLowerCase().includes(q) ||
        (job.customer || '').toLowerCase().includes(q)
      ) {
        results.push({
          id: `job-${job.id}`,
          category: 'Print Job',
          title: `${job.id} · ${job.title}`,
          subtitle: `${job.customer || 'Customer'} · ${job.status || 'Pending'}`,
          path: '/print-jobs',
          icon: Printer,
        });
      }
    });

    orders.forEach((ord) => {
      if (
        (ord.id || '').toLowerCase().includes(q) ||
        (ord.customer || ord.customerName || '').toLowerCase().includes(q)
      ) {
        results.push({
          id: `ord-${ord.id}`,
          category: 'Order',
          title: `${ord.id} · ${ord.customer || ord.customerName || 'Customer'}`,
          subtitle: `${ord.status || 'New'} · ${ord.amount || 'Rs. 0'}`,
          path: '/orders',
          icon: Package,
        });
      }
    });

    customers.forEach((cust) => {
      if (
        (cust.name || '').toLowerCase().includes(q) ||
        (cust.email || '').toLowerCase().includes(q) ||
        (cust.phone || '').toLowerCase().includes(q)
      ) {
        results.push({
          id: `cust-${cust.id}`,
          category: 'Customer',
          title: cust.name,
          subtitle: cust.email || cust.phone || 'Registered customer',
          path: '/customers',
          icon: Users,
        });
      }
    });

    return results.slice(0, 8);
  }, [searchQuery, inventory, printJobs, orders, customers]);

  const handleSelectResult = (path) => {
    setSearchQuery('');
    setSearchOpen(false);
    navigate(path);
  };

  return (
    <>
      <header className="bg-[#f8fafc] border-b border-slate-200/70 py-4 px-6 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-4 flex-shrink-0 z-30">
        {/* Title & Brand Logo */}
        <div className="flex items-center gap-3">
          {/* Mobile menu trigger */}
          <button
            type="button"
            onClick={onToggleSidebar}
            className="p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-200/60 lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3.5">
            <div className="lg:hidden flex-shrink-0">
              <BrandLogo size="sm" variant="light" />
            </div>

            <div>
              <h1 className="text-lg lg:text-[26px] font-serif font-bold text-slate-900 tracking-tight leading-tight">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs text-slate-500 font-normal mt-0.5 hidden sm:block">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Right actions: either custom actions or default search/notification/avatar */}
        {actions ? (
          <div className="flex items-center gap-3 self-end md:self-auto">
            {actions}
          </div>
        ) : (
          <div className="flex items-center gap-3.5 self-end md:self-auto w-full md:w-auto">
            {/* Global Live Search input */}
            <div className="relative flex-1 md:w-64 lg:w-72" ref={searchRef}>
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                placeholder="Search books, jobs, customers..."
                className="w-full pl-9 pr-8 py-2 bg-white border border-slate-200/90 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#131d33]/15 focus:border-[#131d33] transition-all shadow-sm"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSearchOpen(false);
                  }}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}

              {/* Search Results Popover */}
              {searchOpen && searchQuery.trim().length > 0 && (
                <div className="absolute left-0 right-0 mt-2 bg-white rounded-xl shadow-xl border border-slate-200/90 py-1.5 z-50 max-h-80 overflow-y-auto animate-in fade-in slide-in-from-top-1 duration-150">
                  {searchResults.length > 0 ? (
                    searchResults.map((res) => {
                      const Icon = res.icon;
                      return (
                        <button
                          key={res.id}
                          type="button"
                          onClick={() => handleSelectResult(res.path)}
                          className="w-full px-3.5 py-2.5 text-left hover:bg-slate-50 flex items-center gap-3 transition-colors"
                        >
                          <div className="w-7 h-7 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center flex-shrink-0">
                            <Icon className="w-3.5 h-3.5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold text-slate-900 truncate">
                              {res.title}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {res.subtitle}
                            </div>
                          </div>
                          <span className="text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 flex-shrink-0">
                            {res.category}
                          </span>
                        </button>
                      );
                    })
                  ) : (
                    <div className="px-4 py-5 text-center text-xs text-slate-400">
                      No matching books, print jobs, orders, or customers found.
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Live Notifications Bell */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen(!notifOpen);
                  setProfileOpen(false);
                }}
                className="relative p-2 rounded-full bg-white border border-slate-200/90 text-slate-600 hover:bg-slate-100/80 transition-colors flex-shrink-0 shadow-sm cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {notifications.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full ring-2 ring-white" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-slate-200/90 overflow-hidden z-50 animate-in fade-in slide-in-from-top-1 duration-150">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">
                      Shop Alerts & Notifications
                    </span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                      {notifications.length} active
                    </span>
                  </div>

                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length > 0 ? (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            navigate(n.path);
                          }}
                          className="w-full px-4 py-3 text-left hover:bg-slate-50 flex items-start gap-3 transition-colors"
                        >
                          <div
                            className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 ${
                              n.type === 'stock'
                                ? 'bg-amber-50 text-amber-600'
                                : 'bg-blue-50 text-blue-600'
                            }`}
                          >
                            {n.type === 'stock' ? (
                              <AlertTriangle className="w-3.5 h-3.5" />
                            ) : (
                              <Printer className="w-3.5 h-3.5" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-slate-800 truncate">
                              {n.title}
                            </p>
                            <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                              {n.detail}
                            </p>
                          </div>
                        </button>
                      ))
                    ) : (
                      <div className="px-4 py-6 text-center text-xs text-slate-400">
                        All caught up — no low-stock or urgent job alerts.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User avatar with dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(!profileOpen);
                  setNotifOpen(false);
                }}
                className="w-8 h-8 rounded-full bg-[#131d33] text-white flex items-center justify-center font-semibold text-xs shadow-sm flex-shrink-0 hover:ring-2 hover:ring-[#131d33]/30 transition-all focus:outline-none cursor-pointer"
                aria-label="User menu"
              >
                {userInitials}
              </button>

              {/* Profile Dropdown Menu */}
              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-slate-200/90 py-1 z-50 text-slate-800 animate-in fade-in slide-in-from-top-1 duration-150">
                  <div className="px-4 py-3 border-b border-slate-100">
                    <p className="text-xs font-semibold text-slate-900 leading-none">
                      {user?.name || 'Pen Pal Plus User'}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1 truncate">
                      {user?.email || ''}
                    </p>
                    <span className="inline-block mt-2 px-2 py-0.5 bg-amber-50 border border-amber-200 text-amber-800 rounded text-[10px] font-semibold uppercase">
                      {user?.role || 'Staff'}
                    </span>
                  </div>

                  <div className="py-1 border-b border-slate-100 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        setProfileModalOpen(true);
                      }}
                      className="w-full px-4 py-2 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 transition-colors cursor-pointer"
                    >
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      <span>Profile details</span>
                    </button>
                  </div>

                  <div className="py-1">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full px-4 py-2 text-left text-xs font-medium text-red-600 hover:bg-red-50 flex items-center gap-2.5 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5 text-red-500" />
                      <span>Log out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Account Profile Modal */}
      {profileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-[#131d33] text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#dfa84a] text-[#131d33] font-bold text-sm flex items-center justify-center">
                  {userInitials}
                </div>
                <div>
                  <h3 className="font-serif font-bold text-base leading-tight">
                    {user?.name || 'Pen Pal Plus User'}
                  </h3>
                  <span className="text-[11px] text-[#dfa84a] font-semibold uppercase tracking-wide">
                    {user?.role || 'Staff'} Account
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setProfileModalOpen(false)}
                className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-3.5 text-xs">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                <Mail className="w-4 h-4 text-slate-400 flex-shrink-0" />
                <div>
                  <span className="block text-[10px] font-semibold uppercase text-slate-400">
                    Email Address
                  </span>
                  <span className="font-medium text-slate-800">{user?.email || '—'}</span>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                <ShieldCheck className="w-4 h-4 text-slate-400 flex-shrink-0" />
                <div>
                  <span className="block text-[10px] font-semibold uppercase text-slate-400">
                    Role & Access Level
                  </span>
                  <span className="font-medium text-slate-800">
                    {user?.role || 'Staff'}
                    {user?.department ? ` · ${user.department}` : ''}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                <Phone className="w-4 h-4 text-slate-400 flex-shrink-0" />
                <div>
                  <span className="block text-[10px] font-semibold uppercase text-slate-400">
                    Phone Number
                  </span>
                  <span className="font-medium text-slate-800">
                    {user?.phoneNumber || 'Not provided'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                <Building2 className="w-4 h-4 text-slate-400 flex-shrink-0" />
                <div>
                  <span className="block text-[10px] font-semibold uppercase text-slate-400">
                    Organization
                  </span>
                  <span className="font-medium text-slate-800">
                    {user?.businessName || 'PEN PAL PLUS (PVT) LTD'}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setProfileModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold bg-[#131d33] hover:bg-[#1e2d4d] text-white rounded-lg transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Header;
