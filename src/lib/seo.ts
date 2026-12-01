interface PageSeoConfig {
  title: string;
  description: string;
  ogImage?: string;
  canonicalPath?: string;
}

const SITE_ORIGIN = 'https://nyscdiary.com';

const DEFAULT_SEO: PageSeoConfig = {
  title: 'NYSC Diary — Creating a Community of Opportunities',
  description:
    'Your trusted NYSC companion. Get news, opportunities, stories, and connect with thousands of corps members across Nigeria. Creating a community of opportunities.',
  ogImage: `${SITE_ORIGIN}/nysc-diary-logo.png`,
  canonicalPath: '/',
};

const PAGE_SEO: Record<string, Partial<PageSeoConfig>> = {
  home: DEFAULT_SEO,
  content: {
    title: 'Content Library | NYSC Diary',
  },
  'post-detail': {
    title: 'Article | NYSC Diary',
  },
  'corper-of-the-week': {
    title: 'Corper of the Week | NYSC Diary',
  },
  advertise: {
    title: 'Advertise With Us | NYSC Diary',
  },
  community: {
    title: 'Community Forum | NYSC Diary',
  },
  diarytalks: {
    title: 'DiaryTalks – AI Answers for NYSC Questions | NYSC Diary',
  },
  'admin-diarytalks': {
    title: 'Admin Dashboard | DiaryTalks',
  },
  about: {
    title: 'About Us | NYSC Diary',
  },
  blog: {
    title: 'Blog | NYSC Diary',
  },
  'blog-post': {
    title: 'Article | NYSC Diary Blog',
  },
  'beyond-khaki': {
    title: 'Beyond Khaki Podcast | Share Your NYSC Story | NYSC Diary',
    description:
      'Beyond Khaki is an original podcast by NYSC Diary exploring life before, during and after national service. Share your story or apply to become a podcast guest.',
    ogImage: `${SITE_ORIGIN}/images/beyond-khaki/og-beyond-khaki.jpg`,
    canonicalPath: '/#beyond-khaki',
  },
};

function setMetaTag(selector: string, attribute: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attribute, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonicalLink(href: string) {
  let el = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

/**
 * Updates client-side document title, description, Open Graph, Twitter, and canonical tags.
 *
 * NOTE: Because NYSC Diary currently uses client-side hash routing on static SPA hosting,
 * social media crawlers (WhatsApp, X, Facebook, LinkedIn) and non-JS scrapers read the static
 * index.html metadata rather than hash-updated client tags. True per-route social previews
 * require History API path routing (/beyond-khaki) + Cloudflare Pages edge HTML injection.
 */
export function applyPageSeo(page: string): void {
  if (typeof document === 'undefined') return;

  const override = PAGE_SEO[page] ?? {};
  const title = override.title ?? DEFAULT_SEO.title;
  const description = override.description ?? DEFAULT_SEO.description;
  const ogImage = override.ogImage ?? DEFAULT_SEO.ogImage!;
  const canonicalUrl = `${SITE_ORIGIN}${override.canonicalPath ?? '/'}`;

  document.title = title;

  setMetaTag('meta[name="description"]', 'name', 'description', description);
  setMetaTag('meta[property="og:title"]', 'property', 'og:title', title);
  setMetaTag('meta[property="og:description"]', 'property', 'og:description', description);
  setMetaTag('meta[property="og:image"]', 'property', 'og:image', ogImage);
  setMetaTag('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
  setMetaTag('meta[name="twitter:title"]', 'name', 'twitter:title', title);
  setMetaTag('meta[name="twitter:description"]', 'name', 'twitter:description', description);
  setMetaTag('meta[name="twitter:image"]', 'name', 'twitter:image', ogImage);
  setCanonicalLink(canonicalUrl);
}
