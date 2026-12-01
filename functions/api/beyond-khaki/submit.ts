// POST /api/beyond-khaki/submit
// Secure server-side ingestion endpoint for Beyond Khaki guest applications & story submissions.
//
// SECURITY GUARANTEES:
// 1. Writes ONLY to a private Sanity dataset (explicitly rejects the public "production" dataset).
// 2. Keeps SANITY_PRIVATE_WRITE_TOKEN strictly server-side — never exposed to frontend bundles.
// 3. Performs validation, sanitization, sensitive-ID rejection, rate limiting, duplicate guarding,
//    and honeypot / timing spam checks before persistence.
// 4. Never simulates success when backend credentials are unconfigured.

interface Env {
  SANITY_PROJECT_ID?: string;
  SANITY_PRIVATE_DATASET?: string;
  SANITY_PRIVATE_WRITE_TOKEN?: string;
  ALLOWED_ORIGINS?: string;
  // Optional server-side transactional email confirmation (e.g. Resend)
  RESEND_API_KEY?: string;
  BEYOND_KHAKI_FROM_EMAIL?: string;
  BEYOND_KHAKI_EDITORIAL_EMAIL?: string;
}

type ParticipationType = 'guest' | 'story_only' | 'either';
type NyscStatus = 'prospective' | 'serving' | 'completed' | 'other';

interface IncomingSubmission {
  fullName?: unknown;
  email?: unknown;
  whatsappNumber?: unknown;
  nyscStatus?: unknown;
  stateOfService?: unknown;
  serviceYear?: unknown;
  storyCategory?: unknown;
  storySummary?: unknown;
  additionalContext?: unknown;
  preferredParticipationType?: unknown;
  preferAnonymous?: unknown;
  socialProfileUrl?: unknown;
  interviewAvailability?: unknown;
  contactConsent?: unknown;
  privacyNoticeAccepted?: unknown;
  privacyNoticeVersion?: unknown;
  website?: unknown; // Honeypot
  submittedAfterMs?: unknown; // Human interaction timing check
}

const VALID_PARTICIPATION_TYPES: ReadonlySet<string> = new Set<ParticipationType>([
  'guest',
  'story_only',
  'either',
]);

const VALID_NYSC_STATUSES: ReadonlySet<string> = new Set<NyscStatus>([
  'prospective',
  'serving',
  'completed',
  'other',
]);

const VALID_STORY_CATEGORIES: ReadonlySet<string> = new Set([
  'Before service & mobilization',
  'Orientation camp',
  'PPA & workplace experience',
  'Relationships, friendships & community',
  'Money, allawee & side hustles',
  'Life after POP, careers & entrepreneurship',
  'Personal growth, identity & unexpected turns',
  'Other',
]);

const DEFAULT_ALLOWED_ORIGINS = [
  'https://nyscdiary.com',
  'https://www.nyscdiary.com',
  'http://localhost:5173',
  'http://localhost:4173',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:4173',
];

// Per-isolate sliding-window rate limiter & duplicate submission guard.
// For multi-region persistence across cold starts, pair with Cloudflare WAF Rate Limiting Rules
// or Cloudflare KV (documented in deployment steps).
const ipRateLimitMap = new Map<string, { count: number; resetAt: number }>();
const recentSubmissionHashes = new Map<string, number>();

const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const DUPLICATE_WINDOW_MS = 30 * 60 * 1000; // 30 minutes
const MIN_HUMAN_FILL_MS = 2000;
const MAX_PAYLOAD_BYTES = 25_000;

function isAllowedOrigin(origin: string | null, env: Env): boolean {
  if (!origin) return true; // Same-origin or direct curl check
  const extra = (env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  const allowed = new Set([...DEFAULT_ALLOWED_ORIGINS, ...extra]);
  if (allowed.has(origin)) return true;
  // Allow Cloudflare Pages preview deployments for this repo
  if (/^https:\/\/[a-z0-9-]+\.nysc-diary\.pages\.dev$/i.test(origin)) return true;
  return false;
}

function buildHeaders(origin: string | null, env: Env): Record<string, string> {
  const allowOrigin =
    origin && isAllowedOrigin(origin, env) ? origin : 'https://nyscdiary.com';
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin',
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  };
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = ipRateLimitMap.get(ip);
  if (!entry || now > entry.resetAt) {
    ipRateLimitMap.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_LIMIT_MAX;
}

function stripControlChars(input: string): string {
  let out = '';
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    // Keep printable characters, tabs (9), newlines (10), and carriage returns (13)
    if (code >= 32 && code !== 127) {
      out += input[i];
    } else if (code === 9 || code === 10 || code === 13) {
      out += input[i];
    }
  }
  return out;
}

