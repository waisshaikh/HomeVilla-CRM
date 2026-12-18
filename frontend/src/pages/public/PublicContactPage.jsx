import { useState } from 'react';
import { Mail, MapPin, Phone } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../hooks/useContexts';
import { Card } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/FormControls';

export default function PublicContactPage() {
  const { showToast } = useToast();
  const [form, setForm] = useState({ customerName: '', phone: '', email: '', message: '' });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/leads/website-enquiry', form);
      showToast(data.message || 'Enquiry received', { type: 'success' });
      setForm({ customerName: '', phone: '', email: '', message: '' });
    } catch (err) {
      showToast(err.friendlyMessage || 'Submission failed', { type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-12 grid md:grid-cols-2 gap-6">
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Contact Homevilla Realty</h1>
        <p className="text-sm text-[var(--hv-text-muted)]">
          Speak with our property advisors for buying, leasing, or listing your property.
        </p>
        <Card className="space-y-3 text-xs">
          <p className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-[var(--hv-accent)]" />
            Bandra West HQ, Mumbai & Baner Branch, Pune
          </p>
          <p className="flex items-center gap-2">
            <Phone className="h-4 w-4 text-[var(--hv-accent)]" />
            +91 22 4001 9900
          </p>
          <p className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-[var(--hv-accent)]" />
            advisory@homevilla.in
          </p>
        </Card>
      </div>

      <Card>
        <h2 className="text-base font-semibold mb-4">Send a General Enquiry</h2>
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <Input
            label="Full Name"
            required
            value={form.customerName}
            onChange={(e) => setForm({ ...form, customerName: e.target.value })}
          />
          <Input
            label="Mobile Number"
            required
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
          <Input
            label="Email"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <Textarea
            label="Requirement"
            rows={3}
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
          />
          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? 'Submitting...' : 'Request Callback'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
