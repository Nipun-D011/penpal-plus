import { useState, useRef, useEffect, useMemo } from 'react';
import { ChevronDown, User, Check, UserPlus } from 'lucide-react';

export const CustomerCombobox = ({
  id = 'customer-combobox',
  label = 'Customer Name / Organization',
  placeholder = 'Select existing customer or type a new name...',
  customers = [],
  value = '',
  selectedCustomerId = '',
  onChange,
  error,
  required = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredCustomers = useMemo(() => {
    const q = (value || '').toLowerCase().trim();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        (c.name || '').toLowerCase().includes(q) ||
        (c.phone || '').toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q)
    );
  }, [customers, value]);

  const exactMatch = useMemo(() => {
    const q = (value || '').toLowerCase().trim();
    if (!q) return null;
    return customers.find((c) => (c.name || '').toLowerCase().trim() === q) || null;
  }, [customers, value]);

  const handleInputChange = (e) => {
    const nextVal = e.target.value;
    const matched = customers.find(
      (c) => (c.name || '').toLowerCase().trim() === nextVal.toLowerCase().trim()
    );
    onChange({
      name: nextVal,
      customerId: matched ? matched.id : '',
    });
    setIsOpen(true);
  };

  const handleSelectCustomer = (cust) => {
    onChange({
      name: cust.name || '',
      customerId: cust.id || '',
    });
    setIsOpen(false);
  };

  return (
    <div className="space-y-1.5 text-left relative" ref={containerRef}>
      {label && (
        <label
          htmlFor={id}
          className="block text-xs font-semibold text-slate-800 uppercase tracking-wide"
        >
          {label}
          {required && <span className="text-red-500 ml-0.5">*</span>}
        </label>
      )}

      <div className="relative">
        <input
          id={id}
          type="text"
          autoComplete="off"
          value={value}
          onChange={handleInputChange}
          onFocus={() => setIsOpen(true)}
          placeholder={placeholder}
          className={`w-full pl-3.5 pr-9 py-2.5 bg-white border rounded-lg text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#131d33]/20 focus:border-[#131d33] transition-colors ${
            error ? 'border-red-400 focus:border-red-500 focus:ring-red-200' : 'border-slate-200'
          }`}
        />
        <button
          type="button"
          tabIndex={-1}
          onClick={() => setIsOpen((prev) => !prev)}
          className="absolute inset-y-0 right-0 px-2.5 flex items-center text-slate-400 hover:text-slate-700"
          aria-label="Toggle customer list"
        >
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`}
          />
        </button>
      </div>

      {isOpen && (
        <div className="absolute z-50 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-56 overflow-y-auto py-1">
          {filteredCustomers.length > 0 && (
            <>
              <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50/70">
                Registered Customers ({filteredCustomers.length})
              </div>
              {filteredCustomers.map((cust) => {
                const isSelected =
                  (selectedCustomerId && cust.id === selectedCustomerId) ||
                  (value && (cust.name || '').toLowerCase() === value.toLowerCase().trim());

                return (
                  <button
                    key={cust.id}
                    type="button"
                    onClick={() => handleSelectCustomer(cust)}
                    className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 hover:bg-amber-50/70 transition-colors ${
                      isSelected ? 'bg-amber-50/60' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-full bg-[#131d33]/10 text-[#131d33] flex items-center justify-center flex-shrink-0">
                        <User className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">
                          {cust.name}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {[cust.phone, cust.email].filter(Boolean).join(' · ') || 'Registered customer'}
                        </p>
                      </div>
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-[#d89727] flex-shrink-0" />}
                  </button>
                );
              })}
            </>
          )}

          {value.trim() && !exactMatch && (
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="w-full px-3 py-2 text-left flex items-center gap-2.5 border-t border-slate-100 hover:bg-slate-50 transition-colors"
            >
              <div className="w-7 h-7 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center flex-shrink-0">
                <UserPlus className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-800 truncate">
                  Use &ldquo;{value.trim()}&rdquo;
                </p>
                <p className="text-[11px] text-slate-500">
                  Walk-in / non-registered customer
                </p>
              </div>
            </button>
          )}

          {filteredCustomers.length === 0 && !value.trim() && (
            <div className="px-3 py-3 text-xs text-slate-400 text-center">
              No registered customers yet. Type any customer name to continue.
            </div>
          )}
        </div>
      )}

      {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
    </div>
  );
};

export default CustomerCombobox;
