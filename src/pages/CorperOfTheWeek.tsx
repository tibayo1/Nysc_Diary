import { MapPin, Briefcase, Calendar, Star, Send, CheckCircle, AlertCircle, Loader2, BookOpen, ExternalLink } from 'lucide-react';
import { useState, useRef } from 'react';
import emailjs from '@emailjs/browser';
import { Corper } from '../types';
import { Reveal } from '../hooks/useScrollReveal';

// ─── Current featured corper (index 0 = this week's spotlight) ───────────────
const featuredCorper: Corper = {
  id: '11',
  name: 'Cynthia Chinenye Maduekwe',
  state: 'Rivers State',
  ppa: 'Community Secondary School, Obonoma — Akuku-Toru LGA, Rivers State',
  story: `A classroom does not need a dramatic makeover to become a better place to learn — sometimes the most useful starting point is a surface on which a teacher can write clearly. Serving in Rivers State, Cynthia Chinenye Maduekwe, a petrochemical engineering graduate of the University of Calabar, noticed damaged writing boards and shortages of classroom materials at Community Secondary School in Obonoma, Akuku-Toru LGA.

After consulting the school principal, her Local Government Inspector and fellow corps members, she reached out to community contacts and secured support from Augustine Awoyesuku — delivering 12 whiteboards, markers, erasers and assistance with uniforms for the school.

Her example shows that national service does not require spending your own allowance: noticing what is missing, working through proper NYSC channels and connecting real classroom needs with community support can make a lasting everyday difference.`,
  image: 'https://cdn.sanity.io/images/8uobuwdy/production/8ca540ee495a18e31e45860f6fd681ca8f690188-1672x941.png?w=640&h=640&fit=crop&auto=format',
  date: '2026-12-07',
  slug: 'corper-of-the-week-cynthia-maduekwe-rivers-whiteboards',
};

