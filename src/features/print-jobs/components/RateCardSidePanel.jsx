import { useState, useMemo } from 'react';
import { Tag, Search, X, Calculator, Check } from 'lucide-react';

const parseRateNumber = (raw, fallbackStr) => {
  if (typeof raw === 'number' && !Number.isNaN(raw)) return raw;
  const cleaned = String(fallbackStr ?? '0')
    .replace(/rs\.?/gi, '')
    .replace(/[^0-9.]/g, '');
  const parsed = parseFloat(cleaned);
  return Number.isNaN(parsed) ? 0 : parsed;
};

const parseBulkThreshold = (thresholdStr, bulkRateStr) => {
  const source = thresholdStr || bulkRateStr || '';
  const match = String(source).match(/(\d+)\s*\+/);
  return match ? parseInt(match[1], 10) : null;
};

export const RateCardSidePanel = ({
  rateCards = [],
  onClose,
  onApplyAmount = null,
}) => {
  const [search, setSearch] = useState('');
  const [selectedRateId, setSelectedRateId] = useState(null);
  const [qty, setQty] = useState('1');

  const filteredRates = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rateCards;
    return rateCards.filter(
      (rc) =>
        (rc.service || '').toLowerCase().includes(q) ||
        (rc.unit || '').toLowerCase().includes(q)
    );
  }, [rateCards, search]);

  const computeCalculation = (rc, rawQty) => {
    const numQty = parseFloat(rawQty) || 0;
    const stdRate = parseRateNumber(rc.rawStandardRate, rc.standardRate);
    const bulkRate =
      rc.rawBulkRate != null
        ? Number(rc.rawBulkRate)
        : rc.bulkRate && rc.bulkRate !== '—'
        ? parseRateNumber(null, String(rc.bulkRate).split('(')[0])
        : null;
    const threshold = parseBulkThreshold(rc.bulkThreshold, rc.bulkRate);

    const usesBulk =
      bulkRate != null && bulkRate > 0 && threshold != null && numQty >= threshold;
    const activeRate = usesBulk ? bulkRate : stdRate;

    // Handle "Per 100" unit pricing (e.g. Business cards Rs. 1,500 per 100)
    const perMatch = String(rc.unit || '').match(/per\s+(\d+)/i);
    const divisor = perMatch ? parseInt(perMatch[1], 10) : 1;

    const total = numQty > 0 ? Math.round(((numQty / divisor) * activeRate) * 100) / 100 : 0;

    return { numQty, activeRate, usesBulk, divisor, total };
  };

  return (
    <div className="bg-white rounded-2xl w-full lg:w-80 xl:w-96 shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[85vh] animate-in fade-in slide-in-from-left-2 duration-150">
      {/* Header */}
      <div className="bg-[#131d33] text-white px-5 py-4 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#dfa84a]/20 border border-[#dfa84a]/40 flex items-center justify-center flex-shrink-0">
            <Tag className="w-4 h-4 text-[#dfa84a]" />
          </div>
          <div className="text-left">
            <h4 className="font-serif font-bold text-sm leading-tight">
              Current Rate Card
            </h4>
            <p className="text-[11px] text-slate-300 mt-0.5">
              Live printing prices set by Admin
            </p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rate card panel"
            className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Search */}
      <div className="p-3 border-b border-slate-100 bg-slate-50/70 flex-shrink-0">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter printing service..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#131d33]/15 focus:border-[#131d33]"
          />
        </div>
      </div>

      {/* Rate List */}
      <div className="flex-1 overflow-y-auto divide-y divide-slate-100 p-2 space-y-1">
        {filteredRates.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-400">
            No rate card services found.
          </div>
        ) : (
          filteredRates.map((rc) => {
            const isSelected = selectedRateId === rc.id;
            const calc = isSelected ? computeCalculation(rc, qty) : null;
            const hasBulk = rc.bulkRate && rc.bulkRate !== '—';

            return (
              <div
                key={rc.id}
                className={`rounded-xl border transition-all ${
                  isSelected
                    ? 'border-[#dfa84a] bg-amber-50/40 shadow-xs'
                    : 'border-transparent hover:bg-slate-50'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    if (isSelected) {
                      setSelectedRateId(null);
                    } else {
                      setSelectedRateId(rc.id);
                      const perMatch = String(rc.unit || '').match(/per\s+(\d+)/i);
                      setQty(perMatch ? perMatch[1] : '1');
                    }
                  }}
                  className="w-full p-2.5 text-left flex items-start justify-between gap-2 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 leading-snug">
                      {rc.service}
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      {rc.unit}
                      {hasBulk && (
                        <span className="ml-1.5 text-emerald-700 font-medium">
                          · Bulk: {rc.bulkRate}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <span className="text-xs font-mono font-bold text-[#131d33] block">
                      {rc.standardRate}
                    </span>
                    <span className="text-[10px] text-amber-700 font-medium">
                      {isSelected ? 'Hide calc' : 'Calculate'}
                    </span>
                  </div>
                </button>

                {/* Inline Quick Calculator */}
                {isSelected && calc && (
                  <div className="px-2.5 pb-2.5 pt-1 border-t border-amber-200/60 space-y-2">
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1.5 flex-1">
                        <Calculator className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                        <label className="text-[11px] text-slate-600 font-medium whitespace-nowrap">
                          Qty:
                        </label>
                        <input
                          type="number"
                          min="1"
                          value={qty}
                          onChange={(e) => setQty(e.target.value)}
                          className="w-20 px-2 py-1 text-xs font-mono bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-[#131d33]"
                        />
                      </div>

                      <div className="text-right">
                        <span className="text-xs font-mono font-bold text-slate-900">
                          Rs. {calc.total.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] text-slate-500">
                        {calc.usesBulk ? (
                          <span className="text-emerald-700 font-semibold">
                            Bulk rate (Rs. {calc.activeRate}) applied
                          </span>
                        ) : (
                          <span>
                            {calc.divisor > 1
                              ? `(${calc.numQty}/${calc.divisor}) × Rs. ${calc.activeRate}`
                              : `${calc.numQty} × Rs. ${calc.activeRate}`}
                          </span>
                        )}
                      </span>

                      {onApplyAmount && (
                        <button
                          type="button"
                          disabled={calc.total <= 0}
                          onClick={() => onApplyAmount(calc.total)}
                          className="px-2.5 py-1 bg-[#131d33] hover:bg-[#1e2d4d] disabled:opacity-40 text-white text-[11px] font-semibold rounded-md flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Check className="w-3 h-3" />
                          <span>Use amount</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Footer note */}
      <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 text-[10px] text-slate-500 flex-shrink-0">
        Click any service above to calculate quantity &amp; bulk discounts automatically.
      </div>
    </div>
  );
};

export default RateCardSidePanel;
