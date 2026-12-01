import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ExternalLink, Headphones } from 'lucide-react';
import SubmissionForm from '../components/beyond-khaki/SubmissionForm';
import { getPublishedPodcastEpisodes, urlFor } from '../lib/sanity';
import { trackBeyondKhakiEvent } from '../lib/analytics';
import type { ParticipationType, PodcastEpisode } from '../types/beyondKhaki';

interface BeyondKhakiProps {
  onNavigate: (page: string, idOrSlug?: string) => void;
  initialSubRoute?: string | null;
}

const EDITORIAL_THEMES = [
  {
    number: '01',
    title: 'Before service',
    description: 'Expectations, mobilization and the journey into NYSC.',
    image: '/images/beyond-khaki/theme-before.jpg',
    alt: 'Editorial illustration of a Nigerian graduate standing beside a packed travel bag looking down a sunlit open road toward the horizon',
  },
  {
    number: '02',
    title: 'During service',
    description: 'Camp, PPA, relationships, friendships, money and personal experiences.',
    image: '/images/beyond-khaki/theme-during.jpg',
    alt: 'Editorial illustration of two Nigerian corps members in khaki overshirts talking warmly across a wooden table with notebooks and cups',
  },
  {
    number: '03',
    title: 'After service',
    description: 'Careers, entrepreneurship, identity, opportunities and life after POP.',
    image: '/images/beyond-khaki/theme-after.jpg',
    alt: 'Editorial illustration of a confident Nigerian graduate walking forward in smart-casual attire against a bright modern city skyline',
  },
] as const;

const PARTICIPATION_STEPS = [
  {
    step: '01',
    text: 'Submit your story or apply to become a guest.',
  },
  {
    step: '02',
    text: 'The NYSC Diary editorial team reviews your submission and contacts selected applicants.',
  },
  {
    step: '03',
    text: 'Selected guests join a prerecorded online conversation via Zoom.',
  },
] as const;

const REASSURING_NOTES = [
  'No physical studio attendance is required.',
  'Participation is free.',
  'Prior podcast experience is not required.',
  'Submitting an application does not guarantee selection.',
  'Recording and publication require separate informed consent.',
] as const;