// ─── Past corpers archive ────────────────────────────────────────────────────
const pastCorpers: Corper[] = [
  {
    id: '10',
    name: 'Odunayo Buliaminu',
    state: 'Oyo State',
    ppa: 'Idiko-Ago — Iwajowa LGA, Oyo State',
    story: `Serving in Iwajowa LGA, Odunayo secured NaijaSolve NYSC Impact Challenge funding to help deliver a borehole to Idiko-Ago, alongside school supplies for 20 pupils and liquid soap and business-skills training for 25 local women.`,
    image: 'https://cdn.sanity.io/images/8uobuwdy/production/3b834ec735a6b012c551e8061a00b4a988e06879-1672x941.png?w=640&h=640&fit=crop&auto=format',
    date: '2026-11-30',
    slug: 'corper-of-the-week-odunayo-buliaminu-oyo-borehole',
  },
  {
    id: '9',
    name: 'Sandy Ukpono Ezekiel',
    state: 'Abia State',
    ppa: 'Amodudu, Emede Ibeku — Umuahia North, Abia State',
    story: `Serving in Abia State, Sandy mobilised support for solar lighting and security cameras in Amodudu, Emede Ibeku, Umuahia North, giving the wider community a shared resource that outlasts a service year.`,
    image: 'https://cdn.sanity.io/images/8uobuwdy/production/25326227ffaaae1e5ead117ca8f074971e79d060-1672x941.png?w=640&h=640&fit=crop&auto=format',
    date: '2026-11-23',
    slug: 'corper-of-the-week-sandy-ukpono-ezekiel-abia-solar-lighting',
  },
  {
    id: '7',
    name: 'Abdulkareem Abdulrasheed',
    state: 'Taraba State',
    ppa: 'GDSS Kofai — Ardo-Kola LGA, Taraba State',
    story: `Serving in Taraba State, Abdulrasheed restored an abandoned, dilapidated classroom at GDSS Kofai with community and NaijaSolve support, furnishing it with 25 chairs and desks, a whiteboard and teaching supplies.`,
    image: 'https://cdn.sanity.io/images/8uobuwdy/production/c0eb992fee752a1320d91af397f8f13a7382308b-1600x900.png?w=640&h=640&fit=crop&auto=format',
    date: '2026-11-09',
    slug: 'corper-of-the-week-abdulkareem-abdulrasheed-taraba-classroom',
  },
  {
    id: '6',
    name: 'Suur Tyosaa Demian',
    state: 'Adamawa State',
    ppa: 'GDSS Thabu — Hong LGA, Adamawa State',
    story: `Serving in Adamawa State, Demian addressed a critical seating shortage at GDSS Thabu — mobilising community stakeholders to construct and deliver durable classroom benches so students no longer had to sit on the bare floor.`,
    image: 'https://cdn.sanity.io/images/8uobuwdy/production/7ca37d48cb01c850f3aad9bc6b637aa8a5c9f117-1080x607.png?w=640&h=640&fit=crop&auto=format',
    date: '2026-10-26',
    slug: 'corper-of-the-week-suur-tyosaa-demian-adamawa',
  },
  {
    id: '5',
    name: 'Samson Justina Ojone',
    state: 'Jigawa State',
    ppa: 'GDSS Dr. Nuhu — Dutse, Jigawa State',
    story: `Serving in Jigawa State, Justina carried out an impactful three-part CDS project at Government Day Secondary School, Dr. Nuhu — renovating a dilapidated female students' toilet, constructing an incinerator for waste disposal, and organising career guidance for SS3 students.`,
    image: 'https://cdn.sanity.io/images/8uobuwdy/production/cefdeeffc5c0d0ee417e1427366b087a71b193ce-1672x941.png?w=640&h=640&fit=crop&auto=format',
    date: '2026-10-19',
    slug: 'corper-of-the-week-samson-justina-ojone-jigawa-school',
  },
  {
    id: '4',
    name: 'Igba Civirter Barnabas',
    state: 'Adamawa State',
    ppa: 'Numan I Primary School — Numan LGA, Adamawa State',
    story: `Serving in Adamawa State, Barnabas renovated a full classroom block and donated 50 sturdy desks for pupils at Numan I Primary School in Numan LGA, restoring physical learning spaces and providing durable school furniture with dignity for the school community.`,
    image: 'https://cdn.sanity.io/images/8uobuwdy/production/df3e0c9ffe07bec1c4dcfa5e0094fec9401d2243-1672x941.png?w=640&h=640&fit=crop&auto=format',
    date: '2026-10-12',
    slug: 'corper-of-the-week-igba-civirter-barnabas-adamawa-school',
  },
  {
    id: '3',
    name: 'Faithfulness Agbonlahor',
    state: 'Ondo State',
    ppa: 'Gender & Charity CDS — Akure South, Ondo State',
    story: `President of her Gender and Charity CDS group in Ondo State, Faithfulness turned her service year into tangible community impact — empowering over 2,500 girls with menstrual hygiene sensitisation, distributing 100 copies of her book "The Hidden Chains", and renovating 12 classroom windows across three primary school classrooms in Akure.`,
    image: 'https://cdn.sanity.io/images/8uobuwdy/production/b0a521bc948e0e30e565855b5f25ab9a7fb4c67e-1280x720.png?w=640&h=640&fit=crop&auto=format',
    date: '2026-10-06',
    slug: 'corper-of-the-week-faithfulness-agbonlahor-akure-impact',
  },
  {
    id: '2',
    name: 'Oluwasegun Oyewale',
    state: 'Lagos State',
    ppa: 'Project INSPIRE IKORODU — Lagos State',
    story: `Oluwasegun, a UNILAG alumnus serving in Lagos State, founded Project INSPIRE IKORODU to champion mathematics education in public secondary schools. Through an inter-school mathematics competition and needs-based educational interventions, he demonstrated how corps members can create practical, lasting responses to educational challenges in host communities.`,
    image: 'https://cdn.sanity.io/images/8uobuwdy/production/3667436d5a72bfc7ac2a962f47df8a8c3a275680-1672x941.png?w=640&h=640&fit=crop&auto=format',
    date: '2026-09-25',
    slug: 'corper-of-the-week-oluwasegun-oyewale-project-inspire-ikorodu',
  },
  {
    id: '1',
    name: 'Afolagboye Solomon Irenitemi',
    state: 'Kwara State',
    ppa: 'Omu-Aran High School',
    story: `Solomon's NYSC journey didn't begin smoothly — from a months-long wait for his call-up letter to a four-day registration struggle. Yet he served with purpose in Kwara State, teaching Physics and trade subjects despite studying Quantity Surveying. As CDS President, he led the construction of two incinerators and provided chairs, lockers, and more for his school. "I've learnt that fear avoided becomes our limit."`,
    image: '/solomon-irenitemi.jpg',
    date: '2026-07-17',
  },
];

