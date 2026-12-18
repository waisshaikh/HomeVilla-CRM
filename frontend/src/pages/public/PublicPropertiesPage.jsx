import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Building2, MapPin, RotateCcw, Search } from 'lucide-react';
import api, { resolveMediaUrl } from '../../services/api';
import { formatPropertyPrice, humanizeEnum } from '../../utils/formatters';
import Badge from '../../components/ui/Badge';
import EmptyState from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';

const SALE_BUDGET_OPTIONS = [
  { value: '', label: 'Any Budget' },
  { value: '0-10000000', label: 'Under ₹1 Cr' },
  { value: '10000000-30000000', label: '₹1 Cr – ₹3 Cr' },
  { value: '30000000-60000000', label: '₹3 Cr – ₹6 Cr' },
  { value: '60000000-', label: '₹6 Cr & Above' },
];

const RENT_BUDGET_OPTIONS = [
  { value: '', label: 'Any Rent' },
  { value: '0-75000', label: 'Under ₹75K / mo' },
  { value: '75000-150000', label: '₹75K – ₹1.5L / mo' },
  { value: '150000-', label: '₹1.5L+ / mo' },
];

function extractFiltersFromParams(sp) {
  const minP = sp.get('minPrice') || '';
  const maxP = sp.get('maxPrice') || '';
  return {
    search: sp.get('search') || sp.get('city') || '',
    listingType: sp.get('listingType') || '',
    propertyType: sp.get('propertyType') || '',
    bedrooms: sp.get('bedrooms') || '',
    budgetRange: sp.get('budgetRange') || (minP || maxP ? `${minP}-${maxP}` : ''),
  };
}

