import { useEffect, useState } from 'react';
import { AlertTriangle, Send } from 'lucide-react';
import api from '../../services/api';
import { useAuth, useToast } from '../../hooks/useContexts';
import { Card } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/FormControls';
import { formatDate } from '../../utils/formatters';

export default function WhatsAppInboxPage() {
  const { hasPermission } = useAuth();
  const { showToast } = useToast();
  const canSend = hasPermission('whatsapp:send');
  const [messages, setMessages] = useState([]);
  const [form, setForm] = useState({ phone: '+91 98201 33445', customerName: '', templateName: 'site_visit_confirmation', body: '' });

  const load = async () => {
    const { data } = await api.get('/whatsapp/messages');
    setMessages(data.data || []);
  };

  useEffect(() => {
    let cancelled = false;
    api
      .get('/whatsapp/messages')
      .then((res) => {
        if (!cancelled) setMessages(res.data.data || []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSend = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/whatsapp/messages', form);
      showToast(data.message, { type: 'info' });
      setForm({ ...form, body: '' });
      load();
    } catch (err) {
      showToast(err.friendlyMessage || 'Failed to log message', { type: 'error' });
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-semibold">WhatsApp Business Inbox</h1>
        <p className="text-xs text-[var(--hv-text-muted)]">
          Modular messaging architecture (Mock Adapter — NOT CONFIGURED)
        </p>
      </div>

      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex items-start gap-2.5 text-xs">
        <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold text-amber-500">Provider Not Configured (Demo Mode)</p>
          <p className="text-[var(--hv-text-muted)] mt-0.5">
            Official WhatsApp Business API credentials are not configured. Outbound drafts are logged locally with status <code>NOT_CONFIGURED</code> and are not delivered to external WhatsApp users.
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <Card className={canSend ? 'lg:col-span-2 space-y-3' : 'lg:col-span-3 space-y-3'}>
          <h2 className="text-sm font-semibold">Conversation Log</h2>
          <div className="divide-y divide-[var(--hv-border)]">
            {messages.map((m) => (
              <div key={m.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold">
                    {m.customerName || m.phone} <span className="text-[var(--hv-text-muted)] font-normal">({m.phone})</span>
                  </span>
                  <div className="flex gap-1.5">
                    <Badge status="NOT_CONFIGURED">{m.deliveryStatus}</Badge>
                  </div>
                </div>
                <p className="text-xs text-[var(--hv-text)]">{m.body}</p>
                <p className="text-[10px] text-[var(--hv-text-muted)]">
                  Template: {m.templateName || 'Custom'} • {formatDate(m.createdAt, true)}
                </p>
              </div>
            ))}
          </div>
        </Card>

        {canSend && (
          <Card>
            <h2 className="text-sm font-semibold mb-3">Log Template Draft</h2>
            <form onSubmit={handleSend} className="space-y-3">
              <Input label="Customer Phone" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              <Input label="Template Name" value={form.templateName} onChange={(e) => setForm({ ...form, templateName: e.target.value })} />
              <Textarea label="Message Body" required value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
              <Button type="submit" className="w-full">
                <Send className="h-3.5 w-3.5" /> Save Draft
              </Button>
            </form>
          </Card>
        )}
      </div>
    </div>
  );
}
