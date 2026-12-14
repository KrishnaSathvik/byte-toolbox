import { lazy, Suspense, useEffect, useState } from 'react';
import { Toaster } from '@/components/ui/toaster';
import { Toaster as Sonner } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from '@/components/ThemeProvider';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import { CookieNotice } from '@/components/CookieNotice';
import { ScrollToTop } from '@/components/ScrollToTop';
import { useAnalytics } from '@/hooks/useAnalytics';
import { Home } from './pages/Home';
import NotFound from './pages/NotFound';

// Route chunk loaders, shared by React.lazy and the idle-time prefetch below.
const routeLoaders = {
  json: () => import('./pages/JsonFormatterPage'),
  base64: () => import('./pages/Base64Page'),
  hash: () => import('./pages/HashPage'),
  uuid: () => import('./pages/UuidPage'),
  regex: () => import('./pages/RegexPage'),
  timestamp: () => import('./pages/TimestampPage'),
  about: () => import('./pages/About'),
  privacy: () => import('./pages/PrivacyPolicy'),
  terms: () => import('./pages/TermsOfService'),
  faq: () => import('./pages/FAQ'),
  blog: () => import('./pages/Blog'),
  blogPost: () => import('./pages/BlogPostPage'),
  comparisons: () => import('./pages/Comparisons'),
};

const JsonFormatterPage = lazy(routeLoaders.json);
const Base64Page = lazy(routeLoaders.base64);
const HashPage = lazy(routeLoaders.hash);
const UuidPage = lazy(routeLoaders.uuid);
const RegexPage = lazy(routeLoaders.regex);
const TimestampPage = lazy(routeLoaders.timestamp);
const About = lazy(() => routeLoaders.about().then((m) => ({ default: m.About })));
const PrivacyPolicy = lazy(() => routeLoaders.privacy().then((m) => ({ default: m.PrivacyPolicy })));
const TermsOfService = lazy(() => routeLoaders.terms().then((m) => ({ default: m.TermsOfService })));
const FAQ = lazy(() => routeLoaders.faq().then((m) => ({ default: m.FAQ })));
const Blog = lazy(() => routeLoaders.blog().then((m) => ({ default: m.Blog })));
const BlogPostPage = lazy(routeLoaders.blogPost);
const Comparisons = lazy(() => routeLoaders.comparisons().then((m) => ({ default: m.Comparisons })));

/** Warm every route chunk once the browser is idle, so client-side navigation doesn't wait on the network. */
const usePrefetchRoutes = () => {
  useEffect(() => {
    const prefetch = () => {
      Object.values(routeLoaders).forEach((load) => {
        load().catch(() => {
          /* ignore: the route will retry when visited */
        });
      });
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(prefetch, { timeout: 4000 });
      return () => w.cancelIdleCallback?.(id);
    }
    const id = window.setTimeout(prefetch, 2000);
    return () => window.clearTimeout(id);
  }, []);
};

/** Fallback that stays invisible for fast loads and shows a quiet skeleton only if loading is slow. */
const PageLoader = () => {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setVisible(true), 300);
    return () => window.clearTimeout(id);
  }, []);

  return (
    <div className="flex-1 w-full max-w-5xl mx-auto px-4 py-12" aria-busy="true" aria-live="polite">
      {visible && (
        <div className="space-y-4 animate-pulse">
          <span className="sr-only">Loading page</span>
          <div className="h-8 w-1/3 rounded bg-secondary" />
          <div className="h-4 w-2/3 rounded bg-secondary" />
          <div className="h-64 w-full rounded-lg bg-secondary/60" />
        </div>
      )}
    </div>
  );
};

const AppContent = () => {
  useAnalytics();
  usePrefetchRoutes();

  return (
    <div className="min-h-screen flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-[100] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground focus:outline-none"
      >
        Skip to content
      </a>
      <Navigation />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/json-formatter" element={<JsonFormatterPage />} />
          <Route path="/base64" element={<Base64Page />} />
          <Route path="/hash" element={<HashPage />} />
          <Route path="/uuid" element={<UuidPage />} />
          <Route path="/regex" element={<RegexPage />} />
          <Route path="/timestamp" element={<TimestampPage />} />
          <Route path="/about" element={<About />} />
          <Route path="/privacy" element={<PrivacyPolicy />} />
          <Route path="/terms" element={<TermsOfService />} />
          <Route path="/faq" element={<FAQ />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/blog/:slug" element={<BlogPostPage />} />
          <Route path="/comparisons" element={<Comparisons />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      <Footer />
      <CookieNotice />
    </div>
  );
};

const App = () => (
  <ThemeProvider defaultTheme="dark" storageKey="bytetoolbox-ui-theme">
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter future={{ v7_startTransition: true }}>
        <ScrollToTop />
        <AppContent />
      </BrowserRouter>
    </TooltipProvider>
  </ThemeProvider>
);

export default App;
