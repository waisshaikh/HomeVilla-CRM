import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone, X } from 'lucide-react';
import BrandLogo from '../../../components/ui/BrandLogo';

const LEGAL_COPY = {
  privacy: {
    title: 'Privacy Policy — Homevilla Realty Pvt. Ltd.',
    body: 'Homevilla Realty Pvt. Ltd. collects contact details and property preferences submitted through this website solely to coordinate verified property enquiries, site visits, and advisory follow-ups inside our centralized CRM. Customer phone numbers and property documents are access-controlled by role and are not sold to third-party brokers.',
  },
  terms: {
    title: 'Terms of Use — Homevilla Realty Pvt. Ltd.',
    body: 'All listings displayed on the Homevilla Realty public website undergo internal operations approval prior to publication. Area figures, RERA identifiers, and pricing are provided for informational evaluation and are subject to formal booking documentation and owner mandate verification.',
  },
};

export default function HomeFooter({ workspaceHref, isAuthenticated, onFilterAndScroll, onScrollToSection }) {
  const [legalDoc, setLegalDoc] = useState(null);

  const handleCatClick = (e, filters) => {
    if (onFilterAndScroll) {
      e.preventDefault();
      onFilterAndScroll(filters);
    }
  };

  return (
    <footer className="border-t border-[var(--hv-border)] bg-[var(--hv-card)] text-[var(--hv-text)]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div className="space-y-3">
          <BrandLogo size="sm" subtitle="Realty" />
          <p className="text-xs text-[var(--hv-text-muted)] leading-relaxed">
            Homevilla Realty Pvt. Ltd. is a unified real estate advisory and property management platform serving buyers, tenants, and property owners across Mumbai and Pune.
          </p>
        </div>

        <div className="space-y-2.5 text-xs">
          <p className="font-semibold uppercase tracking-wider text-[11px] text-[var(--hv-text)]">
            Navigation
          </p>
          <ul className="space-y-2 text-[var(--hv-text-muted)]">
            <li>
              <a
                href="#top"
                onClick={(e) => {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-[var(--hv-accent)]"
              >
                Home (Top)
              </a>
            </li>
            <li>
              <Link to="/properties" className="hover:text-[var(--hv-accent)]">
                Verified Property Catalog
              </Link>
            </li>
            <li>
              <a
                href="#why-homevilla"
                onClick={(e) => {
                  e.preventDefault();
                  onScrollToSection?.('why-homevilla');
                }}
                className="hover:text-[var(--hv-accent)]"
              >
                Why Homevilla Realty
              </a>
            </li>
            <li>
              <Link to="/about" className="hover:text-[var(--hv-accent)]">
                About Company
              </Link>
            </li>
            <li>
              <Link to={workspaceHref} className="hover:text-[var(--hv-accent)]">
                {isAuthenticated ? 'Open CRM Workspace' : 'Employee CRM Login'}
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5 text-xs">
          <p className="font-semibold uppercase tracking-wider text-[11px] text-[var(--hv-text)]">
            Property Categories
          </p>
          <ul className="space-y-2 text-[var(--hv-text-muted)]">
            <li>
              <a
                href="#featured-properties"
                onClick={(e) => handleCatClick(e, { propertyType: 'APARTMENT', listingType: 'SALE', label: 'Residential Apartments' })}
                className="hover:text-[var(--hv-accent)]"
              >
                Residential Apartments
              </a>
            </li>
            <li>
              <a
                href="#featured-properties"
                onClick={(e) => handleCatClick(e, { propertyType: 'PENTHOUSE', label: 'Luxury Apartments' })}
                className="hover:text-[var(--hv-accent)]"
              >
                Luxury Apartments
              </a>
            </li>
            <li>
              <a
                href="#featured-properties"
                onClick={(e) => handleCatClick(e, { propertyType: 'VILLA', label: 'Villas and Bungalows' })}
                className="hover:text-[var(--hv-accent)]"
              >
                Villas and Bungalows
              </a>
            </li>
            <li>
              <a
                href="#featured-properties"
                onClick={(e) => handleCatClick(e, { propertyType: 'COMMERCIAL', label: 'Commercial & Offices' })}
                className="hover:text-[var(--hv-accent)]"
              >
                Commercial &amp; Office Spaces
              </a>
            </li>
            <li>
              <a
                href="#featured-properties"
                onClick={(e) => handleCatClick(e, { listingType: 'RENT', label: 'Rental Properties' })}
                className="hover:text-[var(--hv-accent)]"
              >
                Rental Properties
              </a>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5 text-xs">
          <p className="font-semibold uppercase tracking-wider text-[11px] text-[var(--hv-text)]">
            Contact Advisory
          </p>
          <div className="space-y-2 text-[var(--hv-text-muted)]">
            <p className="flex items-start gap-2">
              <MapPin className="h-3.5 w-3.5 text-[var(--hv-accent)] shrink-0 mt-0.5" />
              <span>Bandra West HQ, Mumbai &amp; Baner Branch, Pune</span>
            </p>
            <p className="flex items-center gap-2">
              <Phone className="h-3.5 w-3.5 text-[var(--hv-accent)] shrink-0" />
              <span>+91 22 4001 9900</span>
            </p>
            <p className="flex items-center gap-2">
              <Mail className="h-3.5 w-3.5 text-[var(--hv-accent)] shrink-0" />
              <span>advisory@homevilla.in</span>
            </p>
          </div>
        </div>
      </div>

      <div className="border-t border-[var(--hv-border)]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-[var(--hv-text-muted)]">
          <p>© {new Date().getFullYear()} Homevilla Realty Pvt. Ltd. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setLegalDoc('privacy')}
              className="hover:text-[var(--hv-accent)]"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => setLegalDoc('terms')}
              className="hover:text-[var(--hv-accent)]"
            >
              Terms of Use
            </button>
            <Link to="/contact" className="hover:text-[var(--hv-accent)]">
              Contact Page
            </Link>
          </div>
        </div>
      </div>

      {legalDoc && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="legal-modal-title"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[var(--hv-border)] bg-[var(--hv-card)] p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <h3 id="legal-modal-title" className="text-base font-semibold">
                {LEGAL_COPY[legalDoc].title}
              </h3>
              <button
                type="button"
                onClick={() => setLegalDoc(null)}
                className="p-1.5 rounded-lg border border-[var(--hv-border)] text-[var(--hv-text-muted)] hover:text-[var(--hv-text)]"
                aria-label="Close legal notice"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs sm:text-sm text-[var(--hv-text-muted)] leading-relaxed">
              {LEGAL_COPY[legalDoc].body}
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setLegalDoc(null)}
                className="h-9 rounded-lg bg-[var(--hv-accent)] px-4 text-xs font-semibold text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
}
