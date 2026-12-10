'use client';

import { useCallback, useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AtSign, Globe, Mail, Shield } from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import { useAdminFeedback } from '@/components/admin/AdminFeedbackProvider';
import MediaPickerField from '@/components/admin/MediaPickerField';

const settingsSchema = z.object({
  site_name: z.string().max(255).optional(),
  site_description: z.string().max(500).optional(),
  journalist_name: z.string().max(255).optional(),
  positioning_line: z.string().max(255).optional(),
  bio: z.string().optional(),
  header_tagline: z.string().max(255).optional(),
  footer_text: z.string().max(255).optional(),
  case_files_intro: z.string().max(500).optional(),
  newsletter_heading: z.string().max(255).optional(),
  contact_intro: z.string().max(500).optional(),
  accent_color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Use 6-digit hex like #26356B').optional().or(z.literal('')),
  portrait_media_id: z.number().int().positive().nullable().optional(),
  social_links: z.array(z.string().url().or(z.literal(''))).optional().default([]),
  contact_details: z.string().optional(),
  contact_notification_email: z.string().email().optional().or(z.literal('')),
  newsletter_copy: z.string().optional(),
  newsletter_consent_version: z.string().max(20).optional(),
});

type SettingsForm = z.infer<typeof settingsSchema>;

const defaultSocialLinks = [
  { platform: 'Twitter', url: '', Icon: AtSign },
  { platform: 'LinkedIn', url: '', Icon: Globe },
  { platform: 'Email', url: '', Icon: Mail },
  { platform: 'Signal', url: '', Icon: Shield },
];

