import React, { Suspense, lazy, useState, useCallback, useEffect } from 'react';
import { Page } from './types';
import { PAGE_META, PAGE_PATHS, TEAM_MEMBERS } from './constants';
import { ThemeProvider } from './contexts/ThemeContext';
import Navbar, { PLUM_PAGES } from './components/Navbar';
import Footer from './components/Footer';
import CtaSection from './components/CtaSection';
import BookingModal from './components/BookingModal';
import VimsChatbot from './components/VimsChatbot';
import DynamicBackground from './components/DynamicBackground';
import CookieConsent from './components/CookieConsent';
import ScrollProgressBar from './components/ScrollProgressBar';

import HomePage from './pages/HomePage';

// The home page loads at once; every other page is fetched when it is opened.
// If a page file is gone because a newer version of the site went live, reload once.
const loadPage = <T,>(load: () => Promise<T>): Promise<T> =>
  load().then(
    (page) => {
      sessionStorage.removeItem('vims_reloaded');
      return page;
    },
    (error) => {
      if (sessionStorage.getItem('vims_reloaded')) throw error;
      sessionStorage.setItem('vims_reloaded', '1');
      window.location.reload();
      return new Promise<T>(() => {});
    }
  );

const VoiceAgentsPage = lazy(() => loadPage(() => import('./pages/VoiceAgentsPage')));
const WebsiteCreationPage = lazy(() => loadPage(() => import('./pages/WebsiteCreationPage')));
const AiAutomationPage = lazy(() => loadPage(() => import('./pages/AiAutomationPage')));
const HospitalManagementPage = lazy(() => loadPage(() => import('./pages/HospitalManagementPage')));
const MatlabAcademyPage = lazy(() => loadPage(() => import('./pages/MatlabAcademyPage')));
const AboutPage = lazy(() => loadPage(() => import('./pages/AboutPage')));
const PricingPage = lazy(() => loadPage(() => import('./pages/PricingPage')));
const BlogPage = lazy(() => loadPage(() => import('./pages/BlogPage')));
const ContactPage = lazy(() => loadPage(() => import('./pages/ContactPage')));
const TeamProfilePage = lazy(() => loadPage(() => import('./pages/TeamProfilePage')));
const PrivacyPolicyPage = lazy(() => loadPage(() => import('./pages/PrivacyPolicyPage')));
const TermsOfServicePage = lazy(() => loadPage(() => import('./pages/TermsOfServicePage')));
const DataDeletionPage = lazy(() => loadPage(() => import('./pages/DataDeletionPage')));

