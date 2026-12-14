import React, { useState } from 'react';
import { CheckCircle2, Save } from 'lucide-react';
import type { BusinessProfile, CtaType, FacebookPageInfo, TargetType } from '../types';

interface BusinessProfilePanelProps {
  profile: BusinessProfile;
  pages: FacebookPageInfo[];
  onSave: (updated: BusinessProfile) => Promise<void>;
  onGoToStudio: () => void;
}

export const BusinessProfilePanel: React.FC<BusinessProfilePanelProps> = ({
  profile,
  pages,
  onSave,
  onGoToStudio,
}) => {
  const [form, setForm] = useState<BusinessProfile>(profile);
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!form.businessName.trim() || !form.productsServices.trim()) {
      setError('Please enter your Business Name and Products/Services.');
      return;
    }
    setSaving(true);
    try {
      await onSave(form);
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save business details.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
            Business Details &amp; Daily Auto-Post Rules
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Tell us about your business on Facebook. Our AI reads these details every time it writes
            captions and designs your promotional images.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onGoToStudio}
            className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            Open Post Studio
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2 rounded-lg bg-[#1877F2] text-white text-xs font-semibold hover:bg-blue-700 transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Business Profile'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {savedBanner && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Business profile saved. AI post generation will now use these details.</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Business Identity */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <h3 className="text-base font-semibold text-slate-900">1. Business Identity</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Business / Page Name
              </label>
              <input
                type="text"
                required
                value={form.businessName}
                onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                placeholder="e.g., BrightLeaf Artisan Roasters"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Business Category / Niche
              </label>
              <input
                type="text"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="e.g., Clothing Boutique, Bakery, Clinic"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Products, Services &amp; Key Offers
            </label>
            <textarea
              rows={3}
              required
              value={form.productsServices}
              onChange={(e) => setForm({ ...form, productsServices: e.target.value })}
              placeholder="Describe what you sell, daily deals, pricing highlights, or delivery areas..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Target Customers &amp; Location
            </label>
            <input
              type="text"
              value={form.targetAudience}
              onChange={(e) => setForm({ ...form, targetAudience: e.target.value })}
              placeholder="e.g., Local families, office teams, online buyers nationwide"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Brand Writing Tone
              </label>
              <select
                value={form.brandTone}
                onChange={(e) =>
                  setForm({
                    ...form,
                    brandTone: e.target.value as BusinessProfile['brandTone'],
                  })
                }
                className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="Friendly">Friendly &amp; Conversational</option>
                <option value="Professional">Professional &amp; Trustworthy</option>
                <option value="Promotional">Direct Offer &amp; Sales</option>
                <option value="Educational">Helpful Tips &amp; Guides</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Post Language
              </label>
              <input
                type="text"
                value={form.language}
                onChange={(e) => setForm({ ...form, language: e.target.value })}
                placeholder="English, Urdu, Spanish, Arabic..."
                className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Right Column: Facebook Destination, Daily Schedule & Default CTA */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h3 className="text-base font-semibold text-slate-900">
              2. Facebook Destination &amp; Daily Auto-Post
            </h3>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Publish Destination
              </label>
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-lg">
                {(['page', 'profile'] as TargetType[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setForm({ ...form, targetType: t })}
                    className={`min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      form.targetType === t
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t === 'page' ? 'Facebook Page' : 'Personal Profile'}
                  </button>
                ))}
              </div>
              {form.targetType === 'profile' && (
                <p className="mt-2 text-xs text-amber-700">
                  Meta restricts third-party API auto-posting to personal profiles; due posts prepare
                  a 1-tap Share to Profile button.
                </p>
              )}
            </div>

            {form.targetType === 'page' && pages.length > 0 && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Select Connected Facebook Page
                </label>
                <select
                  value={form.selectedPageId}
                  onChange={(e) => setForm({ ...form, selectedPageId: e.target.value })}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {pages.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.category})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-slate-900">Daily Auto-Posting</p>
                <p className="text-xs text-slate-500">
                  Automatically generate &amp; post daily from your business profile
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={form.dailyAutoPostEnabled}
                onClick={() =>
                  setForm({ ...form, dailyAutoPostEnabled: !form.dailyAutoPostEnabled })
                }
                className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                  form.dailyAutoPostEnabled ? 'bg-[#1877F2]' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow transition ${
                    form.dailyAutoPostEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {form.dailyAutoPostEnabled && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Daily Publish Time (Server Time)
                </label>
                <input
                  type="time"
                  value={form.dailyPostTime}
                  onChange={(e) => setForm({ ...form, dailyPostTime: e.target.value })}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h3 className="text-base font-semibold text-slate-900">
              3. Default Call-to-Action Button (WhatsApp / Number / Link)
            </h3>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Preferred CTA Option
              </label>
              <select
                value={form.defaultCtaType}
                onChange={(e) =>
                  setForm({ ...form, defaultCtaType: e.target.value as CtaType })
                }
                className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="whatsapp">WhatsApp Message Button</option>
                <option value="call">Phone Number (Call Now)</option>
                <option value="link">Website / Store Link</option>
                <option value="none">No Call-to-Action Button</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                WhatsApp Business Number (with country code)
              </label>
              <input
                type="tel"
                value={form.whatsappNumber}
                onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
                placeholder="+15550194820 or +923001234567"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Pre-filled WhatsApp Customer Message
              </label>
              <input
                type="text"
                value={form.ctaPrefillMessage}
                onChange={(e) => setForm({ ...form, ctaPrefillMessage: e.target.value })}
                placeholder="Hi! I saw your Facebook post and want to order."
                className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={form.phoneNumber}
                  onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
                  placeholder="+15550194820"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Website / Link URL
                </label>
                <input
                  type="url"
                  value={form.websiteUrl}
                  onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })}
                  placeholder="https://yourstore.com"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
};