export default function AdminSettingsPage() {
  const { notify } = useAdminFeedback();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingAccount, setSavingAccount] = useState(false);
  const [accountForm, setAccountForm] = useState({
    name: '',
    email: '',
    current_password: '',
    new_password: '',
    new_password_confirmation: '',
  });
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const {
    control,
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<z.input<typeof settingsSchema>, unknown, SettingsForm>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      site_name: '',
      site_description: '',
      journalist_name: '',
      positioning_line: '',
      bio: '',
      header_tagline: '',
      footer_text: '',
      case_files_intro: '',
      newsletter_heading: '',
      contact_intro: '',
      accent_color: '#26356B',
      portrait_media_id: null,
      social_links: defaultSocialLinks.map(l => l.url),
      contact_details: '',
      contact_notification_email: '',
      newsletter_copy: '',
      newsletter_consent_version: '1.0',
    },
  });

  const loadSettings = useCallback(async () => {
    try {
      const [response, userRes] = await Promise.all([
        api.adminGetSettings(),
        api.getUser().catch(() => null),
      ]);
      const settings = response.data;

      if (userRes?.data) {
        setAccountForm((prev) => ({
          ...prev,
          name: userRes.data.name || '',
          email: userRes.data.email || '',
        }));
      }

      if (settings.site_name) setValue('site_name', settings.site_name);
      if (settings.site_description) setValue('site_description', settings.site_description);
      if (settings.journalist_name) setValue('journalist_name', settings.journalist_name);
      if (settings.positioning_line) setValue('positioning_line', settings.positioning_line);
      if (settings.bio) setValue('bio', settings.bio);
      if (settings.header_tagline) setValue('header_tagline', settings.header_tagline);
      if (settings.footer_text) setValue('footer_text', settings.footer_text);
      if (settings.case_files_intro) setValue('case_files_intro', settings.case_files_intro);
      if (settings.newsletter_heading) setValue('newsletter_heading', settings.newsletter_heading);
      if (settings.contact_intro) setValue('contact_intro', settings.contact_intro);
      if (settings.accent_color) setValue('accent_color', settings.accent_color);
      if (settings.portrait_media_id) setValue('portrait_media_id', Number(settings.portrait_media_id));
      if (settings.social_links) {
        const urls = settings.social_links.map((s: unknown) =>
          typeof s === 'string' ? s : (s as { url?: string }).url || ''
        );
        setValue('social_links', urls);
      }
      if (settings.contact_details) {
        setValue(
          'contact_details',
          typeof settings.contact_details === 'string'
            ? settings.contact_details
            : JSON.stringify(settings.contact_details, null, 2)
        );
      }
      if (settings.newsletter_copy) setValue('newsletter_copy', settings.newsletter_copy);
      if (settings.newsletter_consent_version) setValue('newsletter_consent_version', settings.newsletter_consent_version);
      if (settings.contact_notification_email) setValue('contact_notification_email', settings.contact_notification_email);
    } catch (error) {
      console.error('Failed to load settings:', error);
    } finally {
      setLoading(false);
    }
  }, [setValue]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const onSubmit = async (data: SettingsForm) => {
    setSaving(true);
    setMessage(null);
    try {
      const payload: Record<string, unknown> = { ...data };

      if (data.contact_details?.trim()) {
        let parsed: unknown;
        try {
          parsed = JSON.parse(data.contact_details);
        } catch {
          setMessage({ type: 'error', text: 'Contact details must be valid JSON.' });
          return;
        }
        payload.contact_details = parsed;
      } else {
        payload.contact_details = {};
      }

      if (!data.contact_notification_email) {
        delete payload.contact_notification_email;
      }

      await api.adminUpdateSettings(payload);
      setMessage({ type: 'success', text: 'Settings saved successfully.' });
    } catch (error) {
      console.error('Failed to save settings:', error);
      setMessage({ type: 'error', text: 'Failed to save settings. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-muted">Loading...</div>;
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="text-muted mt-1">Configure site-wide settings and journalist profile.</p>
      </div>

      {message && (
        <div className={`p-4 border ${message.type === 'success' ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-700'}`}>
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
        {/* Journalist Identity */}
        <section className="card p-6 space-y-6">
          <h2 className="text-xl font-bold border-b border-hairline pb-3">Journalist Identity</h2>

          <div>
            <label htmlFor="journalist_name" className="label">
              Name <span className="text-red-500">*</span>
            </label>
            <input
              id="journalist_name"
              type="text"
              {...register('journalist_name')}
              className="input"
              placeholder="Full name as it should appear on the site"
            />
            {errors.journalist_name && <p className="text-red-600 text-sm mt-1">{errors.journalist_name.message}</p>}
          </div>

          <div>
            <label htmlFor="positioning_line" className="label">
              Positioning Line
            </label>
            <input
              id="positioning_line"
              type="text"
              {...register('positioning_line')}
              className="input"
              placeholder="One-line professional description (e.g., 'Investigative journalist covering environment and labor in Bangladesh')"
            />
            {errors.positioning_line && <p className="text-red-600 text-sm mt-1">{errors.positioning_line.message}</p>}
          </div>

          <div>
            <label htmlFor="bio" className="label">Bio</label>
            <textarea
              id="bio"
              {...register('bio')}
              className="input min-h-[120px] font-serif"
              placeholder="A short biography for the About section..."
            />
          </div>

          <Controller
            name="portrait_media_id"
            control={control}
            render={({ field }) => (
              <MediaPickerField
                label="Journalist Portrait"
                value={typeof field.value === 'number' ? field.value : null}
                onChange={field.onChange}
              />
            )}
          />
        </section>

        {/* Social Links */}
        <section className="card p-6 space-y-6">
          <h2 className="text-xl font-bold border-b border-hairline pb-3">Social & Contact Links</h2>
          <p className="text-sm text-muted">These appear in the footer and contact section.</p>

          <div className="space-y-4">
            {defaultSocialLinks.map((link, index) => {
              const Icon = link.Icon;
              return (
                <div key={link.platform} className="flex items-center gap-4">
                  <span className="w-10 h-10 rounded-xl bg-manila flex items-center justify-center text-muted flex-shrink-0">
                    <Icon className="w-4 h-4" />
                  </span>
                  <label className="label w-24 mb-0">{link.platform}</label>
                  <input
                    type="url"
                    {...register(`social_links.${index}`)}
                    className="input flex-1"
                    placeholder={`https://${link.platform.toLowerCase()}.com/...`}
                  />
                </div>
              );
            })}
          </div>
        </section>

        {/* Newsletter */}
        <section className="card p-6 space-y-6">
          <h2 className="text-xl font-bold border-b border-hairline pb-3">Newsletter</h2>

          <div>
            <label htmlFor="newsletter_heading" className="label">Newsletter Heading</label>
            <input
              id="newsletter_heading"
              type="text"
              {...register('newsletter_heading')}
              className="input"
              placeholder="Dispatches Newsletter"
            />
          </div>

          <div>
            <label htmlFor="newsletter_copy" className="label">Signup Copy</label>
            <textarea
              id="newsletter_copy"
              {...register('newsletter_copy')}
              className="input min-h-[100px] font-serif"
              placeholder="Text shown on the newsletter signup form..."
            />
          </div>

          <div>
            <label htmlFor="newsletter_consent_version" className="label">Consent Text Version</label>
            <input
              id="newsletter_consent_version"
              type="text"
              {...register('newsletter_consent_version')}
              className="input w-48"
              placeholder="1.0"
            />
            <p className="text-sm text-muted mt-1">Increment when consent text changes to track what subscribers agreed to.</p>
          </div>

          <div>
            <label htmlFor="contact_notification_email" className="label">Contact Notification Email</label>
            <input
              id="contact_notification_email"
              type="email"
              {...register('contact_notification_email')}
              className="input"
              placeholder="admin@example.com"
            />
            <p className="text-sm text-muted mt-1">Email address to receive contact form submissions.</p>
          </div>
        </section>

        {/* Branding, Theme & Copy */}
        <section className="card p-6 space-y-6">
          <h2 className="text-xl font-bold border-b border-hairline pb-3">Branding, Theme &amp; Site Copy</h2>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="site_name" className="label">Website Name (Title &amp; SEO)</label>
              <input
                id="site_name"
                type="text"
                {...register('site_name')}
                className="input"
                placeholder="e.g., Jane Doe Reporting"
              />
            </div>

            <div>
              <label htmlFor="accent_color" className="label">Accent Color (Hex)</label>
              <input
                id="accent_color"
                type="text"
                {...register('accent_color')}
                className="input font-mono"
                placeholder="#26356B"
              />
              {errors.accent_color && <p className="text-red-600 text-sm mt-1">{errors.accent_color.message}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="site_description" className="label">Site Meta Description</label>
            <input
              id="site_description"
              type="text"
              {...register('site_description')}
              className="input"
              placeholder="Independent journalism archive and publishing platform."
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="header_tagline" className="label">Header Tagline</label>
              <input
                id="header_tagline"
                type="text"
                {...register('header_tagline')}
                className="input"
                placeholder="Independent Archive & Dispatches"
              />
            </div>

            <div>
              <label htmlFor="footer_text" className="label">Footer Note</label>
              <input
                id="footer_text"
                type="text"
                {...register('footer_text')}
                className="input"
                placeholder="Published independently."
              />
            </div>
          </div>

          <div>
            <label htmlFor="case_files_intro" className="label">Case Files Section Intro</label>
            <input
              id="case_files_intro"
              type="text"
              {...register('case_files_intro')}
              className="input"
              placeholder="Curated dossiers for sustained investigations and multi-part reporting."
            />
          </div>

          <div>
            <label htmlFor="contact_intro" className="label">Contact Page Intro</label>
            <input
              id="contact_intro"
              type="text"
              {...register('contact_intro')}
              className="input"
              placeholder="For tips, corrections, or collaboration inquiries."
            />
          </div>

          <div>
            <label htmlFor="contact_details" className="label">Contact Details (JSON)</label>
            <textarea
              id="contact_details"
              {...register('contact_details')}
              className="input min-h-[100px] font-mono text-sm"
              placeholder='{"email": "hello@example.com", "location": "Dhaka, Bangladesh"}'
            />
            <p className="text-sm text-muted mt-1">Additional contact information for the contact page.</p>
          </div>
        </section>

        {/* Actions */}
        <div className="flex items-center justify-end gap-4">
          <button type="button" onClick={loadSettings} className="btn btn-secondary">
            Reload
          </button>
          <button type="submit" disabled={saving} className="btn btn-primary">
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>

      {/* Admin Account & Password */}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setSavingAccount(true);
          try {
            await api.updateAccount({
              name: accountForm.name,
              email: accountForm.email,
              current_password: accountForm.current_password || undefined,
              new_password: accountForm.new_password || undefined,
              new_password_confirmation: accountForm.new_password_confirmation || undefined,
            });
            setAccountForm((prev) => ({
              ...prev,
              current_password: '',
              new_password: '',
              new_password_confirmation: '',
            }));
            notify('Admin account updated.', 'success');
          } catch (err: unknown) {
            notify(getApiErrorMessage(err, 'Failed to update account'), 'error');
          } finally {
            setSavingAccount(false);
          }
        }}
        className="card p-6 space-y-6"
      >
        <h2 className="text-xl font-bold border-b border-hairline pb-3">Admin Account &amp; Password</h2>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="account_name" className="label">Admin Name</label>
            <input
              id="account_name"
              type="text"
              required
              value={accountForm.name}
              onChange={(e) => setAccountForm((prev) => ({ ...prev, name: e.target.value }))}
              className="input"
            />
          </div>
          <div>
            <label htmlFor="account_email" className="label">Admin Email</label>
            <input
              id="account_email"
              type="email"
              required
              value={accountForm.email}
              onChange={(e) => setAccountForm((prev) => ({ ...prev, email: e.target.value }))}
              className="input"
            />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label htmlFor="current_password" className="label">Current Password</label>
            <input
              id="current_password"
              type="password"
              value={accountForm.current_password}
              onChange={(e) => setAccountForm((prev) => ({ ...prev, current_password: e.target.value }))}
              className="input"
              placeholder="Required to change password"
            />
          </div>
          <div>
            <label htmlFor="new_password" className="label">New Password</label>
            <input
              id="new_password"
              type="password"
              value={accountForm.new_password}
              onChange={(e) => setAccountForm((prev) => ({ ...prev, new_password: e.target.value }))}
              className="input"
              placeholder="Min 8 characters"
            />
          </div>
          <div>
            <label htmlFor="new_password_confirmation" className="label">Confirm New Password</label>
            <input
              id="new_password_confirmation"
              type="password"
              value={accountForm.new_password_confirmation}
              onChange={(e) => setAccountForm((prev) => ({ ...prev, new_password_confirmation: e.target.value }))}
              className="input"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={savingAccount} className="btn btn-primary">
            {savingAccount ? 'Updating...' : 'Update Account'}
          </button>
        </div>
      </form>
    </div>
  );
}