const getPageFromLocation = (): Page => {
  if (typeof window === 'undefined') return Page.Home;
  const path = window.location.pathname.toLowerCase().replace(/\/+$/, '').replace(/\.html$/, '') || '/';
  const hash = window.location.hash.toLowerCase().replace(/^#\/?/, '');

  if (path === '/blog' || path.startsWith('/blog/')) return Page.Blog;

  const matchByPath = (Object.entries(PAGE_PATHS) as [Page, string][]).find(
    ([, p]) => p.toLowerCase() === path
  );
  if (matchByPath) return matchByPath[0];

  if (hash === 'privacy-policy') return Page.PrivacyPolicy;
  if (hash === 'terms-of-service') return Page.TermsOfService;
  if (hash === 'data-deletion') return Page.DataDeletion;
  if (hash === 'hms-ecosystem') return Page.HospitalManagement;
  if (hash === 'ai-automation') return Page.AIAutomation;
  if (hash === 'ai-voice-agents' || hash === 'jilljill-ai') return Page.VoiceAgents;
  if (hash === 'website-creation') return Page.WebsiteCreation;
  if (hash === 'matlab-fde-academy') return Page.MatlabAcademy;
  if (hash === 'about') return Page.About;
  if (hash === 'pricing') return Page.Pricing;
  if (hash === 'blog' || hash.startsWith('blog/')) return Page.Blog;
  if (hash === 'contact') return Page.Contact;

  return Page.Home;
};

const App = () => {
  const [activePage, setActivePage] = useState<Page>(() => getPageFromLocation());
  const [selectedMemberId, setSelectedMemberId] = useState<string>(() => window.history.state?.memberId || TEAM_MEMBERS[0].id);
  const [selectedBlogSlug, setSelectedBlogSlug] = useState<string | undefined>(() => {
    if (typeof window === 'undefined') return undefined;
    const p = window.location.pathname.replace(/\/+$/, '');
    return p.startsWith('/blog/') ? p.slice('/blog/'.length) : undefined;
  });
  const [bookingOpen, setBookingOpen] = useState<boolean>(false);
  const [bookingTopic, setBookingTopic] = useState<string>('');

  const handleOpenBooking = useCallback((topic?: string) => {
    setBookingTopic(topic || '');
    setBookingOpen(true);
  }, []);

  const handleNavigate = useCallback((page: Page) => {
    setActivePage(page);
    if (page !== Page.Blog) setSelectedBlogSlug(undefined);
    if (typeof window !== 'undefined') {
      const targetPath = PAGE_PATHS[page] || '/';
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ page }, '', targetPath);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      if (event.state && event.state.page) {
        setActivePage(event.state.page as Page);
        if (event.state.memberId) setSelectedMemberId(event.state.memberId);
      } else {
        setActivePage(getPageFromLocation());
      }
      const p = window.location.pathname.replace(/\/+$/, '');
      setSelectedBlogSlug(p.startsWith('/blog/') ? p.slice('/blog/'.length) : undefined);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleSelectBlogPost = useCallback((slug: string | null) => {
    setSelectedBlogSlug(slug || undefined);
    setActivePage(Page.Blog);
    if (typeof window !== 'undefined') {
      const targetPath = slug ? `/blog/${slug}` : '/blog';
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ page: Page.Blog, blogSlug: slug }, '', targetPath);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleViewProfile = useCallback((memberId: string) => {
    setSelectedMemberId(memberId);
    setActivePage(Page.TeamProfile);
    if (typeof window !== 'undefined') {
      window.history.pushState({ page: Page.TeamProfile, memberId }, '', PAGE_PATHS[Page.TeamProfile]);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    const meta = PAGE_META[activePage];
    if (meta) {
      document.title = meta.title;
      const path = PAGE_PATHS[activePage] || '/';
      const canonicalUrl = `https://www.vimsenterprise.com${path === '/' ? '/' : path}`;
      const setMeta = (selector: string, attr: string, value: string) => {
        const el = document.querySelector(selector);
        if (el) el.setAttribute(attr, value);
      };
      setMeta('meta[name="description"]', 'content', meta.description);
      setMeta('link[rel="canonical"]', 'href', canonicalUrl);
      setMeta('meta[property="og:url"]', 'content', canonicalUrl);
      setMeta('meta[property="og:title"]', 'content', meta.title);
      setMeta('meta[property="og:description"]', 'content', meta.description);
      setMeta('meta[name="twitter:title"]', 'content', meta.title);
      setMeta('meta[name="twitter:description"]', 'content', meta.description);
    }
  }, [activePage]);

  const renderPage = () => {
    switch (activePage) {
      case Page.Home:
        return (
          <HomePage
            onNavigate={handleNavigate}
            onOpenBooking={handleOpenBooking}
            onViewLeader={handleViewProfile}
          />
        );
      case Page.VoiceAgents:
        return <VoiceAgentsPage onOpenBooking={handleOpenBooking} />;
      case Page.WebsiteCreation:
        return <WebsiteCreationPage onOpenBooking={handleOpenBooking} />;
      case Page.AIAutomation:
        return <AiAutomationPage onOpenBooking={handleOpenBooking} />;
      case Page.HospitalManagement:
        return <HospitalManagementPage onOpenBooking={handleOpenBooking} />;
      case Page.MatlabAcademy:
        return <MatlabAcademyPage onOpenBooking={handleOpenBooking} />;
      case Page.About:
        return <AboutPage onProfileClick={handleViewProfile} onOpenBooking={handleOpenBooking} />;
      case Page.Pricing:
        return <PricingPage onOpenBooking={handleOpenBooking} />;
      case Page.Blog:
        return (
          <BlogPage
            slug={selectedBlogSlug}
            onSelectPost={handleSelectBlogPost}
            onNavigate={handleNavigate}
            onOpenBooking={handleOpenBooking}
          />
        );
      case Page.Contact:
        return <ContactPage onOpenBooking={handleOpenBooking} />;
      case Page.TeamProfile:
        return (
          <TeamProfilePage
            memberId={selectedMemberId}
            onBack={() => handleNavigate(Page.About)}
            onOpenBooking={handleOpenBooking}
          />
        );
      case Page.PrivacyPolicy:
        return <PrivacyPolicyPage onNavigate={handleNavigate} />;
      case Page.TermsOfService:
        return <TermsOfServicePage onNavigate={handleNavigate} />;
      case Page.DataDeletion:
        return <DataDeletionPage onNavigate={handleNavigate} />;
      default:
        return (
          <HomePage
            onNavigate={handleNavigate}
            onOpenBooking={handleOpenBooking}
            onViewLeader={handleViewProfile}
          />
        );
    }
  };

  return (
    <ThemeProvider>
      <div className="relative min-h-screen flex flex-col text-slate-900 dark:text-slate-100">
        <DynamicBackground />
        <CookieConsent />
        <Navbar
          activePage={activePage}
          onNavigate={handleNavigate}
          onOpenBooking={handleOpenBooking}
        />
        {activePage !== Page.Home ? <ScrollProgressBar activePage={activePage} /> : null}

        <main className={`flex-grow relative z-10 ${PLUM_PAGES.includes(activePage) ? '' : 'pt-20'}`}>
          <Suspense fallback={<div className="min-h-screen" />}>{renderPage()}</Suspense>
        </main>

        {activePage !== Page.Home ? <CtaSection onOpenBooking={handleOpenBooking} /> : null}
        <Footer onNavigate={handleNavigate} onOpenBooking={handleOpenBooking} />

        <BookingModal
          isOpen={bookingOpen}
          onClose={() => setBookingOpen(false)}
          defaultTopic={bookingTopic}
        />
        <VimsChatbot onNavigate={handleNavigate} onOpenBooking={handleOpenBooking} />
      </div>
    </ThemeProvider>
  );
};

export default App;
