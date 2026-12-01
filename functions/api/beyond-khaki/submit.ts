// POST /api/beyond-khaki/submit
// Secure server-side ingestion endpoint for Beyond Khaki guest applications & story submissions.
//
// SECURITY GUARANTEES:
// 1. Stores private applicant PII in a locked Firebase Firestore collection
//    ("beyond_khaki_submissions") where client-side rules MUST deny all read/write access.
//    NEVER writes personal applicant data to Sanity's publicly readable "production" dataset.
// 2. Authenticates server-side via a Firebase Service Account OAuth2 JWT signed with WebCrypto
//    RS256 — credentials live strictly in Cloudflare Pages environment secrets.
// 3. Performs validation, sanitization, sensitive-ID rejection, rate limiting, duplicate guarding,
//    CORS origin checks, and honeypot/timing spam checks before persistence.
// 4. Never simulates success when backend credentials are unconfigured.

interface Env {
  // Firebase Service Account (server-side Cloudflare Pages secrets ONLY — NEVER VITE_ prefixed)
  FIREBASE_PROJECT_ID?: string;
  FIREBASE_SERVICE_ACCOUNT_EMAIL?: string;
  FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY?: string;
  // Optional overrides
  ALLOWED_ORIGINS?: string;
  // Optional server-side confirmation emails via Resend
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

const FIRESTORE_COLLECTION = 'beyond_khaki_submissions';
const GOOGLE_TOKEN_URI = 'https://oauth2.googleapis.com/token';
const FIRESTORE_SCOPE = 'https://www.googleapis.com/auth/datastore';

// Per-isolate sliding-window rate limiter, duplicate guard, and short-lived OAuth token cache.
// For cross-region rate-limit persistence, pair with a Cloudflare WAF Rate Limiting rule.
const ipRateLimitMap = new Map<string, { count: number; resetAt: number }>();
const recentSubmissionHashes = new Map<string, number>();
let cachedGoogleToken: { token: string; expiresAt: number } | null = null;

const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const DUPLICATE_WINDOW_MS = 30 * 60 * 1000; // 30 minutes
const MIN_HUMAN_FILL_MS = 2000;
const MAX_PAYLOAD_BYTES = 25_000;

function isAllowedOrigin(origin: string | null, env: Env): boolean {
  if (!origin) return true;
  const extra = (env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  const allowed = new Set([...DEFAULT_ALLOWED_ORIGINS, ...extra]);
  if (allowed.has(origin)) return true;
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

// ─── WebCrypto Google OAuth2 Service Account JWT for Firestore REST API ─────

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const normalized = pem
    .replace(/\\n/g, '\n')
    .replace(/-----BEGIN PRIVATE KEY-----/g, '')
    .replace(/-----END PRIVATE KEY-----/g, '')
    .replace(/\s+/g, '');
  const binary = atob(normalized);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

async function getGoogleAccessToken(
  clientEmail: string,
  privateKeyPem: string
): Promise<string> {
  if (cachedGoogleToken && Date.now() < cachedGoogleToken.expiresAt - 60_000) {
    return cachedGoogleToken.token;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(
    new TextEncoder().encode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  );
  const claimSet = base64UrlEncode(
    new TextEncoder().encode(
      JSON.stringify({
        iss: clientEmail,
        scope: FIRESTORE_SCOPE,
        aud: GOOGLE_TOKEN_URI,
        iat: nowSec,
        exp: nowSec + 3600,
      })
    )
  );

  const signingInput = `${header}.${claimSet}`;
  const key = await crypto.subtle.importKey(
    'pkcs8',
    pemToArrayBuffer(privateKeyPem),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    key,
    new TextEncoder().encode(signingInput)
  );
  const jwt = `${signingInput}.${base64UrlEncode(new Uint8Array(signature))}`;

  const tokenRes = await fetch(GOOGLE_TOKEN_URI, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt,
    }),
  });

  if (!tokenRes.ok) {
    const errText = await tokenRes.text().catch(() => '');
    throw new Error(`Google OAuth token exchange failed (${tokenRes.status}): ${errText}`);
  }

  const tokenData = (await tokenRes.json()) as {
    access_token?: string;
    expires_in?: number;
  };

  if (!tokenData.access_token) {
    throw new Error('Google OAuth response did not include an access_token');
  }

  cachedGoogleToken = {
    token: tokenData.access_token,
    expiresAt: Date.now() + (tokenData.expires_in ?? 3600) * 1000,
  };
  return tokenData.access_token;
}

type FirestoreValue =
  | { stringValue: string }
  | { booleanValue: boolean }
  | { timestampValue: string }
  | { nullValue: null }
  | { mapValue: { fields: Record<string, FirestoreValue> } };

function strVal(v: string): FirestoreValue {
  return { stringValue: v };
}
function boolVal(v: boolean): FirestoreValue {
  return { booleanValue: v };
}
function tsVal(iso: string): FirestoreValue {
  return { timestampValue: iso };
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

  // Verify private Firestore Service Account credentials BEFORE claiming any success
  const firebaseProjectId = (env.FIREBASE_PROJECT_ID || '').trim();
  const serviceAccountEmail = (env.FIREBASE_SERVICE_ACCOUNT_EMAIL || '').trim();
  const serviceAccountKey = (env.FIREBASE_SERVICE_ACCOUNT_PRIVATE_KEY || '').trim();

  if (!firebaseProjectId || !serviceAccountEmail || !serviceAccountKey) {
    console.error('[Beyond Khaki] Firebase Service Account secrets are not configured.');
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
  const isProspective = nyscStatus === 'prospective';

  const fields: Record<string, FirestoreValue> = {
    submissionId: strVal(submissionId),
    fullName: strVal(fullName),
    email: strVal(email),
    nyscStatus: strVal(nyscStatus),
    storyCategory: strVal(storyCategory),
    storySummary: strVal(storySummary),
    preferredParticipationType: strVal(preferredParticipationType),
    preferAnonymous: boolVal(preferAnonymous),
    contactConsent: boolVal(true),
    privacyNoticeAccepted: boolVal(true),
    privacyNoticeVersion: strVal(privacyNoticeVersion),
    consentTimestamp: tsVal(timestamp),
    submittedAt: tsVal(timestamp),
    // Editorial review workflow fields
    editorialStatus: strVal('new'),
    internalEditorialNotes: strVal(''),
    assignedReviewer: strVal(''),
    interviewScheduling: {
      mapValue: {
        fields: {
          scheduledAt: { nullValue: null },
          zoomReference: strVal(''),
          recordingConsentObtained: boolVal(false),
          publicationConsentObtained: boolVal(false),
          releaseConsentTimestamp: { nullValue: null },
        },
      },
    },
  };

  if (normalizedPhone) fields.whatsappNumber = strVal(normalizedPhone);
  if (!isProspective && stateOfService) fields.stateOfService = strVal(stateOfService);
  if (!isProspective && serviceYear) fields.serviceYear = strVal(serviceYear);
  if (additionalContext) fields.additionalContext = strVal(additionalContext);
  if (normalizedSocialUrl) fields.socialProfileUrl = strVal(normalizedSocialUrl);
  if (preferredParticipationType !== 'story_only' && interviewAvailability) {
    fields.interviewAvailability = strVal(interviewAvailability);
  }

  try {
    const accessToken = await getGoogleAccessToken(serviceAccountEmail, serviceAccountKey);
    const firestoreUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(firebaseProjectId)}/databases/(default)/documents/${FIRESTORE_COLLECTION}?documentId=${encodeURIComponent(submissionId)}`;

    const firestoreResponse = await fetch(firestoreUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ fields }),
    });

    if (!firestoreResponse.ok) {
      const errorText = await firestoreResponse.text().catch(() => '');
      console.error('[Beyond Khaki] Firestore write failed:', firestoreResponse.status, errorText);
      return new Response(
        JSON.stringify({
          success: false,
          code: 'SERVER_ERROR',
          error: 'We could not save your submission right now. Please try again in a moment.',
        }),
        { status: 502, headers }
      );
    }

    // Record dedupe hash only after confirmed server-side persistence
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
