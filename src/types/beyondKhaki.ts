export type ParticipationType = 'guest' | 'story_only' | 'either';

export type NyscStatus = 'prospective' | 'serving' | 'completed' | 'other';

export type EditorialStatus =
  | 'new'
  | 'under_review'
  | 'shortlisted'
  | 'contacted'
  | 'interview_scheduled'
  | 'recorded'
  | 'approved_for_publication'
  | 'published'
  | 'declined'
  | 'archived';

export const BEYOND_KHAKI_PRIVACY_NOTICE_VERSION = '2026-12-v1';

export const PARTICIPATION_OPTIONS: Array<{
  value: ParticipationType;
  label: string;
  description: string;
}> = [
  {
    value: 'guest',
    label: 'I want to become a podcast guest.',
    description: 'Join a prerecorded online Zoom conversation with the Beyond Khaki host.',
  },
  {
    value: 'story_only',
    label: 'I want to share my story without appearing on the podcast.',
    description: 'Contribute a written experience our editorial team may feature or draw from (with your permission).',
  },
  {
    value: 'either',
    label: 'I am open to either option.',
    description: 'Happy to discuss appearing as a guest or sharing in writing.',
  },
];

export const NYSC_STATUS_OPTIONS: Array<{
  value: NyscStatus;
  label: string;
}> = [
  { value: 'prospective', label: 'Prospective corps member' },
  { value: 'serving', label: 'Currently serving' },
  { value: 'completed', label: 'Completed service (Ex-corps member)' },
  { value: 'other', label: 'Other' },
];

export const STORY_CATEGORIES = [
  'Before service & mobilization',
  'Orientation camp',
  'PPA & workplace experience',
  'Relationships, friendships & community',
  'Money, allawee & side hustles',
  'Life after POP, careers & entrepreneurship',
  'Personal growth, identity & unexpected turns',
  'Other',
] as const;

export type StoryCategory = (typeof STORY_CATEGORIES)[number];

export const NIGERIAN_STATES = [
  'Abia',
  'Adamawa',
  'Akwa Ibom',
  'Anambra',
  'Bauchi',
  'Bayelsa',
  'Benue',
  'Borno',
  'Cross River',
  'Delta',
  'Ebonyi',
  'Edo',
  'Ekiti',
  'Enugu',
  'FCT (Abuja)',
  'Gombe',
  'Imo',
  'Jigawa',
  'Kaduna',
  'Kano',
  'Katsina',
  'Kebbi',
  'Kogi',
  'Kwara',
  'Lagos',
  'Nasarawa',
  'Niger',
  'Ogun',
  'Ondo',
  'Osun',
  'Oyo',
  'Plateau',
  'Rivers',
  'Sokoto',
  'Taraba',
  'Yobe',
  'Zamfara',
] as const;

export interface BeyondKhakiFormValues {
  fullName: string;
  email: string;
  whatsappNumber: string;
  nyscStatus: NyscStatus | '';
  stateOfService: string;
  serviceYear: string;
  storyCategory: string;
  storySummary: string;
  additionalContext: string;
  preferredParticipationType: ParticipationType;
  preferAnonymous: boolean;
  socialProfileUrl: string;
  interviewAvailability: string;
  contactConsent: boolean;
  privacyNoticeAccepted: boolean;
}

export interface BeyondKhakiSubmitRequest extends BeyondKhakiFormValues {
  privacyNoticeVersion: string;
  /** Honeypot anti-spam field — must remain empty for genuine submissions */
  website?: string;
  /** Elapsed milliseconds since form became interactive (anti-bot signal) */
  submittedAfterMs?: number;
}

export interface BeyondKhakiSubmitResponse {
  success: boolean;
  submissionId?: string;
  emailConfirmationSent?: boolean;
  error?: string;
  code?:
    | 'VALIDATION_ERROR'
    | 'RATE_LIMITED'
    | 'DUPLICATE_SUBMISSION'
    | 'SENSITIVE_INFO_DETECTED'
    | 'SUBMISSIONS_NOT_CONFIGURED'
    | 'SERVER_ERROR';
  fieldErrors?: Partial<Record<keyof BeyondKhakiFormValues, string>>;
}

// ─── Future Podcast Episode Model (Section 10) ──────────────────────────────

export interface PodcastGuestProfile {
  name: string;
  role?: string;
  bio?: string;
  photo?: {
    asset: { _ref: string; _type: 'reference' };
    alt?: string;
  };
  socialUrl?: string;
}

export interface PodcastEpisode {
  _id: string;
  title: string;
  slug: { current: string };
  seasonNumber: number;
  episodeNumber: number;
  coverArtwork?: {
    asset: { _ref: string; _type: 'reference' };
    alt?: string;
  };
  description: string;
  guestProfiles?: PodcastGuestProfile[];
  youtubeUrl?: string;
  audioUrl?: string;
  transcript?: unknown[];
  keyDiscussionPoints?: string[];
  relatedArticles?: Array<{
    _id: string;
    title: string;
    slug: { current: string };
    category?: string;
  }>;
  publishedAt?: string;
  seo?: {
    metaTitle?: string;
    metaDescription?: string;
  };
  status: 'draft' | 'approved' | 'published' | 'archived';
}
