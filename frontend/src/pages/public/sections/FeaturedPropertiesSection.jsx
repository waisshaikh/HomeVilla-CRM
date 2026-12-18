import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bath,
  BedDouble,
  Building2,
  MapPin,
  Maximize2,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { resolveMediaUrl } from '../../../services/api';
import { formatPropertyPrice, humanizeEnum } from '../../../utils/formatters';
import Badge from '../../../components/ui/Badge';
import EmptyState from '../../../components/ui/EmptyState';
import { Skeleton } from '../../../components/ui/Skeleton';

export default function FeaturedPropertiesSection({
  properties = [],
  loading = false,
  activeFilterLabel = '',
  catalogHref = '/properties',
  onResetFilters,
}) {
  return (
    <section id="featured-properties" className="py-14 sm:py-16 bg-[var(--hv-bg)]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--hv-accent)]">
              Live Published Inventory
            </p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-tight">
              {activeFilterLabel ? `Matching Properties — ${activeFilterLabel}` : 'Featured Verified Properties'}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[var(--hv-text-muted)]">
              Admin-approved, owner-authorized residences and commercial assets directly from Homevilla CRM.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {activeFilterLabel && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--hv-border)] bg-[var(--hv-card)] px-3 text-xs font-medium text-[var(--hv-text)] hover:border-[var(--hv-accent)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Filters
              </button>
            )}
            <Link
              to={catalogHref}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--hv-accent)] px-4 text-xs font-semibold text-white hover:bg-[var(--hv-accent-hover)] transition-colors"
            >
              View All Listings
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-88 rounded-2xl" />
            ))}
          </div>
        ) : properties.length === 0 ? (
          <EmptyState
            title="No published properties match this filter"
            description="Try broadening your location, bedrooms, or budget criteria, or reset filters to inspect all live Homevilla listings."
            action={
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--hv-accent)] px-4 text-xs font-semibold text-white"
                >
                  Show All Verified Listings
                </button>
                <a
                  href="#contact-advisory"
                  className="inline-flex h-9 items-center rounded-lg border border-[var(--hv-border)] px-4 text-xs font-medium"
                >
                  Request Custom Sourcing
                </a>
              </div>
            }
          />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {properties.map((prop) => (
              <article
                key={prop.id}
                className="group flex flex-col rounded-2xl border border-[var(--hv-border)] bg-[var(--hv-card)] overflow-hidden shadow-[var(--hv-shadow)] hover:border-[var(--hv-accent)]/60 transition-all"
              >
                <Link to={`/properties/${prop.slug}`} className="block aspect-[16/10] bg-[var(--hv-surface-subtle)] relative overflow-hidden">
                  {prop.images?.[0]?.url ? (
                    <img
                      src={resolveMediaUrl(prop.images[0].url)}
                      alt={prop.title}
                      loading="lazy"
                      className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center text-[var(--hv-text-muted)]">
                      <Building2 className="h-10 w-10" />
                    </div>
                  )}

                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                    <Badge tone="accent">{prop.listingType === 'RENT' ? 'For Rent' : 'For Sale'}</Badge>
                    <Badge tone="neutral">{humanizeEnum(prop.propertyType)}</Badge>
                  </div>

                  {prop.reraRegistered && (
                    <div className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-0.5 text-[10px] font-medium text-emerald-300 backdrop-blur-xs">
                      <ShieldCheck className="h-3 w-3" />
                      RERA Verified
                    </div>
                  )}
                </Link>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-lg font-semibold text-[var(--hv-accent)]">
                        {formatPropertyPrice(prop)}
                      </p>
                      <span className="text-[11px] font-medium text-[var(--hv-text-muted)]">
                        {prop.configuration}
                      </span>
                    </div>

                    <Link to={`/properties/${prop.slug}`} className="block mt-1.5">
                      <h3 className="text-base font-semibold leading-snug line-clamp-1 group-hover:text-[var(--hv-accent)] transition-colors">
                        {prop.title}
                      </h3>
                    </Link>

                    <p className="text-xs text-[var(--hv-text-muted)] mt-1.5 flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--hv-accent)]" />
                      <span className="truncate">{prop.locality}, {prop.city}</span>
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[var(--hv-border)] text-xs text-[var(--hv-text-muted)]">
                      <div className="flex items-center gap-1.5">
                        <BedDouble className="h-3.5 w-3.5 text-[var(--hv-accent)]" />
                        <span>{prop.bedrooms ? `${prop.bedrooms} Beds` : prop.configuration || '—'}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Bath className="h-3.5 w-3.5 text-[var(--hv-accent)]" />
                        <span>{prop.bathrooms ? `${prop.bathrooms} Baths` : '—'}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Maximize2 className="h-3.5 w-3.5 text-[var(--hv-accent)]" />
                        <span>{prop.carpetAreaSqFt ? `${prop.carpetAreaSqFt} sq.ft.` : '—'}</span>
                      </div>
                    </div>

                    <Link
                      to={`/properties/${prop.slug}`}
                      className="w-full h-9 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--hv-border)] bg-[var(--hv-bg)] text-xs font-semibold text-[var(--hv-text)] hover:border-[var(--hv-accent)] hover:text-[var(--hv-accent)] transition-colors"
                    >
                      View Details
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
