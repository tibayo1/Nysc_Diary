import { createClient } from '@sanity/client';
import imageUrlBuilder from '@sanity/image-url';
import type { SanityImageSource } from '@sanity/image-url/lib/types/types';
import type { BlogPost } from '../types/blog';
import type { PodcastEpisode } from '../types/beyondKhaki';

export const sanityClient = createClient({
  projectId: '8uobuwdy',
  dataset: 'production',
  apiVersion: '2024-01-01',
  useCdn: false, // always fetch fresh — CDN can lag on newly published posts
});

const builder = imageUrlBuilder(sanityClient);

export function urlFor(source: SanityImageSource) {
  return builder.image(source);
}

// ─── GROQ Queries ────────────────────────────────────────────────────────────

const POST_FIELDS = `
  _id,
  title,
  slug,
  category,
  tags,
  coverImage { asset, alt, hotspot, crop },
  author-> { _id, name, role, avatar { asset, alt, hotspot, crop } },
  publishedAt,
  excerpt,
  featured,
  state
`;

export async function getAllPosts(): Promise<BlogPost[]> {
  return sanityClient.fetch(
    // Show all published Sanity posts (drafts are excluded by the CDN automatically).
    // No date filter — publishedAt is used only for ordering, not gating visibility.
    `*[_type == "post"]
     | order(featured desc, publishedAt desc, _createdAt desc) {
       ${POST_FIELDS}
     }`
  );
}

// Strictly newest-first (ignores `featured`) — used by the home page "Latest Posts" section.
export async function getLatestPosts(limit = 3): Promise<BlogPost[]> {
  return sanityClient.fetch(
    `*[_type == "post"]
     | order(coalesce(publishedAt, _createdAt) desc)[0...$limit] {
       ${POST_FIELDS}
     }`,
    { limit }
  );
}

export async function getPostBySlug(slug: string): Promise<BlogPost | null> {
  return sanityClient.fetch(
    `*[_type == "post" && slug.current == $slug][0] {
       ${POST_FIELDS},
       body
     }`,
    { slug }
  );
}

export async function getRelatedPosts(
  category: string,
  excludeSlug: string
): Promise<BlogPost[]> {
  return sanityClient.fetch(
    `*[_type == "post" && category == $category && slug.current != $excludeSlug]
     | order(publishedAt desc, _createdAt desc)[0...3] {
       ${POST_FIELDS}
     }`,
    { category, excludeSlug }
  );
}

// ─── Beyond Khaki Podcast Episodes (Public, Published Only) ─────────────────
// Note: Private guest/story submissions are NEVER stored in or queried from the
// public Sanity "production" dataset. They are written server-side to locked Firebase Firestore.

const PODCAST_EPISODE_FIELDS = `
  _id,
  title,
  slug,
  seasonNumber,
  episodeNumber,
  coverArtwork { asset, alt, hotspot, crop },
  description,
  guestProfiles[] {
    name,
    role,
    bio,
    photo { asset, alt, hotspot, crop },
    socialUrl
  },
  youtubeUrl,
  audioUrl,
  keyDiscussionPoints,
  relatedArticles[]-> { _id, title, slug, category },
  publishedAt,
  seo,
  status
`;

/**
 * Fetches ONLY approved & published Beyond Khaki episodes.
 * Pre-launch, returns an empty array so episode UI stays hidden.
 */
export async function getPublishedPodcastEpisodes(): Promise<PodcastEpisode[]> {
  return sanityClient.fetch(
    `*[_type == "podcastEpisode" && status == "published"]
     | order(seasonNumber desc, episodeNumber desc, publishedAt desc) {
       ${PODCAST_EPISODE_FIELDS}
     }`
  );
}

export async function getPublishedPodcastEpisodeBySlug(
  slug: string
): Promise<PodcastEpisode | null> {
  return sanityClient.fetch(
    `*[_type == "podcastEpisode" && status == "published" && slug.current == $slug][0] {
       ${PODCAST_EPISODE_FIELDS},
       transcript
     }`,
    { slug }
  );
}
