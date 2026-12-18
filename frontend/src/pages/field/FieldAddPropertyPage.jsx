import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Camera, Upload, X } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../hooks/useContexts';
import { Card } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/FormControls';

export default function FieldAddPropertyPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [submitting, setSubmitting] = useState(false);
  const [photos, setPhotos] = useState([]);
  const [previews, setPreviews] = useState([]);

  const [form, setForm] = useState({
    title: '',
    description: '',
    propertyType: 'APARTMENT',
    listingType: 'SALE',
    configuration: '3 BHK',
    bedrooms: '3',
    bathrooms: '3',
    carpetAreaSqFt: '',
    builtUpAreaSqFt: '',
    price: '',
    rent: '',
    securityDeposit: '',
    address: '',
    locality: '',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '',
    furnishingStatus: 'SEMI_FURNISHED',
    amenities: 'Parking, Security, Lift',
    reraNumber: '',
    ownerName: '',
    ownerPhone: '',
    ownerEmail: '',
    authorizationConfirmed: true,
  });

  const handleFilesChange = (e) => {
    const selected = Array.from(e.target.files || []);
    if (!selected.length) return;
    if (photos.length + selected.length > 7) {
      showToast('Maximum 7 photos allowed per property. Extra photos were skipped.', { type: 'info' });
    }
    const availableSlots = Math.max(0, 7 - photos.length);
    const accepted = selected.slice(0, availableSlots);
    setPhotos((prev) => [...prev, ...accepted]);
    const nextUrls = accepted.map((file) => URL.createObjectURL(file));
    setPreviews((prev) => [...prev, ...nextUrls]);
  };

  const removePhoto = (index) => {
    setPhotos((prev) => prev.filter((_, idx) => idx !== index));
    setPreviews((prev) => prev.filter((_, idx) => idx !== index));
  };

  const submitProperty = async (submitForApproval) => {
    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
      fd.append('submitForApproval', String(submitForApproval));
      photos.forEach((file) => fd.append('photos', file));

      const { data } = await api.post('/properties', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      showToast(
        submitForApproval
          ? `Submitted "${data.data.title}" — Status: PENDING_APPROVAL`
          : 'Saved as draft',
        { type: 'success' }
      );
      navigate('/field/properties');
    } catch (err) {
      showToast(err.friendlyMessage || 'Could not save property', { type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-xs text-[var(--hv-text-muted)] hover:text-[var(--hv-text)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back
      </button>

      <div>
        <h1 className="text-lg font-semibold">Add Field Property</h1>
        <p className="text-xs text-[var(--hv-text-muted)]">
          Submits directly to central CRM for Admin review & approval.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitProperty(true);
        }}
        className="space-y-4"
      >
        <Card className="space-y-3.5">
          <h2 className="text-sm font-semibold">Property Details</h2>
          <Input
            label="Property Title"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g. Emerald Bay 3 BHK Sea-View Apartment"
          />

          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Listing Type"
              value={form.listingType}
              onChange={(e) => setForm({ ...form, listingType: e.target.value })}
            >
              <option value="SALE">Sale</option>
              <option value="RENT">Rent</option>
            </Select>
            <Select
              label="Property Type"
              value={form.propertyType}
              onChange={(e) => setForm({ ...form, propertyType: e.target.value })}
            >
              <option value="APARTMENT">Apartment</option>
              <option value="VILLA">Villa</option>
              <option value="PENTHOUSE">Penthouse</option>
              <option value="ROW_HOUSE">Row House</option>
              <option value="PLOT">Plot</option>
              <option value="COMMERCIAL">Commercial</option>
            </Select>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <Input
              label="Config"
              value={form.configuration}
              onChange={(e) => setForm({ ...form, configuration: e.target.value })}
              placeholder="3 BHK"
            />
            <Input
              label="Beds"
              type="number"
              value={form.bedrooms}
              onChange={(e) => setForm({ ...form, bedrooms: e.target.value })}
            />
            <Input
              label="Baths"
              type="number"
              value={form.bathrooms}
              onChange={(e) => setForm({ ...form, bathrooms: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Carpet Area (sq.ft.)"
              type="number"
              value={form.carpetAreaSqFt}
              onChange={(e) => setForm({ ...form, carpetAreaSqFt: e.target.value })}
              placeholder="1350"
            />
            {form.listingType === 'SALE' ? (
              <Input
                label="Price (INR)"
                type="number"
                required
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                placeholder="28500000"
              />
            ) : (
              <Input
                label="Monthly Rent (INR)"
                type="number"
                required
                value={form.rent}
                onChange={(e) => setForm({ ...form, rent: e.target.value })}
                placeholder="95000"
              />
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Locality"
              required
              value={form.locality}
              onChange={(e) => setForm({ ...form, locality: e.target.value })}
              placeholder="Bandra West"
            />
            <Input
              label="City"
              required
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              placeholder="Mumbai"
            />
          </div>

          <Input
            label="Street Address"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            placeholder="Building, street, landmark"
          />

          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Furnishing"
              value={form.furnishingStatus}
              onChange={(e) => setForm({ ...form, furnishingStatus: e.target.value })}
            >
              <option value="UNFURNISHED">Unfurnished</option>
              <option value="SEMI_FURNISHED">Semi-Furnished</option>
              <option value="FULLY_FURNISHED">Fully Furnished</option>
            </Select>
            <Input
              label="RERA Number"
              value={form.reraNumber}
              onChange={(e) => setForm({ ...form, reraNumber: e.target.value })}
              placeholder="P518000..."
            />
          </div>

          <Input
            label="Amenities (comma-separated)"
            value={form.amenities}
            onChange={(e) => setForm({ ...form, amenities: e.target.value })}
          />

          <Textarea
            label="Description"
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Highlights, view, connectivity, society details..."
          />
        </Card>

        <Card className="space-y-3">
          <h2 className="text-sm font-semibold">Owner & Authorization</h2>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Owner Name"
              required
              value={form.ownerName}
              onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
            />
            <Input
              label="Owner Phone"
              required
              value={form.ownerPhone}
              onChange={(e) => setForm({ ...form, ownerPhone: e.target.value })}
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-[var(--hv-text)] cursor-pointer">
            <input
              type="checkbox"
              checked={form.authorizationConfirmed}
              onChange={(e) => setForm({ ...form, authorizationConfirmed: e.target.checked })}
              className="accent-[var(--hv-accent)] h-4 w-4"
            />
            Owner listing authorization confirmed on-site
          </label>
        </Card>

        <Card className="space-y-3">
          <h2 className="text-sm font-semibold">Property Photos</h2>
          <p className="text-xs text-[var(--hv-text-muted)]">
            Capture using device camera or upload multiple JPEG/PNG/WebP photos.
          </p>

          <label className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--hv-border)] bg-[var(--hv-bg)] py-6 px-4 cursor-pointer hover:border-[var(--hv-accent)]">
            <div className="flex items-center gap-2 text-[var(--hv-accent)] text-sm font-medium">
              <Camera className="h-5 w-5" />
              <span>Capture / Select Photos</span>
              <Upload className="h-4 w-4" />
            </div>
            <span className="text-[11px] text-[var(--hv-text-muted)]">
              Up to 7 photos ({photos.length}/7 selected • max 10 MB each)
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              capture="environment"
              multiple
              onChange={handleFilesChange}
              className="sr-only"
            />
          </label>

          {previews.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {previews.map((url, idx) => (
                <div key={url} className="relative aspect-square rounded-lg overflow-hidden border border-[var(--hv-border)]">
                  <img src={url} alt="" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removePhoto(idx)}
                    aria-label="Remove photo"
                    className="absolute top-1 right-1 rounded-full bg-black/70 text-white p-1"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>

        <div className="grid grid-cols-2 gap-3 pb-4">
          <Button
            type="button"
            variant="secondary"
            size="lg"
            disabled={submitting}
            onClick={() => submitProperty(false)}
          >
            Save Draft
          </Button>
          <Button type="submit" size="lg" disabled={submitting}>
            {submitting ? 'Submitting...' : 'Submit for Approval'}
          </Button>
        </div>
      </form>
    </div>
  );
}