// ─── EmailJS config ──────────────────────────────────────────────────────────
// Sign up free at https://www.emailjs.com → create a Service + Template,
// then add these three IDs to your .env.local:
//   VITE_EMAILJS_SERVICE_ID=service_xxxxxxx
//   VITE_EMAILJS_TEMPLATE_ID=template_xxxxxxx
//   VITE_EMAILJS_PUBLIC_KEY=your_public_key
const EMAILJS_SERVICE_ID  = import.meta.env.VITE_EMAILJS_SERVICE_ID  as string;
const EMAILJS_TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID as string;
const EMAILJS_PUBLIC_KEY  = import.meta.env.VITE_EMAILJS_PUBLIC_KEY  as string;

interface CorperOfTheWeekProps {
  onNavigate: (page: string, id?: string) => void;
}

export default function CorperOfTheWeek({ onNavigate }: CorperOfTheWeekProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus('sending');
    setErrorMsg('');
    try {
      await emailjs.sendForm(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        formRef.current!,
        EMAILJS_PUBLIC_KEY
      );
      setStatus('success');
      formRef.current?.reset();
    } catch (err: unknown) {
      setStatus('error');
      setErrorMsg(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-nysc-700 via-nysc-600 to-nysc-800 text-white">
        <div className="deco-circle w-72 h-72 bg-accent-500/10 -top-20 right-10 animate-float-slow" aria-hidden="true" />
        <div className="deco-circle w-48 h-48 bg-white/5 bottom-0 left-20 animate-float" aria-hidden="true" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 relative z-10">
          <div className="inline-flex items-center gap-2 bg-accent-500/20 border border-accent-500/30 rounded-full px-4 py-1.5 mb-4">
            <Star className="w-4 h-4 text-accent-400" aria-hidden="true" />
            <span className="text-sm font-display font-medium text-accent-200">Weekly Feature</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-display font-bold mb-4">Corper of the Week</h1>
          <p className="text-xl text-nysc-100 font-body max-w-2xl">
            Celebrating corps members making extraordinary impact across Nigeria
          </p>
        </div>
        <div className="absolute bottom-0 left-0 right-0" aria-hidden="true">
          <svg viewBox="0 0 1440 40" fill="none" className="w-full"><path d="M0 20L720 40L1440 20V40H0V20Z" fill="#f9fafb"/></svg>
        </div>
      </section>

      {/* Featured Corper */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <Reveal>
          <div className="relative bg-gradient-to-br from-nysc-50 via-white to-accent-50 rounded-3xl shadow-lg p-8 md:p-10 md:flex items-start gap-10 border border-nysc-100/50 overflow-hidden">
            <div className="deco-circle w-40 h-40 bg-accent-500/5 -top-10 -right-10" aria-hidden="true" />
            <img
              src={featuredCorper.image}
              alt={featuredCorper.name}
              className="w-full md:w-80 h-80 object-cover rounded-2xl shadow-md flex-shrink-0"
              width={320}
              height={320}
              loading="lazy"
            />
            <div className="mt-6 md:mt-0 flex-1 relative z-10">
              <div className="inline-flex items-center gap-2 bg-gradient-to-r from-accent-500 to-accent-400 text-white px-4 py-1.5 rounded-full text-sm font-display font-semibold mb-5 shadow-sm">
                <Star className="w-4 h-4" aria-hidden="true" />
                Featured This Week
              </div>
              <h2 className="text-3xl font-display font-bold text-gray-900 mb-4">
                {featuredCorper.name}
              </h2>
              <div className="flex flex-col gap-2 mb-5">
                <div className="flex items-center text-gray-600 font-body text-sm">
                  <MapPin className="w-5 h-5 mr-2 text-nysc-600 flex-shrink-0" aria-hidden="true" />
                  {featuredCorper.state}
                </div>
                <div className="flex items-center text-gray-600 font-body text-sm">
                  <Briefcase className="w-5 h-5 mr-2 text-nysc-600 flex-shrink-0" aria-hidden="true" />
                  {featuredCorper.ppa}
                </div>
                <div className="flex items-center text-gray-600 font-body text-sm">
                  <Calendar className="w-5 h-5 mr-2 text-nysc-600 flex-shrink-0" aria-hidden="true" />
                  {new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric' }).format(new Date(featuredCorper.date))}
                </div>
              </div>

              {/* Story rendered as paragraphs */}
              <div className="space-y-3 mb-6">
                {featuredCorper.story.split('\n\n').map((para, i) => (
                  <p key={i} className="text-gray-700 font-body text-base leading-relaxed">{para}</p>
                ))}
              </div>

              {/* Link to full blog post */}
              {featuredCorper.slug && (
                <button
                  onClick={() => onNavigate('blog-post', featuredCorper.slug)}
                  className="inline-flex items-center gap-2 bg-nysc-600 hover:bg-nysc-700 text-white px-5 py-2.5 rounded-xl font-display font-semibold text-sm transition-all duration-200 shadow-sm hover:shadow-md"
                >
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                  Read Full Story
                  <ExternalLink className="w-3.5 h-3.5 opacity-70" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </Reveal>
      </section>

      {/* Past Corpers Archive */}
      {pastCorpers.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          <Reveal>
            <h2 className="text-2xl font-display font-bold text-gray-900 mb-6 flex items-center gap-2">
              <Star className="w-5 h-5 text-nysc-600" aria-hidden="true" />
              Past Corpers of the Week
            </h2>
          </Reveal>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {pastCorpers.map((corper) => (
              <Reveal key={corper.id}>
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow duration-200 flex flex-col h-full">
                  <img
                    src={corper.image}
                    alt={corper.name}
                    className="w-full h-48 object-cover"
                    loading="lazy"
                  />
                  <div className="p-5 flex flex-col flex-1">
                    <h3 className="font-display font-bold text-gray-900 text-lg mb-1">{corper.name}</h3>
                    <div className="flex items-center text-gray-500 text-sm mb-3 gap-1">
                      <MapPin className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
                      {corper.state}
                    </div>
                    <p className="text-gray-600 font-body text-sm leading-relaxed line-clamp-3 mb-4">{corper.story}</p>
                    <div className="mt-auto pt-3 border-t border-gray-100 flex items-center justify-between">
                      <p className="text-xs text-gray-400">
                        {new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric' }).format(new Date(corper.date))}
                      </p>
                      {corper.slug && (
                        <button
                          onClick={() => onNavigate('blog-post', corper.slug)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-nysc-600 hover:text-nysc-700 transition-colors"
                        >
                          Read Story &rarr;
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* Nomination Form */}
      <section className="relative overflow-hidden bg-gradient-to-br from-nysc-700 via-nysc-600 to-nysc-800 text-white py-20">
        <div className="deco-circle w-48 h-48 bg-accent-500/10 top-0 right-20 animate-float-slow" aria-hidden="true" />
        <div className="deco-circle w-32 h-32 bg-white/5 bottom-10 left-10 animate-float" aria-hidden="true" />
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <Reveal>
            <div className="text-center mb-10">
              <h2 className="text-3xl md:text-4xl font-display font-bold mb-4">Know an Amazing Corper?</h2>
              <p className="text-xl text-nysc-100 font-body">
                Fill the form below — your nomination goes straight to our inbox!
              </p>
            </div>

            {status === 'success' ? (
              <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-10 text-center">
                <CheckCircle className="w-16 h-16 text-green-300 mx-auto mb-4" />
                <h3 className="text-2xl font-display font-bold mb-2">Nomination Sent! 🎉</h3>
                <p className="text-nysc-100 font-body mb-6">
                  Thanks! We'll review it and get back to you via email shortly.
                </p>
                <button
                  onClick={() => setStatus('idle')}
                  className="bg-accent-500 hover:bg-accent-400 text-white px-6 py-3 rounded-xl font-display font-semibold transition-all duration-200"
                >
                  Submit Another Nomination
                </button>
              </div>
            ) : (
              <form
                ref={formRef}
                onSubmit={handleSubmit}
                className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-8 space-y-5"
                noValidate
              >
                {/* Hidden field — EmailJS template variable for recipient */}
                <input type="hidden" name="to_email" value="help@nyscdiary.com" />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label htmlFor="nominee_name" className="block text-sm font-display font-semibold mb-1.5 text-white/90">
                      Nominee's Full Name <span className="text-accent-300">*</span>
                    </label>
                    <input
                      id="nominee_name"
                      name="nominee_name"
                      type="text"
                      required
                      placeholder="e.g. Amaka Okonkwo"
                      className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-accent-400 focus:border-transparent transition text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="nominee_state" className="block text-sm font-display font-semibold mb-1.5 text-white/90">
                      State of Deployment <span className="text-accent-300">*</span>
                    </label>
                    <input
                      id="nominee_state"
                      name="nominee_state"
                      type="text"
                      required
                      placeholder="e.g. Lagos State"
                      className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-accent-400 focus:border-transparent transition text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="nominee_ppa" className="block text-sm font-display font-semibold mb-1.5 text-white/90">
                    Place of Primary Assignment (PPA) <span className="text-accent-300">*</span>
                  </label>
                  <input
                    id="nominee_ppa"
                    name="nominee_ppa"
                    type="text"
                    required
                    placeholder="e.g. Ministry of Education, Ikeja"
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-accent-400 focus:border-transparent transition text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="nominee_story" className="block text-sm font-display font-semibold mb-1.5 text-white/90">
                    Why do they deserve this? <span className="text-accent-300">*</span>
                  </label>
                  <textarea
                    id="nominee_story"
                    name="nominee_story"
                    required
                    rows={5}
                    placeholder="Tell us about their impact, projects, challenges overcome, or why they stand out…"
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-accent-400 focus:border-transparent transition text-sm resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label htmlFor="nominator_name" className="block text-sm font-display font-semibold mb-1.5 text-white/90">
                      Your Name <span className="text-accent-300">*</span>
                    </label>
                    <input
                      id="nominator_name"
                      name="nominator_name"
                      type="text"
                      required
                      placeholder="Your full name"
                      className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-accent-400 focus:border-transparent transition text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="nominator_email" className="block text-sm font-display font-semibold mb-1.5 text-white/90">
                      Your Email <span className="text-accent-300">*</span>
                    </label>
                    <input
                      id="nominator_email"
                      name="nominator_email"
                      type="email"
                      required
                      placeholder="you@email.com"
                      className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-accent-400 focus:border-transparent transition text-sm"
                    />
                  </div>
                </div>

                {status === 'error' && (
                  <div className="flex items-center gap-2 bg-red-500/20 border border-red-400/30 rounded-xl px-4 py-3 text-sm text-red-200">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    {errorMsg || 'Failed to send. Please try again or email us directly at help@nyscdiary.com'}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={status === 'sending'}
                  className="w-full flex items-center justify-center gap-2 bg-accent-500 hover:bg-accent-400 disabled:opacity-60 disabled:cursor-not-allowed text-white px-8 py-4 rounded-xl font-display font-semibold transition-all duration-200 shadow-lg shadow-accent-500/20 hover:shadow-xl hover:-translate-y-0.5"
                >
                  {status === 'sending' ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Sending…
                    </>
                  ) : (
                    <>
                      <Send className="w-5 h-5" />
                      Submit Nomination
                    </>
                  )}
                </button>

                <p className="text-center text-xs text-white/50 font-body">
                  Your nomination goes directly to <span className="text-white/70">help@nyscdiary.com</span>
                </p>
              </form>
            )}
          </Reveal>
        </div>
      </section>
    </div>
  );
}

