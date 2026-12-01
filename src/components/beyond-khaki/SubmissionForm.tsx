import { useEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, AlertCircle, Loader2, ShieldCheck } from 'lucide-react';
import {
  BEYOND_KHAKI_PRIVACY_NOTICE_VERSION,
  NIGERIAN_STATES,
  NYSC_STATUS_OPTIONS,
  PARTICIPATION_OPTIONS,
  STORY_CATEGORIES,
  type BeyondKhakiFormValues,
  type BeyondKhakiSubmitRequest,
  type BeyondKhakiSubmitResponse,
  type NyscStatus,
  type ParticipationType,
} from '../../types/beyondKhaki';
import { trackBeyondKhakiEvent } from '../../lib/analytics';
import PrivacyNoticeModal from './PrivacyNoticeModal';

interface SubmissionFormProps {
  selectedParticipation?: ParticipationType;
  onNavigateCommunity: () => void;
  focusTrigger?: number;
}

const INITIAL_VALUES: BeyondKhakiFormValues = {
  fullName: '',
  email: '',
  whatsappNumber: '',
  nyscStatus: '',
  stateOfService: '',
  serviceYear: '',
  storyCategory: '',
  storySummary: '',
  additionalContext: '',
  preferredParticipationType: 'guest',
  preferAnonymous: false,
  socialProfileUrl: '',
  interviewAvailability: '',
  contactConsent: false,
  privacyNoticeAccepted: false,
};

