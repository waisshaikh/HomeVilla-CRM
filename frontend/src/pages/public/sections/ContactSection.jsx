import { useState } from 'react';
import { Calendar, CheckCircle2, Mail, MapPin, Phone } from 'lucide-react';
import api from '../../../services/api';
import { useToast } from '../../../hooks/useContexts';
import Button from '../../../components/ui/Button';
import { Input, Select, Textarea } from '../../../components/ui/FormControls';

const INITIAL_FORM = {
  customerName: '',
  phone: '',
  email: '',
  preferredLocation: '',
  propertyRequirement: '',
  message: '',
};

export default function ContactSection({ properties = [] }) {
  const { showToast } = useToast();
  const [form, setForm] = useState(INITIAL_FORM);
  const [selectedPropertyId, setSelectedPropertyId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmittedRef(null);
    try {
      const payload = {
        customerName: form.customerName,
        phone: form.phone,
        email: form.email,
        preferredLocation: form.preferredLocation,
        configuration: form.propertyRequirement,
        message: form.message,
        ...(selectedPropertyId ? { propertyId: selectedPropertyId } : {}),
      };
      const { data } = await api.post('/leads/website-enquiry', payload);
      showToast(data.message || 'Enquiry submitted successfully', { type: 'success' });
      setSubmittedRef(data.data?.lead?.leadCode || 'Registered');
      setForm(INITIAL_FORM);
      setSelectedPropertyId('');
    } catch (err) {
      showToast(err.friendlyMessage || 'Could not submit enquiry', { type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="contact-advisory"
      className="py-14 sm:py-16 border-t border-[var(--hv-border)] bg-[var(--hv-sidebar)]"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 grid lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--hv-accent)]">
              Advisory &amp; Site Visits
            </p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-tight">
              Book a Viewing or Advisory Call
            </h2>
            <p className="mt-2 text-sm text-[var(--hv-text-muted)] leading-relaxed">
              Share your location preferences and property requirements. Your enquiry routes directly to Homevilla Realty’s advisory desk with instant CRM tracking.
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--hv-border)] bg-[var(--hv-card)] p-5 space-y-3.5 text-xs shadow-[var(--hv-shadow)]">
            <div className="flex items-start gap-2.5">
              <MapPin className="h-4 w-4 text-[var(--hv-accent)] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[var(--hv-text)]">Offices</p>
                <p className="text-[var(--hv-text-muted)] mt-0.5">
                  Bandra West HQ, Mumbai &amp; Baner Branch, Pune
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Phone className="h-4 w-4 text-[var(--hv-accent)] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[var(--hv-text)]">Advisory Desk</p>
                <p className="text-[var(--hv-text-muted)] mt-0.5">+91 22 4001 9900</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Mail className="h-4 w-4 text-[var(--hv-accent)] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[var(--hv-text)]">Email</p>
                <p className="text-[var(--hv-text-muted)] mt-0.5">advisory@homevilla.in</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Calendar className="h-4 w-4 text-[var(--hv-accent)] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[var(--hv-text)]">Guided Visits</p>
                <p className="text-[var(--hv-text-muted)] mt-0.5">
                  Daily scheduled viewings for verified residential &amp; commercial listings
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-[var(--hv-border)] bg-[var(--hv-card)] p-6 shadow-[var(--hv-shadow)]">
          <h3 className="text-base font-semibold mb-1">Request Callback / Schedule Visit</h3>
          <p className="text-xs text-[var(--hv-text-muted)] mb-5">
            Creates a verified website lead in our central CRM immediately.
          </p>

          {submittedRef && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-600 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                Enquiry recorded (Ref: <strong>{submittedRef}</strong>). Our advisor will reach out shortly.
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <Input
                label="Full Name"
                required
                placeholder="Your full name"
                value={form.customerName}
                onChange={(e) => setForm({ ...form, customerName: e.target.value })}
              />
              <Input
                label="Phone Number"
                required
                placeholder="+91 98XXX XXXXX"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <Input
                label="Email Address"
                type="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
              <Select
                label="Preferred Location"
                value={form.preferredLocation}
                onChange={(e) => setForm({ ...form, preferredLocation: e.target.value })}
              >
                <option value="">Select city or locality</option>
                <option value="Bandra West, Mumbai">Bandra West, Mumbai</option>
                <option value="Worli, Mumbai">Worli, Mumbai</option>
                <option value="Powai, Mumbai">Powai, Mumbai</option>
                <option value="Baner, Pune">Baner, Pune</option>
                <option value="Koregaon Park, Pune">Koregaon Park, Pune</option>
                <option value="Mumbai Metropolitan">Mumbai (Other Locality)</option>
                <option value="Pune Metropolitan">Pune (Other Locality)</option>
              </Select>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <Input
                label="Property Requirement"
                placeholder="e.g. 3 BHK Apartment / Villa / Corporate Lease"
                value={form.propertyRequirement}
                onChange={(e) => setForm({ ...form, propertyRequirement: e.target.value })}
              />
              <Select
                label="Interested Property (Optional)"
                value={selectedPropertyId}
                onChange={(e) => setSelectedPropertyId(e.target.value)}
              >
                <option value="">General Advisory / Any Matching Option</option>
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} ({p.locality}, {p.city})
                  </option>
                ))}
              </Select>
            </div>

            <Textarea
              label="Message / Preferred Visit Time"
              rows={3}
              placeholder="Share budget expectations, preferred visit slot, or questions..."
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
            />

            <Button type="submit" disabled={submitting} className="w-full h-10">
              {submitting ? 'Submitting Enquiry...' : 'Submit Enquiry'}
            </Button>
          </form>
        </div>
      </div>
    </section>
  );
}
