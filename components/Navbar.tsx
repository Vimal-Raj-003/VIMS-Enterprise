import React, { useState, useEffect, useRef } from 'react';
import { Page } from '../types';
import { CLINICS_URL, CORE_PILLARS, GROUP_PLATFORMS } from '../constants';
import {
  Menu,
  X,
  ChevronDown,
  Sun,
  Moon,
  Calendar,
  ArrowUpRight,
  ExternalLink,
} from 'lucide-react';
import ServiceGlyph from './ServiceGlyph';
import { useTheme } from '../contexts/ThemeContext';
import { motion, AnimatePresence } from 'motion/react';

export const PLUM_PAGES = [Page.Home, Page.About, Page.Contact];

interface NavbarProps {
  activePage: Page;
  onNavigate: (page: Page) => void;
  onOpenBooking: (topic?: string) => void;
}

const PILLAR_SHORT_TAGS: Record<Page, string> = {
  [Page.Home]: '',
  [Page.VoiceAgents]: '24/7 Multilingual Voice · Jill-Jill',
  [Page.WebsiteCreation]: 'Custom Websites & Stores',
  [Page.AIAutomation]: 'CRM & WhatsApp Workflows',
  [Page.HospitalManagement]: '40+ Modules · MediCore OS',
  [Page.MatlabAcademy]: 'Embedded Skills & FDE Cohort',
  [Page.About]: '',
  [Page.Pricing]: '',
  [Page.Blog]: '',
  [Page.Contact]: '',
  [Page.TeamProfile]: '',
  [Page.PrivacyPolicy]: '',
  [Page.TermsOfService]: '',
  [Page.DataDeletion]: '',
};