const SENSITIVE_ID_REGEX =
  /\b(?:NY\/\d{4}\/[A-Z0-9]{1,4}\/\d{4,7}|[A-Z]{2}\/\d{2}[A-C]\/\d{4}|(?:BVN|NIN)\s*(?:is|:|=|#|-)?\s*\d{11})\b/i;

export default function SubmissionForm({
  selectedParticipation,
  onNavigateCommunity,
  focusTrigger,
}: SubmissionFormProps) {
  const [values, setValues] = useState<BeyondKhakiFormValues>(() => ({
    ...INITIAL_VALUES,
    preferredParticipationType: selectedParticipation ?? 'guest',
  }));
  const [honeypot, setHoneypot] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof BeyondKhakiFormValues, string>>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success'>('idle');
  const [submissionId, setSubmissionId] = useState<string | null>(null);
  const [isPrivacyModalOpen, setIsPrivacyModalOpen] = useState(false);

  const mountedAtRef = useRef<number>(Date.now());
  const hasTrackedStartRef = useRef<boolean>(false);
  const firstInputRef = useRef<HTMLInputElement>(null);
  const successHeadingRef = useRef<HTMLHeadingElement>(null);

  // Sync participation choice when user clicks a specific hero/CTA button
  useEffect(() => {
    if (selectedParticipation && status !== 'success') {
      setValues((prev) => ({
        ...prev,
        preferredParticipationType: selectedParticipation,
      }));
    }
  }, [selectedParticipation, status]);

  // Focus first field politely when triggered by an explicit CTA click
  useEffect(() => {
    if (focusTrigger && focusTrigger > 0 && status !== 'success') {
      const timer = window.setTimeout(() => {
        firstInputRef.current?.focus({ preventScroll: true });
      }, 350);
      return () => window.clearTimeout(timer);
    }
  }, [focusTrigger, status]);

  // Move focus to success confirmation for screen-reader and keyboard users
  useEffect(() => {
    if (status === 'success') {
      successHeadingRef.current?.focus();
    }
  }, [status]);

  const markApplicationStarted = () => {
    if (!hasTrackedStartRef.current) {
      hasTrackedStartRef.current = true;
      trackBeyondKhakiEvent('beyond_khaki_application_started', {
        participation_type: values.preferredParticipationType,
      });
    }
  };

  const updateField = <K extends keyof BeyondKhakiFormValues>(
    field: K,
    value: BeyondKhakiFormValues[K]
  ) => {
    markApplicationStarted();
    setValues((prev) => {
      const next = { ...prev, [field]: value };
      // Clear service-only fields when switching to prospective
      if (field === 'nyscStatus' && value === 'prospective') {
        next.stateOfService = '';
        next.serviceYear = '';
      }
      // Clear interview availability if switching to story-only
      if (field === 'preferredParticipationType' && value === 'story_only') {
        next.interviewAvailability = '';
      }
      return next;
    });
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
    if (serverError) setServerError(null);
  };

  const validateClient = (): Partial<Record<keyof BeyondKhakiFormValues, string>> => {
    const errors: Partial<Record<keyof BeyondKhakiFormValues, string>> = {};
    const name = values.fullName.trim();
    const email = values.email.trim();
    const summary = values.storySummary.trim();

    if (name.length < 2) {
      errors.fullName = 'Please enter your full or preferred name.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      errors.email = 'Please enter a valid email address.';
    }
    if (!values.nyscStatus) {
      errors.nyscStatus = 'Please select your current NYSC status.';
    }
    if (!values.storyCategory) {
      errors.storyCategory = 'Please select a story category.';
    }
    if (summary.length < 30) {
      errors.storySummary = 'Please share at least 30 characters describing your story or topic.';
    } else if (SENSITIVE_ID_REGEX.test(`${summary}\n${values.additionalContext}`)) {
      errors.storySummary =
        'Please remove any state code, call-up number, BVN, or NIN. We do not collect ID numbers.';
    }
    if (values.whatsappNumber.trim()) {
      const digits = values.whatsappNumber.replace(/\D/g, '');
      if (digits.length < 7 || digits.length > 15) {
        errors.whatsappNumber = 'Please enter a valid WhatsApp or phone number.';
      }
    }
    if (values.socialProfileUrl.trim()) {
      const candidate = /^https?:\/\//i.test(values.socialProfileUrl.trim())
        ? values.socialProfileUrl.trim()
        : `https://${values.socialProfileUrl.trim()}`;
      try {
        const u = new URL(candidate);
        if (!u.hostname.includes('.')) {
          errors.socialProfileUrl = 'Please enter a valid profile URL.';
        }
      } catch {
        errors.socialProfileUrl = 'Please enter a valid profile URL.';
      }
    }
    if (!values.contactConsent) {
      errors.contactConsent = 'Please confirm that NYSC Diary may contact you about this submission.';
    }
    if (!values.privacyNoticeAccepted) {
      errors.privacyNoticeAccepted = 'Please confirm that you have read the privacy notice.';
    }

    return errors;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status === 'submitting') return;

    const clientErrors = validateClient();
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      setServerError('Please review the highlighted fields before submitting.');
      return;
    }

    setStatus('submitting');
    setServerError(null);
    setFieldErrors({});

    const payload: BeyondKhakiSubmitRequest = {
      ...values,
      fullName: values.fullName.trim(),
      email: values.email.trim(),
      whatsappNumber: values.whatsappNumber.trim(),
      serviceYear: values.serviceYear.trim(),
      storySummary: values.storySummary.trim(),
      additionalContext: values.additionalContext.trim(),
      socialProfileUrl: values.socialProfileUrl.trim(),
      interviewAvailability: values.interviewAvailability.trim(),
      privacyNoticeVersion: BEYOND_KHAKI_PRIVACY_NOTICE_VERSION,
      website: honeypot,
      submittedAfterMs: Date.now() - mountedAtRef.current,
    };

    try {
      const response = await fetch('/api/beyond-khaki/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        // Happens e.g. on local `vite dev` without Cloudflare Pages Functions running
        setStatus('idle');
        setServerError(
          'Unable to reach the submission server right now. Your answers have been preserved — please try again shortly.'
        );
        return;
      }

      const data = (await response.json()) as BeyondKhakiSubmitResponse;

      if (!response.ok || !data.success) {
        if (data.fieldErrors) {
          setFieldErrors(data.fieldErrors);
        }
        setServerError(
          data.error ||
            'We could not complete your submission right now. Your entries are preserved — please try again.'
        );
        setStatus('idle');
        return;
      }

      // Confirmed server-side persistence!
      trackBeyondKhakiEvent('beyond_khaki_application_submitted', {
        participation_type: values.preferredParticipationType,
        nysc_status: values.nyscStatus as NyscStatus,
        story_category: values.storyCategory,
      });

      setSubmissionId(data.submissionId ?? null);
      setStatus('success');
    } catch {
      setStatus('idle');
      setServerError(
        'A network error interrupted your submission. Please check your connection — your form entries are still here.'
      );
    }
  };

  const showServiceDetails = values.nyscStatus !== '' && values.nyscStatus !== 'prospective';
  const showGuestAvailability = values.preferredParticipationType !== 'story_only';

  if (status === 'success') {
    return (
      <div
        className="bg-white border border-bk-khaki/50 rounded-2xl p-8 sm:p-10 max-w-2xl"
        role="status"
        aria-live="polite"
      >
        <div className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-bk-forest text-bk-lime mb-6">
          <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
        </div>

        <h3
          ref={successHeadingRef}
          tabIndex={-1}
          className="text-3xl sm:text-4xl font-editorial text-bk-forest mb-4 focus:outline-none"
        >
          Thank you for sharing your story.
        </h3>

        <p className="font-body text-bk-forest/80 text-base leading-relaxed mb-4">
          The Beyond Khaki editorial team will review your submission. If your story is selected,
          we will contact you using the details you provided.
        </p>

        <p className="font-body text-bk-forest/80 text-base leading-relaxed mb-6">
          In the meantime, stay connected with the NYSC Diary community.
        </p>

        {submissionId && (
          <p className="text-xs font-display tracking-wide text-bk-forest/55 mb-7">
            Submission reference: <span className="font-semibold text-bk-forest/80">{submissionId}</span>
          </p>
        )}

        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={() => {
              trackBeyondKhakiEvent('beyond_khaki_community_link_clicked', {
                source: 'submission_confirmation',
              });
              onNavigateCommunity();
            }}
            className="inline-flex items-center gap-2 px-6 py-3 bg-bk-forest text-bk-ivory rounded-lg font-display font-medium text-sm hover:bg-bk-forest-muted transition-colors"
          >
            Visit NYSC Diary Community
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <form
        onSubmit={handleSubmit}
        noValidate
        className="bg-white border border-bk-khaki/50 rounded-2xl p-6 sm:p-10 space-y-8"
        aria-describedby="bk-form-privacy-note"
      >
        {/* Honeypot anti-spam field — invisible to humans and assistive technology */}
        <div className="sr-only" aria-hidden="true">
          <label htmlFor="bk-website">Website</label>
          <input
            id="bk-website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
          />
        </div>

        {/* 1. Preferred Participation Method */}
        <fieldset className="space-y-3">
          <legend className="text-sm font-display font-semibold text-bk-forest">
            How would you like to participate? <span className="text-bk-terracotta" aria-hidden="true">*</span>
          </legend>
          <div className="space-y-2.5">
            {PARTICIPATION_OPTIONS.map((option) => {
              const checked = values.preferredParticipationType === option.value;
              return (
                <label
                  key={option.value}
                  className={`flex items-start gap-3.5 p-4 rounded-xl border cursor-pointer transition-colors ${
                    checked
                      ? 'border-bk-forest bg-bk-ivory/60'
                      : 'border-gray-200 hover:border-bk-khaki bg-white'
                  }`}
                >
                  <input
                    type="radio"
                    name="preferredParticipationType"
                    value={option.value}
                    checked={checked}
                    onChange={() => updateField('preferredParticipationType', option.value)}
                    className="mt-1 h-4 w-4 text-bk-forest border-gray-300 focus:ring-bk-forest accent-[#182E27]"
                  />
                  <span>
                    <span className="block font-display font-medium text-sm text-bk-forest">
                      {option.label}
                    </span>
                    <span className="block font-body text-xs text-bk-forest/65 mt-0.5 leading-relaxed">
                      {option.description}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
          {fieldErrors.preferredParticipationType && (
            <p className="text-xs text-red-700 font-body" role="alert">
              {fieldErrors.preferredParticipationType}
            </p>
          )}
        </fieldset>

        {/* 2. About You */}
        <div className="space-y-5 pt-2 border-t border-bk-khaki/30">
          <h3 className="text-xs font-display font-semibold uppercase tracking-[0.14em] text-bk-forest/60">
            About you
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="bk-fullName" className="block text-sm font-display font-medium text-bk-forest mb-1.5">
                Full name or preferred name <span className="text-bk-terracotta" aria-hidden="true">*</span>
              </label>
              <input
                ref={firstInputRef}
                id="bk-fullName"
                name="fullName"
                type="text"
                required
                autoComplete="name"
                maxLength={120}
                value={values.fullName}
                onChange={(e) => updateField('fullName', e.target.value)}
                aria-invalid={Boolean(fieldErrors.fullName)}
                aria-describedby={fieldErrors.fullName ? 'bk-fullName-err' : undefined}
                placeholder="e.g. Chidinma Okafor"
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 font-body text-sm text-bk-forest placeholder-gray-400 focus:border-bk-forest focus:ring-2 focus:ring-bk-forest/15 transition-colors"
              />
              {fieldErrors.fullName && (
                <p id="bk-fullName-err" className="text-xs text-red-700 mt-1" role="alert">
                  {fieldErrors.fullName}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="bk-email" className="block text-sm font-display font-medium text-bk-forest mb-1.5">
                Email address <span className="text-bk-terracotta" aria-hidden="true">*</span>
              </label>
              <input
                id="bk-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                spellCheck={false}
                maxLength={254}
                value={values.email}
                onChange={(e) => updateField('email', e.target.value)}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? 'bk-email-err' : undefined}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 font-body text-sm text-bk-forest placeholder-gray-400 focus:border-bk-forest focus:ring-2 focus:ring-bk-forest/15 transition-colors"
              />
              {fieldErrors.email && (
                <p id="bk-email-err" className="text-xs text-red-700 mt-1" role="alert">
                  {fieldErrors.email}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="bk-nyscStatus" className="block text-sm font-display font-medium text-bk-forest mb-1.5">
                Current NYSC status <span className="text-bk-terracotta" aria-hidden="true">*</span>
              </label>
              <select
                id="bk-nyscStatus"
                name="nyscStatus"
                required
                value={values.nyscStatus}
                onChange={(e) => updateField('nyscStatus', e.target.value as NyscStatus | '')}
                aria-invalid={Boolean(fieldErrors.nyscStatus)}
                aria-describedby={fieldErrors.nyscStatus ? 'bk-nyscStatus-err' : undefined}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 bg-white font-body text-sm text-bk-forest focus:border-bk-forest focus:ring-2 focus:ring-bk-forest/15 transition-colors"
              >
                <option value="">Select your status</option>
                {NYSC_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              {fieldErrors.nyscStatus && (
                <p id="bk-nyscStatus-err" className="text-xs text-red-700 mt-1" role="alert">
                  {fieldErrors.nyscStatus}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="bk-whatsapp" className="block text-sm font-display font-medium text-bk-forest mb-1.5">
                WhatsApp number <span className="text-xs font-normal text-bk-forest/50">(optional)</span>
              </label>
              <input
                id="bk-whatsapp"
                name="whatsappNumber"
                type="tel"
                autoComplete="tel"
                maxLength={32}
                value={values.whatsappNumber}
                onChange={(e) => updateField('whatsappNumber', e.target.value)}
                aria-invalid={Boolean(fieldErrors.whatsappNumber)}
                aria-describedby={fieldErrors.whatsappNumber ? 'bk-whatsapp-err' : undefined}
                placeholder="e.g. +234 801 234 5678"
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 font-body text-sm text-bk-forest placeholder-gray-400 focus:border-bk-forest focus:ring-2 focus:ring-bk-forest/15 transition-colors"
              />
              {fieldErrors.whatsappNumber && (
                <p id="bk-whatsapp-err" className="text-xs text-red-700 mt-1" role="alert">
                  {fieldErrors.whatsappNumber}
                </p>
              )}
            </div>
          </div>

          {/* Conditional Service Context: hidden for prospective corps members */}
          {showServiceDetails && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-1">
              <div>
                <label htmlFor="bk-state" className="block text-sm font-display font-medium text-bk-forest mb-1.5">
                  State of service <span className="text-xs font-normal text-bk-forest/50">(optional)</span>
                </label>
                <select
                  id="bk-state"
                  name="stateOfService"
                  value={values.stateOfService}
                  onChange={(e) => updateField('stateOfService', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 bg-white font-body text-sm text-bk-forest focus:border-bk-forest focus:ring-2 focus:ring-bk-forest/15 transition-colors"
                >
                  <option value="">Select state</option>
                  {NIGERIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="bk-serviceYear" className="block text-sm font-display font-medium text-bk-forest mb-1.5">
                  Service year <span className="text-xs font-normal text-bk-forest/50">(optional)</span>
                </label>
                <input
                  id="bk-serviceYear"
                  name="serviceYear"
                  type="text"
                  maxLength={30}
                  value={values.serviceYear}
                  onChange={(e) => updateField('serviceYear', e.target.value)}
                  placeholder="e.g. 2024/2025"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 font-body text-sm text-bk-forest placeholder-gray-400 focus:border-bk-forest focus:ring-2 focus:ring-bk-forest/15 transition-colors"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="bk-social" className="block text-sm font-display font-medium text-bk-forest mb-1.5">
              Social media or LinkedIn profile{' '}
              <span className="text-xs font-normal text-bk-forest/50">(optional)</span>
            </label>
            <input
              id="bk-social"
              name="socialProfileUrl"
              type="url"
              maxLength={300}
              value={values.socialProfileUrl}
              onChange={(e) => updateField('socialProfileUrl', e.target.value)}
              aria-invalid={Boolean(fieldErrors.socialProfileUrl)}
              aria-describedby={fieldErrors.socialProfileUrl ? 'bk-social-err' : undefined}
              placeholder="https://linkedin.com/in/yourname or Instagram / X link"
              className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 font-body text-sm text-bk-forest placeholder-gray-400 focus:border-bk-forest focus:ring-2 focus:ring-bk-forest/15 transition-colors"
            />
            {fieldErrors.socialProfileUrl && (
              <p id="bk-social-err" className="text-xs text-red-700 mt-1" role="alert">
                {fieldErrors.socialProfileUrl}
              </p>
            )}
          </div>
        </div>

        {/* 3. Your Story */}
        <div className="space-y-5 pt-2 border-t border-bk-khaki/30">
          <h3 className="text-xs font-display font-semibold uppercase tracking-[0.14em] text-bk-forest/60">
            Your story
          </h3>

          <div>
            <label htmlFor="bk-category" className="block text-sm font-display font-medium text-bk-forest mb-1.5">
              Story category <span className="text-bk-terracotta" aria-hidden="true">*</span>
            </label>
            <select
              id="bk-category"
              name="storyCategory"
              required
              value={values.storyCategory}
              onChange={(e) => updateField('storyCategory', e.target.value)}
              aria-invalid={Boolean(fieldErrors.storyCategory)}
              aria-describedby={fieldErrors.storyCategory ? 'bk-category-err' : undefined}
              className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 bg-white font-body text-sm text-bk-forest focus:border-bk-forest focus:ring-2 focus:ring-bk-forest/15 transition-colors"
            >
              <option value="">Choose the closest theme</option>
              {STORY_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
            {fieldErrors.storyCategory && (
              <p id="bk-category-err" className="text-xs text-red-700 mt-1" role="alert">
                {fieldErrors.storyCategory}
              </p>
            )}
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-1.5">
              <label htmlFor="bk-summary" className="block text-sm font-display font-medium text-bk-forest">
                Short summary of your experience or proposed topic{' '}
                <span className="text-bk-terracotta" aria-hidden="true">*</span>
              </label>
              <span className="text-xs font-body text-bk-forest/50">
                {values.storySummary.length}/2500
              </span>
            </div>
            <textarea
              id="bk-summary"
              name="storySummary"
              rows={5}
              required
              maxLength={2500}
              value={values.storySummary}
              onChange={(e) => updateField('storySummary', e.target.value)}
              aria-invalid={Boolean(fieldErrors.storySummary)}
              aria-describedby={fieldErrors.storySummary ? 'bk-summary-err' : 'bk-summary-hint'}
              placeholder="What happened, what stood out to you, and what would you want other graduates or corps members to take away from it?"
              className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 font-body text-sm text-bk-forest placeholder-gray-400 focus:border-bk-forest focus:ring-2 focus:ring-bk-forest/15 transition-colors leading-relaxed"
            />
            {fieldErrors.storySummary ? (
              <p id="bk-summary-err" className="text-xs text-red-700 mt-1" role="alert">
                {fieldErrors.storySummary}
              </p>
            ) : (
              <p id="bk-summary-hint" className="text-xs font-body text-bk-forest/55 mt-1">
                A few honest sentences are plenty — polish is not required.
              </p>
            )}
          </div>

          <div>
            <label htmlFor="bk-context" className="block text-sm font-display font-medium text-bk-forest mb-1.5">
              Additional context <span className="text-xs font-normal text-bk-forest/50">(optional)</span>
            </label>
            <textarea
              id="bk-context"
              name="additionalContext"
              rows={3}
              maxLength={2000}
              value={values.additionalContext}
              onChange={(e) => updateField('additionalContext', e.target.value)}
              placeholder="Any background notes, questions you'd love to explore, or links to relevant work."
              className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 font-body text-sm text-bk-forest placeholder-gray-400 focus:border-bk-forest focus:ring-2 focus:ring-bk-forest/15 transition-colors leading-relaxed"
            />
          </div>

          {showGuestAvailability && (
            <div>
              <label htmlFor="bk-availability" className="block text-sm font-display font-medium text-bk-forest mb-1.5">
                Availability for an online Zoom conversation{' '}
                <span className="text-xs font-normal text-bk-forest/50">(optional)</span>
              </label>
              <input
                id="bk-availability"
                name="interviewAvailability"
                type="text"
                maxLength={250}
                value={values.interviewAvailability}
                onChange={(e) => updateField('interviewAvailability', e.target.value)}
                placeholder="e.g. Weekday evenings WAT or Saturday mornings"
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 font-body text-sm text-bk-forest placeholder-gray-400 focus:border-bk-forest focus:ring-2 focus:ring-bk-forest/15 transition-colors"
              />
            </div>
          )}

          {/* Anonymous Storytelling Preference */}
          <div className="pt-1">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                name="preferAnonymous"
                checked={values.preferAnonymous}
                onChange={(e) => updateField('preferAnonymous', e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-gray-300 text-bk-forest focus:ring-bk-forest accent-[#182E27]"
              />
              <span className="text-sm font-body text-bk-forest/85 leading-relaxed">
                <span className="font-medium text-bk-forest">I prefer anonymous storytelling</span>
                <span className="block text-xs text-bk-forest/60 mt-0.5">
                  If your story is selected, your name and identifying details will be withheld in
                  public content. Our editorial team still reviews your submission internally.
                </span>
              </span>
            </label>
          </div>
        </div>

        {/* 4. Privacy Reassurance & Required Consents */}
        <div className="space-y-4 pt-2 border-t border-bk-khaki/30">
          <div
            id="bk-form-privacy-note"
            className="flex items-start gap-2.5 bg-bk-ivory/70 border border-bk-khaki/40 rounded-xl px-4 py-3 text-xs font-body text-bk-forest/75 leading-relaxed"
          >
            <ShieldCheck className="w-4 h-4 text-bk-forest flex-shrink-0 mt-0.5" aria-hidden="true" />
            <p>
              Please do not share NYSC state codes, call-up numbers, identity documents, or home
              addresses. Submissions are reviewed privately and never published without your
              separate informed consent.
            </p>
          </div>

          <div>
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                name="contactConsent"
                required
                checked={values.contactConsent}
                onChange={(e) => updateField('contactConsent', e.target.checked)}
                aria-invalid={Boolean(fieldErrors.contactConsent)}
                className="mt-1 h-4 w-4 rounded border-gray-300 text-bk-forest focus:ring-bk-forest accent-[#182E27]"
              />
              <span className="text-sm font-body text-bk-forest/85 leading-relaxed">
                I consent to the NYSC Diary editorial team contacting me regarding this Beyond Khaki
                submission. I understand that submitting does not guarantee selection and that any
                recording or publication requires separate consent.{' '}
                <span className="text-bk-terracotta" aria-hidden="true">*</span>
              </span>
            </label>
            {fieldErrors.contactConsent && (
              <p className="text-xs text-red-700 mt-1 ml-7" role="alert">
                {fieldErrors.contactConsent}
              </p>
            )}
          </div>

          <div>
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                name="privacyNoticeAccepted"
                required
                checked={values.privacyNoticeAccepted}
                onChange={(e) => updateField('privacyNoticeAccepted', e.target.checked)}
                aria-invalid={Boolean(fieldErrors.privacyNoticeAccepted)}
                className="mt-1 h-4 w-4 rounded border-gray-300 text-bk-forest focus:ring-bk-forest accent-[#182E27]"
              />
              <span className="text-sm font-body text-bk-forest/85 leading-relaxed">
                I confirm that I have read the{' '}
                <button
                  type="button"
                  onClick={() => setIsPrivacyModalOpen(true)}
                  className="underline underline-offset-2 font-medium text-bk-forest hover:text-bk-terracotta"
                >
                  Beyond Khaki privacy notice
                </button>
                . <span className="text-bk-terracotta" aria-hidden="true">*</span>
              </span>
            </label>
            {fieldErrors.privacyNoticeAccepted && (
              <p className="text-xs text-red-700 mt-1 ml-7" role="alert">
                {fieldErrors.privacyNoticeAccepted}
              </p>
            )}
          </div>
        </div>

        {/* Server or Summary Error */}
        {serverError && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50/80 px-4 py-3.5 text-sm font-body text-red-800"
          >
            <AlertCircle className="w-5 h-5 text-red-700 flex-shrink-0 mt-0.5" aria-hidden="true" />
            <p>{serverError}</p>
          </div>
        )}

        {/* Submit Row */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-2">
          <button
            type="submit"
            disabled={status === 'submitting'}
            className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-lg bg-bk-forest text-bk-ivory font-display font-semibold text-sm hover:bg-bk-forest-muted disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
          >
            {status === 'submitting' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                Submitting securely…
              </>
            ) : (
              <>
                Submit application
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </>
            )}
          </button>
          <p className="text-xs font-body text-bk-forest/55">
            Takes about 3–5 minutes · Participation is free
          </p>
        </div>
      </form>

      <PrivacyNoticeModal
        isOpen={isPrivacyModalOpen}
        onClose={() => setIsPrivacyModalOpen(false)}
      />
    </>
  );
}
