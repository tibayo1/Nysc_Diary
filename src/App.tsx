import { useState, useEffect } from 'react';
import Header from './components/Header';
import Footer from './components/Footer';
import Home from './pages/Home';
import Content from './pages/Content';
import PostDetail from './pages/PostDetail';
import CorperOfTheWeek from './pages/CorperOfTheWeek';
import Advertise from './pages/Advertise';
import Community from './pages/Community';
import About from './pages/About';
import DiaryTalksPage from './pages/DiaryTalks';
import AdminDiaryTalks from './pages/AdminDiaryTalks';
import BlogListing from './pages/BlogListing';
import BlogPostPage from './pages/BlogPost';
import BeyondKhaki from './pages/BeyondKhaki';
import DiaryTalksChatWidget from './components/diarytalks/DiaryTalksChatWidget';
import { applyPageSeo } from './lib/seo';


// ─── Hash-based routing helpers ─────────────────────────────────────────────

const VALID_PAGES = [
  'home', 'content', 'post-detail', 'corper-of-the-week',
  'advertise', 'community', 'diarytalks', 'admin-diarytalks',
  'about', 'blog', 'blog-post', 'beyond-khaki',
];

/** Parse window.location.hash (with graceful pathname fallback for /beyond-khaki) */
function parseHash(): { page: string; id: string | null } {
  const rawHash = window.location.hash.replace(/^#\/?/, ''); // supports "#beyond-khaki" and "#/beyond-khaki"
  if (rawHash) {
    const [page, id = null] = rawHash.split('/');
    return { page: VALID_PAGES.includes(page) ? page : 'home', id };
  }

  // Allow direct path links like https://nyscdiary.com/beyond-khaki (served via _redirects)
  const pathname = window.location.pathname.replace(/^\/+|\/+$/g, '');
  if (pathname) {
    const [first, second = null] = pathname.split('/');
    if (VALID_PAGES.includes(first)) {
      return { page: first, id: second };
    }
  }

  return { page: 'home', id: null };
}

/** Write page (and optional id/slug) to the URL hash */
function pushHash(page: string, id?: string) {
  const hash = id ? `#${page}/${id}` : `#${page}`;
  const targetUrl = window.location.pathname !== '/' ? `/${hash}` : hash;
  window.history.pushState(null, '', targetUrl);
}

// ─── Component ───────────────────────────────────────────────────────────────

function App() {
  const initial = parseHash();
  const [currentPage, setCurrentPage] = useState(initial.page);
  const [selectedPostId, setSelectedPostId] = useState<string | null>(
    initial.page === 'post-detail' ? initial.id : null
  );
  const [selectedBlogSlug, setSelectedBlogSlug] = useState<string | null>(
    initial.page === 'blog-post' ? initial.id : null
  );
  const [beyondKhakiSubRoute, setBeyondKhakiSubRoute] = useState<string | null>(
    initial.page === 'beyond-khaki' ? initial.id : null
  );

  // Sync page metadata + scroll on navigation
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    applyPageSeo(currentPage);
  }, [currentPage]);

  // Handle browser back / forward buttons and direct hash edits
  useEffect(() => {
    const syncFromUrl = () => {
      const { page, id } = parseHash();
      if (page === 'blog-post' && id) setSelectedBlogSlug(id);
      if (page === 'post-detail' && id) setSelectedPostId(id);
      setBeyondKhakiSubRoute(page === 'beyond-khaki' ? id : null);
      setCurrentPage(page);
    };
    window.addEventListener('popstate', syncFromUrl);
    window.addEventListener('hashchange', syncFromUrl);
    return () => {
      window.removeEventListener('popstate', syncFromUrl);
      window.removeEventListener('hashchange', syncFromUrl);
    };
  }, []);

  /** Navigate to a page, updating the URL hash so refresh works. */
  const navigate = (page: string, idOrSlug?: string) => {
    if (page === 'blog-post' && idOrSlug) setSelectedBlogSlug(idOrSlug);
    else if (page === 'beyond-khaki') setBeyondKhakiSubRoute(idOrSlug ?? null);
    else if (idOrSlug) setSelectedPostId(idOrSlug);
    setCurrentPage(page);
    pushHash(page, idOrSlug);
  };


  const renderPage = () => {
    switch (currentPage) {
      case 'home':
        return <Home onNavigate={navigate} />;
      case 'content':
        return (
          <Content
            onSelectPost={(id) => navigate('post-detail', id)}
          />
        );
      case 'post-detail':
        return selectedPostId ? (
          <PostDetail
            postId={selectedPostId}
            onBack={() => navigate('content')}
          />
        ) : (
          <Content onSelectPost={(id) => navigate('post-detail', id)} />
        );
      case 'corper-of-the-week':
        return <CorperOfTheWeek onNavigate={navigate} />;
      case 'advertise':
        return <Advertise />;
      case 'community':
        return <Community />;
      case 'diarytalks':
        return <DiaryTalksPage onNavigate={navigate} />;
      case 'admin-diarytalks':
        return <AdminDiaryTalks onBack={() => navigate('diarytalks')} />;
      case 'about':
        return <About onNavigate={navigate} />;
      case 'blog':
        return (
          <BlogListing
            onSelectPost={(slug) => navigate('blog-post', slug)}
          />
        );
      case 'blog-post':
        return selectedBlogSlug ? (
          <BlogPostPage
            slug={selectedBlogSlug}
            onBack={() => navigate('blog')}
            onNavigate={navigate}
          />
        ) : (
          <BlogListing onSelectPost={(slug) => navigate('blog-post', slug)} />
        );
      case 'beyond-khaki':
        return (
          <BeyondKhaki
            onNavigate={navigate}
            initialSubRoute={beyondKhakiSubRoute}
          />
        );
      default:
        return <Home onNavigate={navigate} />;
    }
  };

  // DiaryTalks pages use their own layout (no shared header/footer)
  const isFullscreenPage = currentPage === 'diarytalks' || currentPage === 'admin-diarytalks';

  return (
    <div className="min-h-screen bg-gray-50">
      {!isFullscreenPage && <Header currentPage={currentPage} onNavigate={navigate} />}
      <main>{renderPage()}</main>
      {!isFullscreenPage && <Footer onNavigate={navigate} />}
      {/* Floating DiaryTalks widget — hidden on DiaryTalks pages to avoid duplication */}
      {!isFullscreenPage && (
        <DiaryTalksChatWidget onOpenFull={() => navigate('diarytalks')} />
      )}
    </div>
  );
}

export default App;
