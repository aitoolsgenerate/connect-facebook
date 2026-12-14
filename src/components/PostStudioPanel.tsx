import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Link2,
  MessageCircle,
  Phone,
  Send,
  Upload,
  Wand2,
} from 'lucide-react';
import { api } from '../lib/api';
import { renderPostGraphicDataUrl } from '../lib/imageStudio';
import type {
  BackdropId,
  BusinessProfile,
  CtaType,
  FacebookPageInfo,
  TargetType,
  TemplateStyle,
  UserWorkspace,
} from '../types';

interface PostStudioPanelProps {
  user: UserWorkspace;
  onPostSaved: (updatedUser: UserWorkspace) => void;
  onOpenBilling: () => void;
  onGoToSchedule: () => void;
}

function getDefaultScheduleLocal(): string {
  const d = new Date(Date.now() + 2 * 60 * 60 * 1000);
  d.setMinutes(0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`;
}

export const PostStudioPanel: React.FC<PostStudioPanelProps> = ({
  user,
  onPostSaved,
  onOpenBilling,
  onGoToSchedule,
}) => {
  const profile: BusinessProfile = user.businessProfile;
  const [topic, setTopic] = useState('');
  const [generating, setGenerating] = useState(false);

  const [headline, setHeadline] = useState(
    profile.businessName ? `${profile.businessName} Daily Spotlight` : 'Special Offer Today'
  );
  const [subheadline, setSubheadline] = useState(
    profile.productsServices.slice(0, 110) || 'Quality products and fast direct service.'
  );
  const [badgeText, setBadgeText] = useState('Featured Today');
  const [caption, setCaption] = useState('');
  const [hashtagsText, setHashtagsText] = useState('#LocalBusiness #DailyUpdate');

  const [templateStyle, setTemplateStyle] = useState<TemplateStyle>('photo_overlay');
  const [backdropId, setBackdropId] = useState<BackdropId>('minimal');
  const [customPhotoUrl, setCustomPhotoUrl] = useState<string | undefined>(undefined);
  const [accentColor, setAccentColor] = useState('#1877F2');

  const [ctaType, setCtaType] = useState<CtaType>(profile.defaultCtaType || 'whatsapp');
  const [whatsappNumber, setWhatsappNumber] = useState(profile.whatsappNumber);
  const [phoneNumber, setPhoneNumber] = useState(profile.phoneNumber);
  const [websiteUrl, setWebsiteUrl] = useState(profile.websiteUrl);
  const [ctaPrefillMessage, setCtaPrefillMessage] = useState(profile.ctaPrefillMessage);

  const [targetType, setTargetType] = useState<TargetType>(profile.targetType);
  const [selectedPageId, setSelectedPageId] = useState(
    profile.selectedPageId || user.pages[0]?.id || ''
  );
  const [scheduledLocal, setScheduledLocal] = useState(getDefaultScheduleLocal);

  const [renderedPng, setRenderedPng] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  const activePage: FacebookPageInfo | undefined = useMemo(
    () => user.pages.find((p) => p.id === selectedPageId) ?? user.pages[0],
    [user.pages, selectedPageId]
  );

  const currentCtaRawValue =
    ctaType === 'whatsapp'
      ? whatsappNumber
      : ctaType === 'call'
        ? phoneNumber
        : ctaType === 'link'
          ? websiteUrl
          : '';

  const previewCtaUrl = useMemo(() => {
    if (ctaType === 'whatsapp') {
      const digits = whatsappNumber.replace(/[^\d]/g, '');
      if (!digits) return '';
      const q = ctaPrefillMessage.trim()
        ? `?text=${encodeURIComponent(ctaPrefillMessage.trim())}`
        : '';
      return `https://wa.me/${digits}${q}`;
    }
    if (ctaType === 'call') {
      const digits = phoneNumber.replace(/[^\d+]/g, '');
      return digits ? `tel:${digits}` : '';
    }
    if (ctaType === 'link') {
      return websiteUrl.trim();
    }
    return '';
  }, [ctaType, whatsappNumber, phoneNumber, websiteUrl, ctaPrefillMessage]);

  useEffect(() => {
    let active = true;
    const render = async () => {
      const dataUrl = await renderPostGraphicDataUrl({
        businessName: activePage?.name || profile.businessName || 'My Business',
        headline,
        subheadline,
        badgeText,
        templateStyle,
        backdropId,
        customPhotoUrl,
        accentColor,
        ctaType,
        ctaDisplayText: currentCtaRawValue,
      });
      if (active && dataUrl) {
        setRenderedPng(dataUrl);
      }
    };
    void render();
    return () => {
      active = false;
    };
  }, [
    activePage?.name,
    profile.businessName,
    headline,
    subheadline,
    badgeText,
    templateStyle,
    backdropId,
    customPhotoUrl,
    accentColor,
    ctaType,
    currentCtaRawValue,
  ]);

  const handleAiGenerate = async () => {
    setStatusMessage(null);
    setGenerating(true);
    try {
      const { generated } = await api.generatePost(topic);
      setHeadline(generated.headline);
      setSubheadline(generated.subheadline);
      setBadgeText(generated.badgeText);
      setCaption(generated.caption);
      setHashtagsText(generated.hashtags.join(' '));
      setTemplateStyle(generated.templateStyle);
      setBackdropId(generated.backdropId);
      setAccentColor(generated.accentColor);
      setCtaType(generated.recommendedCta);
      setStatusMessage({
        type: 'ok',
        text: 'Generated post caption and promotional image design from your business profile.',
      });
    } catch (err) {
      setStatusMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to generate post right now.',
      });
    } finally {
      setGenerating(false);
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setStatusMessage({ type: 'err', text: 'Please select a PNG, JPG, or WebP image file.' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCustomPhotoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSavePost = async (action: 'publish_now' | 'schedule' | 'draft') => {
    setStatusMessage(null);
    if (!caption.trim()) {
      setStatusMessage({
        type: 'err',
        text: 'Write a caption or click Generate Post & Image first.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const hashtags = hashtagsText
        .split(/\s+/)
        .map((h) => h.trim())
        .filter(Boolean)
        .map((h) => (h.startsWith('#') ? h : `#${h}`));

      const res = await api.createPost({
        action,
        headline,
        subheadline,
        badgeText,
        caption,
        hashtags,
        templateStyle,
        backdropId,
        accentColor,
        imageDataUrl: renderedPng || undefined,
        ctaType,
        ctaRawValue: currentCtaRawValue,
        ctaPrefillMessage,
        targetType,
        pageId: selectedPageId,
        scheduledAt: action === 'schedule' ? new Date(scheduledLocal).toISOString() : undefined,
      });

      onPostSaved(res.user);
      setStatusMessage({
        type: 'ok',
        text:
          action === 'publish_now'
            ? targetType === 'profile'
              ? 'Post saved as ready! Use the Share to Profile action in Schedule & Comments.'
              : 'Post published to your Facebook Page with your Call-to-Action button.'
            : action === 'schedule'
              ? 'Post scheduled! Our daily scheduler will publish it automatically.'
              : 'Draft saved.',
      });
    } catch (err) {
      const typed = err as Error & { upgradeRequired?: boolean };
      if (typed.upgradeRequired) {
        onOpenBilling();
      }
      setStatusMessage({
        type: 'err',
        text: typed.message || 'Unable to save post.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
            AI Post &amp; Image Studio
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Generate Facebook post copy and a static 1080×1080 graphic from your business profile,
            then attach a WhatsApp, Phone, or Link button.
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToSchedule}
          className="min-h-[40px] px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          View Scheduled Queue
        </button>
      </div>

      {statusMessage && (
        <div
          className={`p-3.5 rounded-xl border text-sm ${
            statusMessage.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {statusMessage.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Composer & CTA Controls */}
        <div className="lg:col-span-7 space-y-6">
          {/* AI Prompt Bar */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">
                1. Generate from Business Details ({profile.businessName || 'Setup Needed'})
              </h3>
              <span className="text-xs text-slate-500">Text &amp; Static Image</span>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Optional topic (e.g., Weekend 20% discount, New arrival, Free delivery)"
                className="flex-1 min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="button"
                disabled={generating}
                onClick={() => void handleAiGenerate()}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 rounded-lg bg-[#1877F2] text-white text-xs font-semibold hover:bg-blue-700 transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <Wand2 className="w-4 h-4" />
                <span>{generating ? 'Generating...' : 'Generate Post & Image'}</span>
              </button>
            </div>
          </div>

          {/* Graphic & Caption Editor */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900">
              2. Customize Graphic &amp; Caption
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Image Headline
                </label>
                <input
                  type="text"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Offer / Kicker Tag
                </label>
                <input
                  type="text"
                  value={badgeText}
                  onChange={(e) => setBadgeText(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Image Subheadline
              </label>
              <input
                type="text"
                value={subheadline}
                onChange={(e) => setSubheadline(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Visual Layout
                </label>
                <select
                  value={templateStyle}
                  onChange={(e) => setTemplateStyle(e.target.value as TemplateStyle)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-900 bg-white"
                >
                  <option value="photo_overlay">Photo Overlay</option>
                  <option value="editorial">Editorial Split</option>
                  <option value="bold_offer">Bold Offer</option>
                  <option value="clean_card">Clean Typographic</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Backdrop Photo
                </label>
                <select
                  value={backdropId}
                  onChange={(e) => {
                    setCustomPhotoUrl(undefined);
                    setBackdropId(e.target.value as BackdropId);
                  }}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-900 bg-white"
                >
                  <option value="minimal">Minimal Studio</option>
                  <option value="cafe">Retail &amp; Cafe</option>
                  <option value="workspace">Service Desk</option>
                  <option value="solid">Clean Solid</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Upload Your Photo
                </label>
                <label className="min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 flex items-center justify-center gap-1.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{customPhotoUrl ? 'Photo Added' : 'Choose Image'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Facebook Post Caption
              </label>
              <textarea
                rows={4}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Write your Facebook caption or click Generate Post & Image above..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Hashtags
              </label>
              <input
                type="text"
                value={hashtagsText}
                onChange={(e) => setHashtagsText(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-700"
              />
            </div>
          </div>

          {/* Call-to-Action Button Prompt */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                3. Add WhatsApp Button, Number, or Link as Call-to-Action
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Choose the action button customers see right under your Facebook post.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
                  { id: 'call', label: 'Phone Call', icon: Phone },
                  { id: 'link', label: 'Website Link', icon: Link2 },
                  { id: 'none', label: 'No Button', icon: ImageIcon },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = ctaType === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCtaType(item.id)}
                    className={`min-h-[40px] px-2.5 py-1.5 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Icon
                      className={`w-3.5 h-3.5 shrink-0 ${
                        item.id === 'whatsapp' && active ? 'text-[#16A34A]' : ''
                      }`}
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            {ctaType === 'whatsapp' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    WhatsApp Number
                  </label>
                  <input
                    type="tel"
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    placeholder="+15550194820"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Pre-filled WhatsApp Greeting
                  </label>
                  <input
                    type="text"
                    value={ctaPrefillMessage}
                    onChange={(e) => setCtaPrefillMessage(e.target.value)}
                    placeholder="Hi! I want to order from your post."
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>
            )}

            {ctaType === 'call' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Phone Number for Call Now Button
                </label>
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="+15550194820"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums"
                />
              </div>
            )}

            {ctaType === 'link' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Destination Website / Order Link
                </label>
                <input
                  type="url"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="https://yourstore.com/offer"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            )}
          </div>

          {/* Publish / Schedule Bar */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900">
              4. Publish or Schedule Automatically
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Destination
                </label>
                <select
                  value={targetType === 'profile' ? '__profile__' : selectedPageId}
                  onChange={(e) => {
                    if (e.target.value === '__profile__') {
                      setTargetType('profile');
                    } else {
                      setTargetType('page');
                      setSelectedPageId(e.target.value);
                    }
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  {user.pages.map((p) => (
                    <option key={p.id} value={p.id}>
                      Page: {p.name}
                    </option>
                  ))}
                  <option value="__profile__">Personal Profile ({user.name})</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Schedule Date &amp; Time
                </label>
                <input
                  type="datetime-local"
                  value={scheduledLocal}
                  onChange={(e) => setScheduledLocal(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono tabular-nums"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleSavePost('publish_now')}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1877F2] text-white text-xs font-semibold hover:bg-blue-700 transition-colors disabled:opacity-60 whitespace-nowrap"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'Publishing...' : 'Publish to Facebook Now'}</span>
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleSavePost('schedule')}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors disabled:opacity-60 whitespace-nowrap"
              >
                <CalendarClock className="w-4 h-4" />
                <span>Schedule Post</span>
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleSavePost('draft')}
                className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                Save Draft
              </button>
            </div>
          </div>
        </div>

        {/* Right: Live Facebook Post Preview */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Live Facebook Post Preview</span>
            {renderedPng && (
              <a
                href={renderedPng}
                download="facebook-post-graphic.png"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1877F2] hover:underline"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download PNG</span>
              </a>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="p-4 flex items-center gap-3">
              <img
                src={activePage?.avatarUrl || user.avatarUrl}
                alt={activePage?.name || user.name}
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 truncate">
                  {targetType === 'profile'
                    ? `${user.name} (Profile)`
                    : activePage?.name || profile.businessName}
                </p>
                <p className="text-xs text-slate-500">Just now · Public</p>
              </div>
            </div>

            <div className="px-4 pb-3 text-sm text-slate-800 whitespace-pre-line leading-relaxed">
              {caption.trim() ||
                'Your generated Facebook post caption will appear here once you click Generate Post & Image or type your own copy.'}
              {hashtagsText.trim() && (
                <p className="mt-2 text-blue-700 text-xs font-medium">{hashtagsText}</p>
              )}
            </div>

            <div className="aspect-square w-full bg-slate-100 border-y border-slate-200 flex items-center justify-center overflow-hidden">
              {renderedPng ? (
                <img
                  src={renderedPng}
                  alt="Generated Facebook promotional graphic preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-xs text-slate-500">Rendering 1080×1080 graphic...</span>
              )}
            </div>

            {ctaType !== 'none' && (
              <div className="p-4 bg-slate-50 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-slate-500 truncate">
                    {ctaType === 'whatsapp'
                      ? 'WhatsApp Business Chat'
                      : ctaType === 'call'
                        ? 'Direct Phone Call'
                        : 'Website Link'}
                  </p>
                  <p className="text-xs font-mono text-slate-800 truncate">
                    {currentCtaRawValue || 'Enter number or link'}
                  </p>
                </div>

                {previewCtaUrl ? (
                  <a
                    href={previewCtaUrl}
                    target="_blank"
                    rel="noreferrer"
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white whitespace-nowrap shrink-0 ${
                      ctaType === 'whatsapp' ? 'bg-[#16A34A]' : 'bg-[#1877F2]'
                    }`}
                  >
                    {ctaType === 'whatsapp' ? (
                      <MessageCircle className="w-3.5 h-3.5" />
                    ) : ctaType === 'call' ? (
                      <Phone className="w-3.5 h-3.5" />
                    ) : (
                      <ExternalLink className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {ctaType === 'whatsapp'
                        ? 'WhatsApp'
                        : ctaType === 'call'
                          ? 'Call Now'
                          : 'Learn More'}
                    </span>
                  </a>
                ) : (
                  <span className="text-xs text-amber-700 font-medium">Add CTA value</span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