export default function BeyondKhaki({ onNavigate, initialSubRoute }: BeyondKhakiProps) {
  const [selectedParticipation, setSelectedParticipation] = useState<ParticipationType>('guest');
  const [focusTrigger, setFocusTrigger] = useState(0);
  const [publishedEpisodes, setPublishedEpisodes] = useState<PodcastEpisode[]>([]);

  const formSectionRef = useRef<HTMLElement>(null);

  // Track page view once on mount
  useEffect(() => {
    trackBeyondKhakiEvent('beyond_khaki_page_viewed');
  }, []);

  // Load ONLY published episodes from Sanity (remains hidden while 0 episodes exist)
  useEffect(() => {
    let active = true;
    getPublishedPodcastEpisodes()
      .then((episodes) => {
        if (active && Array.isArray(episodes)) {
          setPublishedEpisodes(episodes);
        }
      })
      .catch(() => {
        // Silently keep pre-launch state if Sanity query has no episodes or is offline
      });
    return () => {
      active = false;
    };
  }, []);

  // Support direct link to #beyond-khaki/apply
  useEffect(() => {
    if (initialSubRoute === 'apply' && formSectionRef.current) {
      const timer = window.setTimeout(() => {
        formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 150);
      return () => window.clearTimeout(timer);
    }
  }, [initialSubRoute]);

  const scrollToForm = (participation?: ParticipationType) => {
    if (participation) {
      setSelectedParticipation(participation);
    }
    formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setFocusTrigger((n) => n + 1);
  };

  return (
    <div className="bg-bk-ivory text-bk-forest selection:bg-bk-lime selection:text-bk-forest">
      {/* ================================================================
          SECTION A — HERO
         ================================================================ */}
      <section className="bg-bk-forest text-bk-ivory border-b border-bk-khaki/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            {/* Editorial Typography Column */}
            <div className="lg:col-span-7 max-w-2xl">
              <p className="inline-flex items-center gap-2.5 text-xs font-display font-semibold uppercase tracking-[0.18em] text-bk-khaki mb-6">
                <span className="w-2 h-2 rounded-full bg-bk-lime flex-shrink-0" aria-hidden="true" />
                AN NYSC DIARY ORIGINAL · COMING SOON
              </p>

              <p className="font-display font-bold text-sm sm:text-base uppercase tracking-[0.22em] text-bk-ivory/90 mb-3">
                Beyond Khaki
              </p>

              <h1 className="font-editorial font-normal text-4xl sm:text-5xl lg:text-[4rem] leading-[1.06] tracking-[-0.01em] text-bk-ivory mb-6">
                Every corper has a story.{' '}
                <span className="italic text-bk-lime">What&apos;s yours?</span>
              </h1>

              <p className="font-body text-base sm:text-lg text-bk-ivory/80 leading-relaxed max-w-xl mb-3">
                Real conversations about life before, during and after NYSC. Share your experiences,
                inspire others and be part of a new conversation about the Nigerian graduate
                experience.
              </p>

              <p className="font-editorial italic text-lg text-bk-khaki mb-9">
                Because service is only the beginning.
              </p>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => {
                    trackBeyondKhakiEvent('beyond_khaki_become_guest_clicked', {
                      cta_location: 'hero',
                    });
                    scrollToForm('guest');
                  }}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-bk-lime text-bk-forest font-display font-semibold text-sm hover:bg-[#e3fc91] transition-colors focus-visible:outline-bk-lime"
                >
                  Become a guest
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    trackBeyondKhakiEvent('beyond_khaki_tell_story_clicked', {
                      cta_location: 'hero',
                    });
                    scrollToForm('story_only');
                  }}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg border border-bk-khaki/50 text-bk-ivory font-display font-medium text-sm hover:border-bk-ivory hover:bg-white/5 transition-colors focus-visible:outline-bk-lime"
                >
                  Tell your story
                </button>
              </div>
            </div>

            {/* Standalone Editorial Illustration Column */}
            <div className="lg:col-span-5">
              <figure className="relative">
                <div className="overflow-hidden rounded-2xl border border-bk-khaki/25 bg-bk-ivory">
                  <img
                    src="/images/beyond-khaki/hero-editorial.jpg"
                    srcSet="/images/beyond-khaki/hero-editorial-sm.jpg 640w, /images/beyond-khaki/hero-editorial.jpg 1120w"
                    sizes="(max-width: 1023px) 100vw, 44vw"
                    width={1120}
                    height={840}
                    alt="Editorial illustration of three Nigerian graduates in warm khaki and green tones conversing on a sunlit terrace overlooking a city skyline at sunset"
                    className="w-full h-auto block object-cover aspect-[4/3]"
                    decoding="async"
                  />
                </div>
              </figure>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================
          SECTION B — ABOUT BEYOND KHAKI
         ================================================================ */}
      <section className="bg-bk-ivory py-20 sm:py-24 lg:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-16 sm:mb-20">
            <p className="text-xs font-display font-semibold uppercase tracking-[0.18em] text-bk-forest/55 mb-4">
              01 / About Beyond Khaki
            </p>
            <h2 className="font-editorial font-normal text-3xl sm:text-4xl lg:text-5xl leading-[1.1] text-bk-forest mb-6">
              Life is bigger than the uniform.
            </h2>
            <p className="font-body text-base sm:text-lg text-bk-forest/80 leading-relaxed">
              Beyond Khaki is an original podcast by NYSC Diary exploring the experiences,
              challenges, opportunities and lessons that shape life before, during and after
              national service. We bring real people together to have honest, meaningful
              conversations.
            </p>
          </div>

          {/* Three Editorial Themes — spacious, uncrowded editorial layout */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 lg:gap-12">
            {EDITORIAL_THEMES.map((theme) => (
              <article
                key={theme.number}
                className="border-t border-bk-khaki/70 pt-6 flex flex-col"
              >
                <span className="text-xs font-display font-semibold tracking-[0.16em] text-bk-forest/50 mb-4">
                  {theme.number}
                </span>

                <div className="overflow-hidden rounded-xl border border-bk-khaki/40 bg-white mb-6">
                  <img
                    src={theme.image}
                    width={720}
                    height={540}
                    loading="lazy"
                    decoding="async"
                    alt={theme.alt}
                    className="w-full h-auto block object-cover aspect-[4/3]"
                  />
                </div>

                <h3 className="font-display font-semibold text-xl text-bk-forest mb-2.5">
                  {theme.title}
                </h3>
                <p className="font-body text-sm sm:text-base text-bk-forest/75 leading-relaxed">
                  {theme.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ================================================================
          SECTION C — HOW TO PARTICIPATE
         ================================================================ */}
      <section className="bg-white py-20 sm:py-24 border-y border-bk-khaki/35">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
            {/* Left: Heading & 3 Simple Steps */}
            <div className="lg:col-span-7">
              <p className="text-xs font-display font-semibold uppercase tracking-[0.18em] text-bk-forest/55 mb-4">
                02 / How to participate
              </p>
              <h2 className="font-editorial font-normal text-3xl sm:text-4xl lg:text-5xl leading-[1.1] text-bk-forest mb-10">
                Let&apos;s hear your story.
              </h2>

              <ol className="divide-y divide-bk-khaki/40 border-y border-bk-khaki/40">
                {PARTICIPATION_STEPS.map((item) => (
                  <li key={item.step} className="py-6 flex items-baseline gap-6">
                    <span className="font-display font-semibold text-xs tracking-[0.16em] text-bk-forest/50 flex-shrink-0">
                      {item.step}
                    </span>
                    <p className="font-body text-base sm:text-lg text-bk-forest leading-relaxed">
                      {item.text}
                    </p>
                  </li>
                ))}
              </ol>
            </div>

            {/* Right: Calm, Visually Light Reassuring Information */}
            <div className="lg:col-span-5 lg:pt-14">
              <div className="bg-bk-ivory/80 border border-bk-khaki/45 rounded-2xl p-7 sm:p-8">
                <h3 className="text-xs font-display font-semibold uppercase tracking-[0.16em] text-bk-forest/65 mb-5">
                  Good to know
                </h3>
                <ul className="space-y-3.5">
                  {REASSURING_NOTES.map((note) => (
                    <li
                      key={note}
                      className="flex items-start gap-3 font-body text-sm text-bk-forest/85 leading-relaxed"
                    >
                      <span
                        className="mt-2 w-1.5 h-1.5 rounded-full bg-bk-forest/60 flex-shrink-0"
                        aria-hidden="true"
                      />
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================
          REUSABLE STORY SUBMISSION & GUEST APPLICATION SECTION
         ================================================================ */}
      <section
        id="beyond-khaki-apply"
        ref={formSectionRef}
        className="bg-bk-ivory py-20 sm:py-24 scroll-mt-20"
        aria-labelledby="bk-apply-heading"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            <div className="lg:col-span-4 lg:sticky lg:top-24">
              <p className="text-xs font-display font-semibold uppercase tracking-[0.18em] text-bk-forest/55 mb-4">
                03 / Share your story
              </p>
              <h2
                id="bk-apply-heading"
                className="font-editorial font-normal text-3xl sm:text-4xl leading-[1.12] text-bk-forest mb-4"
              >
                Apply to be a guest or submit a story.
              </h2>
              <p className="font-body text-sm sm:text-base text-bk-forest/75 leading-relaxed mb-6">
                Whether you want to join us for a recorded Zoom conversation or simply pass along a
                written story, this form takes about 3–5 minutes.
              </p>
              <p className="font-body text-xs text-bk-forest/60 leading-relaxed border-t border-bk-khaki/50 pt-4">
                Questions before submitting? Reach the editorial team at{' '}
                <a
                  href="mailto:help@nyscdiary.com?subject=Beyond%20Khaki%20Inquiry"
                  className="underline underline-offset-2 text-bk-forest hover:text-bk-terracotta"
                >
                  help@nyscdiary.com
                </a>
                .
              </p>
            </div>

            <div className="lg:col-span-8">
              <SubmissionForm
                selectedParticipation={selectedParticipation}
                focusTrigger={focusTrigger}
                onNavigateCommunity={() => onNavigate('community')}
              />
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================
          FUTURE PODCAST EPISODE LIBRARY
          Hidden completely until approved & published episodes exist in Sanity.
         ================================================================ */}
      {publishedEpisodes.length > 0 && (
        <section
          className="bg-white py-20 sm:py-24 border-t border-bk-khaki/35"
          aria-labelledby="bk-episodes-heading"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-display font-semibold uppercase tracking-[0.18em] text-bk-forest/55 mb-3">
                Episodes
              </p>
              <h2
                id="bk-episodes-heading"
                className="font-editorial font-normal text-3xl sm:text-4xl text-bk-forest"
              >
                Listen &amp; watch Beyond Khaki
              </h2>
            </div>

            <div className="divide-y divide-bk-khaki/40 border-y border-bk-khaki/40">
              {publishedEpisodes.map((episode) => {
                const artworkUrl = episode.coverArtwork?.asset
                  ? urlFor(episode.coverArtwork).width(480).height(360).fit('crop').url()
                  : null;
                return (
                  <article
                    key={episode._id}
                    className="py-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center"
                  >
                    {artworkUrl && (
                      <div className="md:col-span-3">
                        <img
                          src={artworkUrl}
                          alt={episode.coverArtwork?.alt ?? episode.title}
                          loading="lazy"
                          className="w-full rounded-xl object-cover aspect-[4/3] border border-bk-khaki/30"
                        />
                      </div>
                    )}
                    <div className={artworkUrl ? 'md:col-span-9' : 'md:col-span-12'}>
                      <p className="text-xs font-display font-semibold uppercase tracking-[0.14em] text-bk-forest/55 mb-2">
                        Season {episode.seasonNumber} · Episode {episode.episodeNumber}
                      </p>
                      <h3 className="font-display font-semibold text-xl text-bk-forest mb-2">
                        {episode.title}
                      </h3>
                      <p className="font-body text-sm sm:text-base text-bk-forest/75 leading-relaxed mb-4 max-w-3xl">
                        {episode.description}
                      </p>
                      <div className="flex flex-wrap gap-3">
                        {episode.youtubeUrl && (
                          <a
                            href={episode.youtubeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-sm font-display font-medium text-bk-forest underline underline-offset-4 hover:text-bk-terracotta"
                          >
                            Watch on YouTube
                            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                          </a>
                        )}
                        {episode.audioUrl && (
                          <a
                            href={episode.audioUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-sm font-display font-medium text-bk-forest underline underline-offset-4 hover:text-bk-terracotta"
                          >
                            <Headphones className="w-3.5 h-3.5" aria-hidden="true" />
                            Listen to audio
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ================================================================
          SECTION D — FINAL CALL TO ACTION (leads into existing Footer)
         ================================================================ */}
      <section className="bg-bk-forest text-bk-ivory py-20 sm:py-24 border-t border-bk-khaki/20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="font-editorial font-normal text-4xl sm:text-5xl leading-[1.08] text-bk-ivory mb-5">
            Your experience matters.
          </h2>
          <p className="font-body text-base sm:text-lg text-bk-ivory/80 leading-relaxed max-w-xl mx-auto mb-9">
            Whether your NYSC experience was inspiring, challenging, funny or completely unexpected,
            we would love to hear from you.
          </p>
          <button
            type="button"
            onClick={() => {
              trackBeyondKhakiEvent('beyond_khaki_tell_story_clicked', {
                cta_location: 'final_cta',
              });
              scrollToForm('either');
            }}
            className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-lg bg-bk-lime text-bk-forest font-display font-semibold text-sm hover:bg-[#e3fc91] transition-colors focus-visible:outline-bk-lime"
          >
            Share your story
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );
}
