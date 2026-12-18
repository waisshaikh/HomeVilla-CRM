import { Link } from 'react-router-dom';
import { ArrowUpRight, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';

const SALE_BUDGET_OPTIONS = [
  { value: '', label: 'Any Budget' },
  { value: '0-10000000', label: 'Under ₹1 Cr' },
  { value: '10000000-30000000', label: '₹1 Cr – ₹3 Cr' },
  { value: '30000000-60000000', label: '₹3 Cr – ₹6 Cr' },
  { value: '60000000-', label: '₹6 Cr & Above' },
];

const RENT_BUDGET_OPTIONS = [
  { value: '', label: 'Any Monthly Rent' },
  { value: '0-75000', label: 'Under ₹75,000 / mo' },
  { value: '75000-150000', label: '₹75,000 – ₹1.5L / mo' },
  { value: '150000-', label: '₹1.5L+ / mo' },
];

export default function PropertySearchSection({
  filters,
  onChangeFilters,
  onSubmitSearch,
  onResetFilters,
  catalogHref,
}) {
  const budgetOptions = filters.listingType === 'RENT' ? RENT_BUDGET_OPTIONS : SALE_BUDGET_OPTIONS;

  return (
    <section id="property-search" className="py-12 sm:py-16 border-b border-[var(--hv-border)] bg-[var(--hv-bg)]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--hv-accent)]">
              Find Verified Homes &amp; Commercial Estates
            </p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-tight">
              Search Homevilla Portfolio
            </h2>
          </div>
          <Link
            to={catalogHref}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--hv-accent)] hover:underline"
          >
            Open Full Filter Catalog
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <form
          onSubmit={onSubmitSearch}
          className="rounded-2xl border border-[var(--hv-border)] bg-[var(--hv-card)] p-4 sm:p-6 shadow-[var(--hv-shadow)] space-y-4"
        >
          {/* Buy / Rent Switcher + Quick Location Hint */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-lg border border-[var(--hv-border)] bg-[var(--hv-surface-subtle)] p-1">
              {[
                { value: '', label: 'All Listings' },
                { value: 'SALE', label: 'Buy' },
                { value: 'RENT', label: 'Rent' },
              ].map((opt) => {
                const active = filters.listingType === opt.value;
                return (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => onChangeFilters({ listingType: opt.value, budgetRange: '' })}
                    className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[var(--hv-accent)] text-white shadow-xs'
                        : 'text-[var(--hv-text-muted)] hover:text-[var(--hv-text)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 text-xs text-[var(--hv-text-muted)]">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--hv-accent)]" />
              <span>Every listing is RERA-checked &amp; office-approved</span>
            </div>
          </div>

          {/* Main Filter Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <div className="lg:col-span-2">
              <label className="block text-[11px] font-medium text-[var(--hv-text-muted)] mb-1">
                Location, City or Locality
              </label>
              <div className="relative">
                <Search className="h-4 w-4 text-[var(--hv-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={filters.search}
                  onChange={(e) => onChangeFilters({ search: e.target.value, city: '' })}
                  placeholder="e.g. Bandra West, Worli, Baner, Mumbai..."
                  className="w-full h-10 rounded-lg border border-[var(--hv-border)] bg-[var(--hv-bg)] pl-9 pr-3 text-sm text-[var(--hv-text)] placeholder:text-[var(--hv-text-muted)] focus:outline-none focus:border-[var(--hv-accent)]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[var(--hv-text-muted)] mb-1">
                Property Type
              </label>
              <select
                value={filters.propertyType}
                onChange={(e) => onChangeFilters({ propertyType: e.target.value })}
                className="w-full h-10 rounded-lg border border-[var(--hv-border)] bg-[var(--hv-bg)] px-3 text-sm text-[var(--hv-text)] focus:outline-none focus:border-[var(--hv-accent)]"
              >
                <option value="">All Types</option>
                <option value="APARTMENT">Apartment</option>
                <option value="VILLA">Villa &amp; Bungalow</option>
                <option value="PENTHOUSE">Penthouse</option>
                <option value="COMMERCIAL">Commercial / Office</option>
                <option value="ROW_HOUSE">Row House</option>
                <option value="PLOT">Land / Plot</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[var(--hv-text-muted)] mb-1">
                Budget Range
              </label>
              <select
                value={filters.budgetRange}
                onChange={(e) => onChangeFilters({ budgetRange: e.target.value })}
                className="w-full h-10 rounded-lg border border-[var(--hv-border)] bg-[var(--hv-bg)] px-3 text-sm text-[var(--hv-text)] focus:outline-none focus:border-[var(--hv-accent)]"
              >
                {budgetOptions.map((opt) => (
                  <option key={opt.label} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[var(--hv-text-muted)] mb-1">
                Bedrooms
              </label>
              <select
                value={filters.bedrooms}
                onChange={(e) => onChangeFilters({ bedrooms: e.target.value })}
                className="w-full h-10 rounded-lg border border-[var(--hv-border)] bg-[var(--hv-bg)] px-3 text-sm text-[var(--hv-text)] focus:outline-none focus:border-[var(--hv-accent)]"
              >
                <option value="">Any BHK</option>
                <option value="1">1 BHK</option>
                <option value="2">2 BHK</option>
                <option value="3">3 BHK</option>
                <option value="4+">4+ BHK</option>
              </select>
            </div>

            <div className="flex items-end gap-2">
              <button
                type="submit"
                className="flex-1 h-10 inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--hv-accent)] px-4 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[var(--hv-accent-hover)] transition-colors"
              >
                <Search className="h-3.5 w-3.5" />
                Search
              </button>
              <button
                type="button"
                onClick={onResetFilters}
                title="Reset filters"
                aria-label="Reset search filters"
                className="h-10 w-10 shrink-0 inline-flex items-center justify-center rounded-lg border border-[var(--hv-border)] bg-[var(--hv-bg)] text-[var(--hv-text-muted)] hover:text-[var(--hv-text)] transition-colors"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