function cleanText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return stripControlChars(value)
    .replace(/\r\n?/g, '\n')
    .trim()
    .slice(0, maxLength);
}

function cleanSingleLine(value: unknown, maxLength: number): string {
  return cleanText(value, maxLength).replace(/\s+/g, ' ');
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 254;
}

function normalizeOptionalUrl(raw: string): string | null {
  if (!raw) return '';
  const candidate = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    if (!parsed.hostname.includes('.')) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function normalizeOptionalPhone(raw: string): string | null {
  if (!raw) return '';
  const cleaned = raw.replace(/[^\d+\s()-]/g, '').trim();
  const digits = cleaned.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) return null;
  return cleaned;
}

// Guard against applicants accidentally sharing restricted identity numbers
const SENSITIVE_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: 'NYSC call-up number', regex: /\bNY\/\d{4}\/[A-Z0-9]{1,4}\/\d{4,7}\b/i },
  { label: 'NYSC state code', regex: /\b[A-Z]{2}\/\d{2}[A-C]\/\d{4}\b/ },
  { label: 'BVN or NIN', regex: /\b(?:BVN|NIN)\b\s*(?:is|:|=|#|-)?\s*\d{11}\b/i },
];

function detectSensitiveIdentifiers(text: string): string | null {
  for (const rule of SENSITIVE_PATTERNS) {
    if (rule.regex.test(text)) {
      return rule.label;
    }
  }
  return null;
}

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateSubmissionId(now: Date): string {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  const suffix = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
  return `BK-${y}${m}${d}-${suffix}`;
}

async function sendConfirmationEmailIfConfigured(
  env: Env,
  params: {
    to: string;
    fullName: string;
    submissionId: string;
    participationType: ParticipationType;
  }
): Promise<boolean> {
  if (!env.RESEND_API_KEY) return false;
  const from = env.BEYOND_KHAKI_FROM_EMAIL || 'Beyond Khaki <help@nyscdiary.com>';

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        reply_to: env.BEYOND_KHAKI_EDITORIAL_EMAIL || 'help@nyscdiary.com',
        subject: 'We received your Beyond Khaki submission',
        text: [
          `Hi ${params.fullName},`,
          '',
          'Thank you for sharing your story with Beyond Khaki by NYSC Diary.',
          `Reference ID: ${params.submissionId}`,
          '',
          'Our editorial team will review your submission carefully. If your story is selected, we will contact you using the details you provided.',
          '',
          'Please note that submitting an application does not guarantee selection, and any recording or publication will require your separate informed consent.',
          '',
          'In the meantime, stay connected with the NYSC Diary community at https://nyscdiary.com/#community',
          '',
          'Warm regards,',
          'The Beyond Khaki Editorial Team — NYSC Diary',
        ].join('\n'),
      }),
    });
    return res.ok;
  } catch (err) {
    console.error('Beyond Khaki confirmation email error:', err);
    return false;
  }
}

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { request, env } = context;
  const origin = request.headers.get('Origin');
  const headers = buildHeaders(origin, env);

  if (origin && !isAllowedOrigin(origin, env)) {
    return new Response(
      JSON.stringify({ success: false, error: 'Request origin is not permitted.' }),
      { status: 403, headers }
    );
  }

  const contentType = request.headers.get('Content-Type') || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return new Response(
      JSON.stringify({ success: false, error: 'Content-Type must be application/json.' }),
      { status: 415, headers }
    );
  }

  const clientIp =
    request.headers.get('CF-Connecting-IP') ||
    request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ||
    'unknown';

  if (isRateLimited(clientIp)) {
    return new Response(
      JSON.stringify({
        success: false,
        code: 'RATE_LIMITED',
        error: 'You have sent too many submissions recently. Please wait a few minutes and try again.',
      }),
      { status: 429, headers }
    );
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return new Response(
      JSON.stringify({ success: false, error: 'Unable to read request body.' }),
      { status: 400, headers }
    );
  }

  if (rawBody.length > MAX_PAYLOAD_BYTES) {
    return new Response(
      JSON.stringify({ success: false, error: 'Submission payload is too large.' }),
      { status: 413, headers }
    );
  }

  let body: IncomingSubmission;
  try {
    body = JSON.parse(rawBody) as IncomingSubmission;
  } catch {
    return new Response(
      JSON.stringify({ success: false, error: 'Invalid JSON payload.' }),
      { status: 400, headers }
    );
  }

  // Spam protection: honeypot field must be empty
  if (typeof body.website === 'string' && body.website.trim().length > 0) {
    return new Response(
      JSON.stringify({ success: false, code: 'VALIDATION_ERROR', error: 'Submission could not be processed.' }),
      { status: 400, headers }
    );
  }

  // Spam protection: reject impossibly fast automated submissions
  if (typeof body.submittedAfterMs === 'number' && body.submittedAfterMs < MIN_HUMAN_FILL_MS) {
    return new Response(
      JSON.stringify({
        success: false,
        code: 'VALIDATION_ERROR',
        error: 'Please take a moment to review your details before submitting.',
      }),
      { status: 400, headers }
    );
  }

  // Extract & sanitize fields
  const fullName = cleanSingleLine(body.fullName, 120);
  const email = cleanSingleLine(body.email, 254).toLowerCase();
  const whatsappRaw = cleanSingleLine(body.whatsappNumber, 32);
  const nyscStatus = cleanSingleLine(body.nyscStatus, 32);
  const stateOfService = cleanSingleLine(body.stateOfService, 60);
  const serviceYear = cleanSingleLine(body.serviceYear, 30);
  const storyCategory = cleanSingleLine(body.storyCategory, 100);
  const storySummary = cleanText(body.storySummary, 2500);
  const additionalContext = cleanText(body.additionalContext, 2000);
  const preferredParticipationType = cleanSingleLine(body.preferredParticipationType, 32);
  const preferAnonymous = Boolean(body.preferAnonymous);
  const socialProfileRaw = cleanSingleLine(body.socialProfileUrl, 300);
  const interviewAvailability = cleanSingleLine(body.interviewAvailability, 250);
  const contactConsent = body.contactConsent === true;
  const privacyNoticeAccepted = body.privacyNoticeAccepted === true;
  const privacyNoticeVersion = cleanSingleLine(body.privacyNoticeVersion, 40) || '2026-12-v1';

  const fieldErrors: Record<string, string> = {};

  if (fullName.length < 2) {
    fieldErrors.fullName = 'Please enter your full or preferred name.';
  }
  if (!isValidEmail(email)) {
    fieldErrors.email = 'Please provide a valid email address.';
  }
  if (!VALID_NYSC_STATUSES.has(nyscStatus)) {
    fieldErrors.nyscStatus = 'Please select your current NYSC status.';
  }
  if (!VALID_STORY_CATEGORIES.has(storyCategory)) {
    fieldErrors.storyCategory = 'Please choose a story category.';
  }
  if (storySummary.length < 30) {
    fieldErrors.storySummary = 'Please share a bit more detail (at least 30 characters).';
  }
  if (!VALID_PARTICIPATION_TYPES.has(preferredParticipationType)) {
    fieldErrors.preferredParticipationType = 'Please choose how you would like to participate.';
  }
  if (!contactConsent) {
    fieldErrors.contactConsent = 'Consent to be contacted is required to review your submission.';
  }
  if (!privacyNoticeAccepted) {
    fieldErrors.privacyNoticeAccepted = 'Please confirm that you have read the privacy notice.';
  }

  const normalizedPhone = normalizeOptionalPhone(whatsappRaw);
  if (whatsappRaw && normalizedPhone === null) {
    fieldErrors.whatsappNumber = 'Please enter a valid WhatsApp or phone number.';
  }

  const normalizedSocialUrl = normalizeOptionalUrl(socialProfileRaw);
  if (socialProfileRaw && normalizedSocialUrl === null) {
    fieldErrors.socialProfileUrl = 'Please enter a valid profile URL (e.g. https://linkedin.com/in/yourname).';
  }

  if (Object.keys(fieldErrors).length > 0) {
    return new Response(
      JSON.stringify({
        success: false,
        code: 'VALIDATION_ERROR',
        error: 'Please check the highlighted fields and try again.',
        fieldErrors,
      }),
      { status: 400, headers }
    );
  }

  // Check for accidentally included sensitive IDs
  const sensitiveFound = detectSensitiveIdentifiers(
    `${storySummary}\n${additionalContext}\n${interviewAvailability}`
  );
  if (sensitiveFound) {
    return new Response(
      JSON.stringify({
        success: false,
        code: 'SENSITIVE_INFO_DETECTED',
        error: `For your privacy, please remove any ${sensitiveFound} before submitting. We never ask for state codes, call-up numbers, BVN, or NIN.`,
        fieldErrors: {
          storySummary: `Please remove any ${sensitiveFound} from your submission.`,
        },
      }),
      { status: 400, headers }
    );
  }

  // Verify private Sanity backend configuration BEFORE claiming any success
  const sanityProjectId = (env.SANITY_PROJECT_ID || '8uobuwdy').trim();
  const sanityPrivateDataset = (env.SANITY_PRIVATE_DATASET || '').trim();
  const sanityWriteToken = (env.SANITY_PRIVATE_WRITE_TOKEN || '').trim();

  if (
    !sanityPrivateDataset ||
    sanityPrivateDataset.toLowerCase() === 'production' ||
    !sanityWriteToken
  ) {
    console.error(
      '[Beyond Khaki] Private submission storage is not configured or points to public dataset.'
    );
    return new Response(
      JSON.stringify({
        success: false,
        code: 'SUBMISSIONS_NOT_CONFIGURED',
        error:
          'Submissions are temporarily unavailable while our private editorial inbox finishes configuration. Your details have not been lost — please try again shortly or reach out via help@nyscdiary.com.',
      }),
      { status: 503, headers }
    );
  }

  // Duplicate submission guard
  const now = new Date();
  const dedupeKey = await sha256Hex(`${email}::${storySummary.toLowerCase()}`);
  const existingExpiry = recentSubmissionHashes.get(dedupeKey);
  if (existingExpiry && Date.now() < existingExpiry) {
    return new Response(
      JSON.stringify({
        success: false,
        code: 'DUPLICATE_SUBMISSION',
        error: 'It looks like you already submitted this story recently. Our editorial team has it on file.',
      }),
      { status: 409, headers }
    );
  }

  const submissionId = generateSubmissionId(now);
  const timestamp = now.toISOString();

  // Omit state/service year if applicant is prospective and left them blank
  const isProspective = nyscStatus === 'prospective';

  const sanityDocument = {
    _type: 'beyondKhakiSubmission',
    submissionId,
    fullName,
    email,
    ...(normalizedPhone ? { whatsappNumber: normalizedPhone } : {}),
    nyscStatus,
    ...(!isProspective && stateOfService ? { stateOfService } : {}),
    ...(!isProspective && serviceYear ? { serviceYear } : {}),
    storyCategory,
    storySummary,
    ...(additionalContext ? { additionalContext } : {}),
    preferredParticipationType,
    preferAnonymous,
    ...(normalizedSocialUrl ? { socialProfileUrl: normalizedSocialUrl } : {}),
    ...(preferredParticipationType !== 'story_only' && interviewAvailability
      ? { interviewAvailability }
      : {}),
    contactConsent: true,
    privacyNoticeAccepted: true,
    privacyNoticeVersion,
    consentTimestamp: timestamp,
    submittedAt: timestamp,
    editorialStatus: 'new',
    interviewScheduling: {
      recordingConsentObtained: false,
      publicationConsentObtained: false,
    },
  };

  try {
    const mutateUrl = `https://${encodeURIComponent(sanityProjectId)}.api.sanity.io/v2024-01-01/data/mutate/${encodeURIComponent(sanityPrivateDataset)}`;

    const sanityResponse = await fetch(mutateUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${sanityWriteToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        mutations: [{ create: sanityDocument }],
      }),
    });

    if (!sanityResponse.ok) {
      const errorText = await sanityResponse.text().catch(() => '');
      console.error('[Beyond Khaki] Sanity mutation failed:', sanityResponse.status, errorText);
      return new Response(
        JSON.stringify({
          success: false,
          code: 'SERVER_ERROR',
          error: 'We could not save your submission right now. Please try again in a moment.',
        }),
        { status: 502, headers }
      );
    }

    // Record dedupe hash only after confirmed persistence
    recentSubmissionHashes.set(dedupeKey, Date.now() + DUPLICATE_WINDOW_MS);

    const emailConfirmationSent = await sendConfirmationEmailIfConfigured(env, {
      to: email,
      fullName,
      submissionId,
      participationType: preferredParticipationType as ParticipationType,
    });

    return new Response(
      JSON.stringify({
        success: true,
        submissionId,
        emailConfirmationSent,
      }),
      { status: 201, headers }
    );
  } catch (err) {
    console.error('[Beyond Khaki] Unexpected submission error:', err);
    return new Response(
      JSON.stringify({
        success: false,
        code: 'SERVER_ERROR',
        error: 'A network error interrupted your submission. Your entries are still here — please try again.',
      }),
      { status: 500, headers }
    );
  }
};

export const onRequestOptions: PagesFunction<Env> = async (context) => {
  const origin = context.request.headers.get('Origin');
  return new Response(null, {
    status: 204,
    headers: buildHeaders(origin, context.env),
  });
};
