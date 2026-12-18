import { Building2, CheckCircle2, ShieldCheck } from 'lucide-react';
import { Card } from '../../components/ui/Card';

export default function PublicAboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-12 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">About Homevilla Realty Pvt. Ltd.</h1>
        <p className="text-sm text-[var(--hv-text-muted)] mt-2 leading-relaxed">
          Homevilla Realty Pvt. Ltd. operates a unified real estate advisory and property management platform connecting field verification, compliance review, and transparent buyer/tenant advisory.
        </p>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <Card>
          <ShieldCheck className="h-5 w-5 text-[var(--hv-accent)] mb-2" />
          <h2 className="text-sm font-semibold">Verified Inventory</h2>
          <p className="text-xs text-[var(--hv-text-muted)] mt-1">
            Every property passes field capture, owner authorization checks, and office approval before going live.
          </p>
        </Card>
        <Card>
          <Building2 className="h-5 w-5 text-[var(--hv-accent)] mb-2" />
          <h2 className="text-sm font-semibold">Residential & Rentals</h2>
          <p className="text-xs text-[var(--hv-text-muted)] mt-1">
            End-to-end coverage from primary projects and resale villas to managed corporate leases.
          </p>
        </Card>
        <Card>
          <CheckCircle2 className="h-5 w-5 text-[var(--hv-accent)] mb-2" />
          <h2 className="text-sm font-semibold">Single Source of Truth</h2>
          <p className="text-xs text-[var(--hv-text-muted)] mt-1">
            Direct website enquiries route straight into our advisory team with instant status tracking.
          </p>
        </Card>
      </div>
    </div>
  );
}