const Navbar: React.FC<NavbarProps> = ({ activePage, onNavigate, onOpenBooking }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isSolutionsOpen, setIsSolutionsOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const { theme, toggleTheme } = useTheme();

  const solutionsRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 12);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (!solutionsRef.current?.contains(e.target as Node)) {
        setIsSolutionsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLinkClick = (page: Page) => {
    onNavigate(page);
    setIsOpen(false);
    setIsSolutionsOpen(false);
  };

  // Over a plum opening the bar is clear until the visitor scrolls
  const clear = PLUM_PAGES.includes(activePage) && !isScrolled && !isOpen;

  const isPillarActive = CORE_PILLARS.some((p) => p.page === activePage);

  return (
    <header
      className="fixed inset-x-0 top-0 z-50 px-3 sm:px-6 pt-3 pointer-events-none"
    >
      <nav
        className={`pointer-events-auto mx-auto max-w-[78rem] rounded-full pl-4 pr-2 sm:pl-5 transition-[background-color,box-shadow] duration-300 ${
          clear
            ? 'bg-white/10 ring-1 ring-inset ring-white/20 backdrop-blur-md'
            : 'bg-white/90 dark:bg-[#1D1036]/90 ring-1 ring-inset ring-[#5B2F98]/10 dark:ring-white/10 backdrop-blur-xl shadow-[0_10px_30px_-12px_rgba(58,28,107,0.35)]'
        }`}
      >
        <div className="flex items-center justify-between h-[3.75rem]">
          {/* Brand Logo, Clean Single Line, Zero Subtitle */}
          <button
            type="button"
            onClick={() => handleLinkClick(Page.Home)}
            className="flex items-center gap-3 text-left group focus:outline-none shrink-0"
          >
            <img
              src="/images/brand/vims-logo.webp"
              alt="VIMS"
              className="w-9 h-9 object-contain rounded-xl border border-slate-200 dark:border-slate-700 group-hover:scale-105 transition-transform"
            />
            <span className={`text-xl sm:text-2xl font-display font-bold tracking-tight leading-none pt-1 ${
                clear ? 'text-white' : 'text-slate-900 dark:text-white'
              }`}>
              VIMS
            </span>
          </button>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center gap-1 xl:gap-1.5">
            {/* Solutions Visual Switcher */}
            <div
              ref={solutionsRef}
              className="relative"
              onMouseEnter={() => {
                if (timeoutRef.current) clearTimeout(timeoutRef.current);
                setIsSolutionsOpen(true);
              }}
              onMouseLeave={() => {
                timeoutRef.current = setTimeout(() => setIsSolutionsOpen(false), 140);
              }}
            >
              <button
                type="button"
                onClick={() => setIsSolutionsOpen(!isSolutionsOpen)}
                aria-expanded={isSolutionsOpen}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-[0.95rem] font-medium transition-colors ${
                  isPillarActive
                    ? clear ? 'text-white bg-white/15' : 'text-[#5B2F98] dark:text-violet-300 bg-violet-50 dark:bg-violet-500/10'
                    : clear ? 'text-white/90 hover:text-white' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span>Solutions</span>
                <ChevronDown
                  size={14}
                  className={`transition-transform duration-200 ${isSolutionsOpen ? 'rotate-180 text-[#5B2F98]' : ''}`}
                />
              </button>

              <AnimatePresence>
                {isSolutionsOpen ? (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.16 }}
                    className="absolute top-full left-1/2 -translate-x-1/2 mt-4 w-[540px] bg-white dark:bg-[#1D1036] border border-slate-200 dark:border-slate-800 rounded-[1.75rem] shadow-xl p-3.5 z-50"
                  >
                    <div className="grid grid-cols-2 gap-2">
                      {CORE_PILLARS.map((pillar) => (
                        <button
                          key={pillar.page}
                          type="button"
                          onClick={() => handleLinkClick(pillar.page)}
                          className={`group flex items-center gap-3 text-left p-2.5 rounded-xl transition-all ${
                            activePage === pillar.page
                              ? 'bg-violet-50 dark:bg-violet-500/15'
                              : 'hover:bg-[#F3EFF9] dark:hover:bg-white/5'
                          }`}
                        >
                          <ServiceGlyph page={pillar.page} />
                          <div className="min-w-0 flex-1">
                            <span className="block text-sm font-display font-bold text-slate-900 dark:text-white truncate group-hover:text-[#5B2F98] transition-colors">
                              {pillar.shortTitle}
                            </span>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                              {PILLAR_SHORT_TAGS[pillar.page]}
                            </p>
                          </div>
                        </button>
                      ))}

                      <button
                        type="button"
                        onClick={() => {
                          setIsSolutionsOpen(false);
                          onOpenBooking('Custom B2B Strategy');
                        }}
                        className="group flex items-center justify-between p-3 rounded-xl bg-[#5B2F98] hover:bg-[#4A2480] text-left text-white transition-all"
                      >
                        <div>
                          <div className="text-xs font-display font-bold">Book Free 15-Min Audit</div>
                          <div className="text-[11px] text-violet-100 mt-0.5">Free 15-Min Audit</div>
                        </div>
                        <ArrowUpRight size={16} className="shrink-0" />
                      </button>
                    </div>

                    <div className="mt-2.5 pt-2.5 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between px-2 text-[11px]">
                      <span className=" text-slate-400">VIMS Group</span>
                      <div className="flex items-center gap-5">
                        <a
                          href={GROUP_PLATFORMS.jilljill.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-200 hover:text-[#5B2F98]"
                        >
                          <span>Jill-Jill Voice</span>
                          <ExternalLink size={11} />
                        </a>
                        <a
                          href={GROUP_PLATFORMS.embskills.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-200 hover:text-[#5B2F98]"
                        >
                          <span>Embedded Skills</span>
                          <ExternalLink size={11} />
                        </a>
                      </div>
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>

            <a
              href={CLINICS_URL}
              className={`px-4 py-2 rounded-full text-[0.95rem] font-medium whitespace-nowrap transition-colors ${
                clear ? 'text-white/90 hover:text-white' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Dental &amp; Med Spa
            </a>

            {[
              { page: Page.Pricing, label: 'Pricing' },
              { page: Page.Blog, label: 'Blog' },
              { page: Page.About, label: 'About' },
              { page: Page.Contact, label: 'Contact' },
            ].map((item) => {
              const isAct =
                activePage === item.page || (item.page === Page.About && activePage === Page.TeamProfile);
              return (
                <button
                  key={item.page}
                  type="button"
                  onClick={() => handleLinkClick(item.page)}
                  className={`px-4 py-2 rounded-full text-[0.95rem] font-medium transition-colors ${
                    isAct
                      ? clear ? 'text-white bg-white/15' : 'text-[#5B2F98] dark:text-violet-300 bg-violet-50 dark:bg-violet-500/10'
                      : clear ? 'text-white/90 hover:text-white' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Right Controls */}
          <div className="hidden lg:flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className={`p-2.5 rounded-full transition-colors ${
                clear ? 'text-white hover:bg-white/15' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
            </button>

            <button
              type="button"
              onClick={() => onOpenBooking()}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold transition-all ${
                clear ? 'bg-white text-[#3A1C6B] hover:bg-[#D8EFFC]' : 'bg-[#5B2F98] hover:bg-[#4A2480] text-white'
              }`}
            >
              <Calendar size={14} />
              <span>Free 15-Min Audit</span>
            </button>
          </div>

          {/* Mobile Controls */}
          <div className="lg:hidden flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className={`p-2.5 rounded-full transition-colors ${
                clear ? 'text-white hover:bg-white/15' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {theme === 'light' ? <Moon size={19} /> : <Sun size={19} />}
            </button>
            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              aria-label="Toggle navigation menu"
              className={`p-2.5 rounded-full transition-colors ${
                clear ? 'text-white hover:bg-white/15' : 'text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {isOpen ? <X size={23} /> : <Menu size={23} />}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {isOpen ? (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="pointer-events-auto lg:hidden mt-2 rounded-[1.75rem] bg-white dark:bg-[#1D1036] shadow-xl ring-1 ring-inset ring-[#5B2F98]/10 dark:ring-white/10 overflow-hidden"
          >
            <div className="px-4 py-4 space-y-1 max-h-[82vh] overflow-y-auto">
              <button
                type="button"
                onClick={() => handleLinkClick(Page.Home)}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-semibold ${
                  activePage === Page.Home ? 'bg-violet-50 dark:bg-violet-500/15 text-[#5B2F98]' : 'text-slate-700 dark:text-slate-200'
                }`}
              >
                Home
              </button>

              <div className="pt-2 pb-1 px-3.5 text-sm text-slate-400">
                Solutions
              </div>

              {CORE_PILLARS.map((pillar) => (
                <button
                  key={pillar.page}
                  type="button"
                  onClick={() => handleLinkClick(pillar.page)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl flex items-center justify-between ${
                    activePage === pillar.page
                      ? 'bg-violet-50 dark:bg-violet-500/15 text-[#5B2F98] font-semibold'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="text-sm">{pillar.shortTitle}</span>
                  <span className="text-[11px] text-slate-400">{pillar.badge}</span>
                </button>
              ))}

              <a
                href={CLINICS_URL}
                className="w-full px-3.5 py-2.5 rounded-xl flex items-center justify-between text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <span className="text-sm">Dental &amp; Med Spa</span>
                <span className="text-[11px] text-slate-400">US clinics</span>
              </a>

              <div className="border-t border-slate-200 dark:border-slate-800 pt-2 mt-2 space-y-1">
                <button
                  type="button"
                  onClick={() => handleLinkClick(Page.Pricing)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                    activePage === Page.Pricing ? 'bg-violet-50 dark:bg-violet-500/15 text-[#5B2F98]' : 'text-slate-700 dark:text-slate-200'
                  }`}
                >
                  Pricing
                </button>
                <button
                  type="button"
                  onClick={() => handleLinkClick(Page.About)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                    activePage === Page.About ? 'bg-violet-50 dark:bg-violet-500/15 text-[#5B2F98]' : 'text-slate-700 dark:text-slate-200'
                  }`}
                >
                  About
                </button>
                <button
                  type="button"
                  onClick={() => handleLinkClick(Page.Contact)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                    activePage === Page.Contact ? 'bg-violet-50 dark:bg-violet-500/15 text-[#5B2F98]' : 'text-slate-700 dark:text-slate-200'
                  }`}
                >
                  Contact
                </button>
              </div>

              <div className="pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onOpenBooking();
                  }}
                  className="w-full py-3 rounded-full bg-[#5B2F98] hover:bg-[#4A2480] text-white text-sm font-semibold flex items-center justify-center gap-2"
                >
                  <Calendar size={16} />
                  <span>Free 15-Min Audit</span>
                </button>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
};

export default Navbar;
