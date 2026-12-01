import { getAnalytics, isSupported, logEvent, type Analytics } from 'firebase/analytics';
import { firebaseApp } from './firebase';

/**
 * Privacy-safe analytics helper for NYSC Diary.
 *
 * STRICT PRIVACY RULE:
 * Never pass names, email addresses, telephone/WhatsApp numbers,
 * social handles, or story text into event parameters.
 */

export type BeyondKhakiEventName =
  | 'beyond_khaki_page_viewed'
  | 'beyond_khaki_become_guest_clicked'
  | 'beyond_khaki_tell_story_clicked'
  | 'beyond_khaki_application_started'
  | 'beyond_khaki_application_submitted'
  | 'beyond_khaki_community_link_clicked';

export interface SafeBeyondKhakiEventParams {
  participation_type?: 'guest' | 'story_only' | 'either';
  nysc_status?: 'prospective' | 'serving' | 'completed' | 'other';
  story_category?: string;
  source?: string;
  cta_location?: string;
}

const ALLOWED_PARAM_KEYS: ReadonlySet<string> = new Set([
  'participation_type',
  'nysc_status',
  'story_category',
  'source',
  'cta_location',
]);

let analyticsPromise: Promise<Analytics | null> | null = null;

function getSafeFirebaseAnalytics(): Promise<Analytics | null> {
  if (analyticsPromise) return analyticsPromise;

  const measurementId = import.meta.env.VITE_FIREBASE_MEASUREMENT_ID as string | undefined;
  if (!firebaseApp || !measurementId || typeof window === 'undefined') {
    analyticsPromise = Promise.resolve(null);
    return analyticsPromise;
  }

  analyticsPromise = isSupported()
    .then((supported) => (supported && firebaseApp ? getAnalytics(firebaseApp) : null))
    .catch(() => null);

  return analyticsPromise;
}

function sanitizeParams(
  params?: SafeBeyondKhakiEventParams
): Record<string, string> | undefined {
  if (!params) return undefined;
  const clean: Record<string, string> = {};
  for (const [key, value] of Object.entries(params)) {
    if (ALLOWED_PARAM_KEYS.has(key) && typeof value === 'string' && value.trim()) {
      clean[key] = value.trim().slice(0, 80);
    }
  }
  return Object.keys(clean).length > 0 ? clean : undefined;
}

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

export function trackBeyondKhakiEvent(
  eventName: BeyondKhakiEventName,
  params?: SafeBeyondKhakiEventParams
): void {
  const safeParams = sanitizeParams(params);

  // 1. Firebase Analytics (reusing existing Firebase project config if Measurement ID is set)
  void getSafeFirebaseAnalytics().then((analytics) => {
    if (analytics) {
      try {
        logEvent(analytics, eventName, safeParams);
      } catch {
        // Ignore analytics runtime failures — never block UX
      }
    }
  });

  // 2. Optional gtag passthrough if Google Analytics snippet is present
  if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
    try {
      window.gtag('event', eventName, safeParams ?? {});
    } catch {
      // Ignore analytics failures
    }
  }
}