export default function PublicPropertiesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const paramKey = searchParams.toString();

  const [prevParamKey, setPrevParamKey] = useState(paramKey);
  const [draft, setDraft] = useState(() => extractFiltersFromParams(searchParams));
  const [properties, setProperties] = useState([]);
  const [loadedKey, setLoadedKey] = useState('');

  if (prevParamKey !== paramKey) {
    setPrevParamKey(paramKey);
    setDraft(extractFiltersFromParams(searchParams));
  }

  useEffect(() => {
    const active = extractFiltersFromParams(new URLSearchParams(paramKey));
    let cancelled = false;

    const params = {};
    if (active.search.trim()) params.search = active.search.trim();
    if (active.listingType) params.listingType = active.listingType;
    if (active.propertyType) params.propertyType = active.propertyType;
    if (active.bedrooms) params.bedrooms = active.bedrooms;
    if (active.budgetRange) {
      const [lo, hi] = active.budgetRange.split('-');
      if (lo) params.minPrice = lo;
      if (hi) params.maxPrice = hi;
    }

    api
      .get('/public/properties', { params })
      .then((res) => {
        if (!cancelled) setProperties(res.data.data || []);
      })
      .catch(() => {
        if (!cancelled) setProperties([]);
      })
      .finally(() => {
        if (!cancelled) setLoadedKey(paramKey);
      });

    return () => {
      cancelled = true;
    };
  }, [paramKey]);

  const loading = loadedKey !== paramKey;

  const onSearchSubmit = (e) => {
    e.preventDefault();
    const next = {};
    if (draft.search.trim()) next.search = draft.search.trim();
    if (draft.listingType) next.listingType = draft.listingType;
    if (draft.propertyType) next.propertyType = draft.propertyType;
    if (draft.bedrooms) next.bedrooms = draft.bedrooms;
    if (draft.budgetRange) next.budgetRange = draft.budgetRange;
    setSearchParams(next);
  };

  const onReset = () => {
    setDraft({
      search: '',
      listingType: '',
      propertyType: '',
      bedrooms: '',
      budgetRange: '',
    });
    setSearchParams({});
  };

  const budgetOptions = draft.listingType === 'RENT' ? RENT_BUDGET_OPTIONS : SALE_BUDGET_OPTIONS;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Verified Property Listings</h1>
          <p className="text-xs text-[var(--hv-text-muted)] mt-1">
            Showing only admin-approved and website-published properties.
          </p>
        </div>
        {(draft.search || draft.listingType || draft.propertyType || draft.bedrooms || draft.budgetRange) && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--hv-border)] bg-[var(--hv-card)] px-3 text-xs font-medium text-[var(--hv-text-muted)] hover:text-[var(--hv-text)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Clear Filters
          </button>
        )}
      </div>

      <form
        onSubmit={onSearchSubmit}
        className="rounded-xl border border-[var(--hv-border)] bg-[var(--hv-card)] p-3.5 mb-6 grid sm:grid-cols-2 lg:grid-cols-6 gap-3"
      >
        <div className="lg:col-span-2 relative">
          <Search className="h-4 w-4 text-[var(--hv-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={draft.search}
            onChange={(e) => setDraft((prev) => ({ ...prev, search: e.target.value }))}
            placeholder="Search locality, city, title..."
            className="w-full h-9 rounded-lg border border-[var(--hv-border)] bg-[var(--hv-bg)] pl-9 pr-3 text-sm"
          />
        </div>
        <select
          value={draft.listingType}
          onChange={(e) => setDraft((prev) => ({ ...prev, listingType: e.target.value, budgetRange: '' }))}
          className="h-9 rounded-lg border border-[var(--hv-border)] bg-[var(--hv-bg)] px-3 text-sm"
        >
          <option value="">All Listing Types</option>
          <option value="SALE">For Sale</option>
          <option value="RENT">For Rent</option>
        </select>
        <select
          value={draft.propertyType}
          onChange={(e) => setDraft((prev) => ({ ...prev, propertyType: e.target.value }))}
          className="h-9 rounded-lg border border-[var(--hv-border)] bg-[var(--hv-bg)] px-3 text-sm"
        >
          <option value="">All Property Types</option>
          <option value="APARTMENT">Apartment</option>
          <option value="VILLA">Villa</option>
          <option value="PENTHOUSE">Penthouse</option>
          <option value="COMMERCIAL">Commercial</option>
          <option value="ROW_HOUSE">Row House</option>
          <option value="PLOT">Plot</option>
        </select>
        <select
          value={draft.bedrooms}
          onChange={(e) => setDraft((prev) => ({ ...prev, bedrooms: e.target.value }))}
          className="h-9 rounded-lg border border-[var(--hv-border)] bg-[var(--hv-bg)] px-3 text-sm"
        >
          <option value="">Any BHK</option>
          <option value="1">1 BHK</option>
          <option value="2">2 BHK</option>
          <option value="3">3 BHK</option>
          <option value="4+">4+ BHK</option>
        </select>
        <div className="flex gap-2">
          <select
            value={draft.budgetRange}
            onChange={(e) => setDraft((prev) => ({ ...prev, budgetRange: e.target.value }))}
            className="flex-1 min-w-0 h-9 rounded-lg border border-[var(--hv-border)] bg-[var(--hv-bg)] px-2.5 text-sm"
          >
            {budgetOptions.map((opt) => (
              <option key={opt.label} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="h-9 rounded-lg bg-[var(--hv-accent)] px-3.5 text-xs font-semibold text-white hover:bg-[var(--hv-accent-hover)]"
          >
            Apply
          </button>
        </div>
      </form>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-72 rounded-xl" />
          ))}
        </div>
      ) : properties.length === 0 ? (
        <EmptyState
          title="No published properties match your filters"
          description="Try clearing filters or check back as new properties are approved."
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {properties.map((prop) => (
            <Link
              key={prop.id}
              to={`/properties/${prop.slug}`}
              className="group rounded-xl border border-[var(--hv-border)] bg-[var(--hv-card)] overflow-hidden shadow-[var(--hv-shadow)] hover:border-[var(--hv-accent)]/60 transition-colors"
            >
              <div className="aspect-[16/10] bg-[var(--hv-surface-subtle)] overflow-hidden relative">
                {prop.images?.[0]?.url ? (
                  <img
                    src={resolveMediaUrl(prop.images[0].url)}
                    alt={prop.title}
                    className="h-full w-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  />
                ) : (
                  <div className="h-full w-full flex items-center justify-center text-[var(--hv-text-muted)]">
                    <Building2 className="h-8 w-8" />
                  </div>
                )}
                <div className="absolute top-3 left-3 flex gap-1.5">
                  <Badge tone="accent">{prop.listingType}</Badge>
                  <Badge tone="neutral">{humanizeEnum(prop.propertyType)}</Badge>
                </div>
              </div>
              <div className="p-4">
                <p className="text-base font-semibold">{formatPropertyPrice(prop)}</p>
                <h2 className="text-sm font-medium mt-1 line-clamp-1">{prop.title}</h2>
                <p className="text-xs text-[var(--hv-text-muted)] mt-1 flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {prop.locality}, {prop.city}
                </p>
                <div className="mt-3 pt-3 border-t border-[var(--hv-border)] flex items-center justify-between text-xs text-[var(--hv-text-muted)]">
                  <span>{prop.configuration}</span>
                  <span>{prop.carpetAreaSqFt ? `${prop.carpetAreaSqFt} sq.ft.` : '—'}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
