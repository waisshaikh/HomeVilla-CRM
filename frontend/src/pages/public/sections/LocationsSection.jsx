import { Link } from 'react-router-dom';
import { ArrowRight, MapPin } from 'lucide-react';

const MARKETS = [
  {
    city: 'Mumbai',
    branch: 'Mumbai HQ • Bandra West',
    summary:
      'Boutique sea-facing residences, luxury villas, and executive towers across Western Suburbs and South-Central Mumbai.',
    localities: ['Bandra West', 'Worli', 'Powai'],
  },
  {
    city: 'Pune',
    branch: 'Pune West Branch • Baner',
    summary:
      'High-growth residential corridors, garden suites, and managed corporate penthouses across Pune’s prime micro-markets.',
    localities: ['Baner', 'Koregaon Park'],
  },
];

export default function LocationsSection({ onSelectLocation }) {
  return (
    <section
      id="our-locations"
      className="py-14 sm:py-16 border-t border-[var(--hv-border)] bg-[var(--hv-sidebar)]"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--hv-accent)]">
              Where We Operate
            </p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-tight">
              Our Active Real Estate Markets
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[var(--hv-text-muted)]">
              Explore verified listings supported by Homevilla’s Mumbai and Pune advisory offices.
            </p>
          </div>
          <Link
            to="/properties"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--hv-accent)] hover:underline"
          >
            Browse All Locations
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {MARKETS.map((market) => (
            <div
              key={market.city}
              className="rounded-2xl border border-[var(--hv-border)] bg-[var(--hv-card)] p-6 shadow-[var(--hv-shadow)] flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--hv-accent)]">
                    <MapPin className="h-3.5 w-3.5" />
                    {market.branch}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectLocation({ city: market.city, search: market.city, label: market.city })}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--hv-text)] hover:text-[var(--hv-accent)]"
                  >
                    View {market.city} Listings
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <h3 className="text-xl font-semibold">{market.city}</h3>
                <p className="text-xs sm:text-sm text-[var(--hv-text-muted)] leading-relaxed">
                  {market.summary}
                </p>
              </div>

              <div className="pt-4 border-t border-[var(--hv-border)] flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-medium text-[var(--hv-text-muted)] mr-1">
                  Key Micro-Markets:
                </span>
                {market.localities.map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => onSelectLocation({ search: loc, city: market.city, label: `${loc}, ${market.city}` })}
                    className="rounded-full border border-[var(--hv-border)] bg-[var(--hv-bg)] px-3 py-1 text-xs font-medium hover:border-[var(--hv-accent)] hover:text-[var(--hv-accent)] transition-colors"
                  >
                    {loc}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
