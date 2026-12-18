import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BedDouble,
  Bath,
  Building2,
  CheckCircle2,
  MapPin,
  Maximize2,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import api, { resolveMediaUrl } from '../../services/api';
import { useToast } from '../../hooks/useContexts';
import { formatINR, formatPropertyPrice, humanizeEnum } from '../../utils/formatters';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/FormControls';
import { Skeleton } from '../../components/ui/Skeleton';

export default function PublicPropertyDetailPage() {
  const { slug } = useParams();
  const { showToast } = useToast();

  const [property, setProperty] = useState(null);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [enquiryResult, setEnquiryResult] = useState(null);

  const [form, setForm] = useState({
    customerName: '',
    phone: '',
    email: '',
    message: '',
  });

  useEffect(() => {
    let cancelled = false;
    api
      .get(`/public/properties/${slug}`)
      .then((res) => {
        if (!cancelled) setProperty(res.data.data);
      })
      .catch(() => {
        if (!cancelled) setProperty(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const handleEnquirySubmit = async (e) => {
    e.preventDefault();
    if (!property) return;
    setSubmitting(true);
    try {
      const { data } = await api.post('/leads/website-enquiry', {
        ...form,
        propertyId: property.id,
      });
      setEnquiryResult(data);
      setForm({ customerName: '', phone: '', email: '', message: '' });
      showToast('Enquiry submitted! Our advisor will reach out shortly.', { type: 'success' });
    } catch (err) {
      showToast(err.friendlyMessage || 'Could not submit enquiry', { type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    );
  }

  if (!property) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-lg font-semibold">Property not available</p>
        <p className="text-xs text-[var(--hv-text-muted)] mt-1">
          This listing may not be approved or published yet.
        </p>
        <Link to="/properties" className="inline-block mt-4 text-xs text-[var(--hv-accent)] hover:underline">
          ← Back to all properties
        </Link>
      </div>
    );
  }

  const images = property.images || [];
  const activeImage = images[activeImageIdx] || images[0];

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8">
      <Link
        to="/properties"
        className="inline-flex items-center gap-1.5 text-xs text-[var(--hv-text-muted)] hover:text-[var(--hv-text)] mb-5"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Properties
      </Link>

      <div className="grid lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-6">
          {/* Gallery */}
          <div className="rounded-xl border border-[var(--hv-border)] bg-[var(--hv-card)] overflow-hidden">
            <div className="aspect-[16/9] bg-[var(--hv-surface-subtle)] flex items-center justify-center">
              {activeImage?.url ? (
                <img
                  src={resolveMediaUrl(activeImage.url)}
                  alt={property.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Building2 className="h-12 w-12 text-[var(--hv-text-muted)]" />
              )}
            </div>
            {images.length > 1 && (
              <div className="p-3 flex gap-2 overflow-x-auto border-t border-[var(--hv-border)]">
                {images.map((img, idx) => (
                  <button
                    key={img.id || idx}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`h-14 w-20 rounded-lg overflow-hidden border-2 shrink-0 ${
                      idx === activeImageIdx
                        ? 'border-[var(--hv-accent)]'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={resolveMediaUrl(img.url)} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Core Details */}
          <div className="rounded-xl border border-[var(--hv-border)] bg-[var(--hv-card)] p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <Badge tone="accent">{property.listingType}</Badge>
                  <Badge tone="neutral">{humanizeEnum(property.propertyType)}</Badge>
                  <Badge status={property.availabilityStatus} />
                  {property.reraNumber && (
                    <Badge tone="success">
                      <ShieldCheck className="h-3 w-3" />
                      RERA: {property.reraNumber}
                    </Badge>
                  )}
                </div>
                <h1 className="text-xl sm:text-2xl font-semibold">{property.title}</h1>
                <p className="text-xs text-[var(--hv-text-muted)] mt-1 flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {property.address ? `${property.address}, ` : ''}
                  {property.locality}, {property.city}, {property.state}
                </p>
              </div>

              <div className="text-left sm:text-right">
                <p className="text-xs text-[var(--hv-text-muted)]">
                  {property.listingType === 'RENT' ? 'Monthly Rent' : 'Guide Price'}
                </p>
                <p className="text-2xl font-semibold text-[var(--hv-accent)]">
                  {formatPropertyPrice(property)}
                </p>
                {property.listingType === 'RENT' && property.securityDeposit > 0 && (
                  <p className="text-[11px] text-[var(--hv-text-muted)]">
                    Deposit: {formatINR(property.securityDeposit)}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-[var(--hv-border)]">
              <div className="rounded-lg bg-[var(--hv-surface-subtle)]/70 p-3">
                <p className="text-[11px] text-[var(--hv-text-muted)]">Configuration</p>
                <p className="text-sm font-semibold mt-0.5">{property.configuration}</p>
              </div>
              <div className="rounded-lg bg-[var(--hv-surface-subtle)]/70 p-3">
                <p className="text-[11px] text-[var(--hv-text-muted)] flex items-center gap-1">
                  <BedDouble className="h-3 w-3" /> Bedrooms
                </p>
                <p className="text-sm font-semibold mt-0.5">{property.bedrooms || '—'}</p>
              </div>
              <div className="rounded-lg bg-[var(--hv-surface-subtle)]/70 p-3">
                <p className="text-[11px] text-[var(--hv-text-muted)] flex items-center gap-1">
                  <Bath className="h-3 w-3" /> Bathrooms
                </p>
                <p className="text-sm font-semibold mt-0.5">{property.bathrooms || '—'}</p>
              </div>
              <div className="rounded-lg bg-[var(--hv-surface-subtle)]/70 p-3">
                <p className="text-[11px] text-[var(--hv-text-muted)] flex items-center gap-1">
                  <Maximize2 className="h-3 w-3" /> Carpet Area
                </p>
                <p className="text-sm font-semibold mt-0.5">
                  {property.carpetAreaSqFt ? `${property.carpetAreaSqFt} sq.ft.` : '—'}
                </p>
              </div>
            </div>

            <div>
              <h2 className="text-sm font-semibold mb-2">Overview</h2>
              <p className="text-sm text-[var(--hv-text-muted)] leading-relaxed whitespace-pre-line">
                {property.description || 'Verified listing managed by Homevilla Realty Pvt. Ltd.'}
              </p>
            </div>

            {property.amenities?.length > 0 && (
              <div>
                <h2 className="text-sm font-semibold mb-2.5">Amenities</h2>
                <div className="flex flex-wrap gap-2">
                  {property.amenities.map((amenity) => (
                    <span
                      key={amenity}
                      className="rounded-lg border border-[var(--hv-border)] bg-[var(--hv-bg)] px-3 py-1.5 text-xs text-[var(--hv-text)]"
                    >
                      {amenity}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Enquiry Form */}
        <aside className="rounded-xl border border-[var(--hv-border)] bg-[var(--hv-card)] p-5 shadow-[var(--hv-shadow)] sticky top-20">
          <h2 className="text-base font-semibold">Enquire About This Property</h2>
          <p className="text-xs text-[var(--hv-text-muted)] mt-1 mb-4">
            Ref: {property.propertyCode} • Connects directly to Homevilla CRM
          </p>

          {enquiryResult ? (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 space-y-2">
              <div className="flex items-center gap-2 text-emerald-500 font-semibold text-sm">
                <CheckCircle2 className="h-4 w-4" />
                Enquiry Recorded
              </div>
              <p className="text-xs text-[var(--hv-text)]">{enquiryResult.message}</p>
              <p className="text-[11px] text-[var(--hv-text-muted)]">
                CRM Reference: <strong>{enquiryResult.data?.leadCode}</strong> (Source:{' '}
                {enquiryResult.data?.source}, Status: {enquiryResult.data?.status})
              </p>
              <Button
                variant="secondary"
                size="sm"
                className="w-full mt-2"
                onClick={() => setEnquiryResult(null)}
              >
                Send Another Enquiry
              </Button>
            </div>
          ) : (
            <form onSubmit={handleEnquirySubmit} className="space-y-3.5">
              <Input
                label="Interested Property"
                value={`${property.title} (${property.propertyCode})`}
                readOnly
              />
              <Input
                label="Your Full Name"
                required
                value={form.customerName}
                onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                placeholder="e.g. Rohan Sharma"
              />
              <Input
                label="Mobile Number"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+91 98200 XXXXX"
              />
              <Input
                label="Email Address"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
              />
              <Textarea
                label="Message"
                rows={3}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="I would like to schedule a site visit and check floor plans."
              />
              <Button type="submit" disabled={submitting} className="w-full">
                {submitting ? 'Submitting...' : 'Submit Enquiry'}
              </Button>
            </form>
          )}

          <div className="mt-5 pt-4 border-t border-[var(--hv-border)] text-xs text-[var(--hv-text-muted)] space-y-1">
            <p className="font-medium text-[var(--hv-text)] flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-[var(--hv-accent)]" />
              Advisor Desk
            </p>
            <p>{property.assignedSalesperson?.name || 'Homevilla Advisory Team'}</p>
            <p>{property.assignedSalesperson?.phone || '+91 22 4001 9900'}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
