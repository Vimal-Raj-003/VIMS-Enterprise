import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  ShieldCheck,
  User,
} from 'lucide-react';
import { BLOG_POSTS, getBlogPostBySlug } from '../data/blogPosts';
import { BlogPost, Page } from '../types';

interface BlogPageProps {
  slug?: string;
  onSelectPost: (slug: string | null) => void;
  onNavigate: (page: Page) => void;
  onOpenBooking: (topic?: string) => void;
}

const CATEGORIES: Array<'All' | BlogPost['category']> = [
  'All',
  'Cybersecurity',
  'SaaS & App Security',
  'Payment Security',
  'IoT & Healthcare',
];

const PATH_TO_PAGE: Record<string, Page> = {
  '/website-creation': Page.WebsiteCreation,
  '/pricing': Page.Pricing,
  '/ai-voice-agents': Page.VoiceAgents,
  '/ai-automation': Page.AIAutomation,
  '/hms-ecosystem': Page.HospitalManagement,
  '/matlab-fde-academy': Page.MatlabAcademy,
  '/about': Page.About,
  '/contact': Page.Contact,
};

const BlogPage: React.FC<BlogPageProps> = ({
  slug,
  onSelectPost,
  onNavigate,
  onOpenBooking,
}) => {
  const [activeCategory, setActiveCategory] = useState<'All' | BlogPost['category']>('All');
  const post = useMemo(() => (slug ? getBlogPostBySlug(slug) : undefined), [slug]);

  // Dynamic per-article SEO meta tags + Article & BreadcrumbList JSON-LD
  useEffect(() => {
    if (!post) return;
    const canonical = `https://www.vimsenterprise.com/blog/${post.slug}`;
    const fullImage = `https://www.vimsenterprise.com${post.coverImage}`;
    document.title = `${post.title} | VIMS Engineering Blog`;

    const setMeta = (selector: string, attr: string, value: string) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute(attr, value);
    };
    setMeta('meta[name="description"]', 'content', post.excerpt);
    setMeta('link[rel="canonical"]', 'href', canonical);
    setMeta('meta[property="og:url"]', 'content', canonical);
    setMeta('meta[property="og:title"]', 'content', post.title);
    setMeta('meta[property="og:description"]', 'content', post.excerpt);
    setMeta('meta[property="og:image"]', 'content', fullImage);
    setMeta('meta[name="twitter:title"]', 'content', post.title);
    setMeta('meta[name="twitter:description"]', 'content', post.excerpt);
    setMeta('meta[name="twitter:image"]', 'content', fullImage);

    const scriptId = 'vims-blog-article-ld';
    let ld = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!ld) {
      ld = document.createElement('script');
      ld.id = scriptId;
      ld.type = 'application/ld+json';
      document.head.appendChild(ld);
    }
    ld.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Article',
          headline: post.title,
          description: post.excerpt,
          image: fullImage,
          datePublished: post.publishedAt,
          dateModified: post.publishedAt,
          author: { '@type': 'Person', name: post.author },
          publisher: {
            '@type': 'Organization',
            name: 'VIMS',
            logo: {
              '@type': 'ImageObject',
              url: 'https://www.vimsenterprise.com/images/brand/vims-logo.webp',
            },
          },
          mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.vimsenterprise.com/' },
            { '@type': 'ListItem', position: 2, name: 'Blog', item: 'https://www.vimsenterprise.com/blog' },
            { '@type': 'ListItem', position: 3, name: post.title, item: canonical },
          ],
        },
      ],
    });

    return () => {
      const existing = document.getElementById(scriptId);
      if (existing) existing.remove();
    };
  }, [post]);

  const handleSmartLink = (e: React.MouseEvent<HTMLAnchorElement>, href: string, external?: boolean) => {
    if (external || href.startsWith('http') || href.startsWith('/clinics')) return;
    const targetPage = PATH_TO_PAGE[href];
    if (targetPage) {
      e.preventDefault();
      onNavigate(targetPage);
    }
  };

  if (post) {
    const related = post.relatedSlugs
      .map((s) => getBlogPostBySlug(s))
      .filter((p): p is BlogPost => Boolean(p));

    return (
      <article className="min-h-screen bg-white dark:bg-[#130926] pt-28 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400 mb-6">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate(Page.Home);
              }}
              className="hover:text-[#5B2F98] dark:hover:text-violet-300"
            >
              Home
            </a>
            <span>/</span>
            <a
              href="/blog"
              onClick={(e) => {
                e.preventDefault();
                onSelectPost(null);
              }}
              className="hover:text-[#5B2F98] dark:hover:text-violet-300"
            >
              Blog
            </a>
            <span>/</span>
            <span className="text-slate-800 dark:text-slate-200 truncate max-w-[260px] sm:max-w-md">
              {post.category}
            </span>
          </nav>

          {/* Back button */}
          <button
            type="button"
            onClick={() => onSelectPost(null)}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5B2F98] dark:text-violet-300 hover:underline mb-5"
          >
            <ArrowLeft size={15} />
            <span>Back to all articles</span>
          </button>

          {/* Header */}
          <header className="space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#F3EFF9] dark:bg-violet-500/15 text-[#5B2F98] dark:text-violet-300 border border-[#5B2F98]/15">
              <ShieldCheck size={13} />
              {post.category}
            </span>

            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-display font-bold tracking-tight text-slate-900 dark:text-white leading-[1.16]">
              {post.title}
            </h1>

            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
              {post.excerpt}
            </p>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200">
                <User size={14} className="text-[#5B2F98] dark:text-violet-300" />
                {post.author} ({post.authorRole})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar size={14} />
                {post.publishedAt}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock size={14} />
                {post.readTime}
              </span>
            </div>
          </header>

          {/* Cover Image */}
          <figure className="mt-8 mb-10">
            <img
              src={post.coverImage}
              alt={post.coverAlt}
              className="w-full aspect-[16/9] object-cover rounded-2xl border border-slate-200 dark:border-slate-700 shadow-lg"
            />
          </figure>

          {/* Key Takeaways Box */}
          <div className="rounded-2xl bg-[#F6F3FC] dark:bg-[#1D1036] border border-[#5B2F98]/20 dark:border-violet-500/25 p-6 mb-10">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#5B2F98] dark:text-violet-300 mb-3">
              Key Takeaways
            </h2>
            <ul className="space-y-2.5 text-sm sm:text-[15px] text-slate-800 dark:text-slate-200 leading-relaxed">
              {post.takeaways.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 size={17} className="text-[#1F6FAE] dark:text-sky-400 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Storyboard Sections */}
          <div className="space-y-9 text-slate-700 dark:text-slate-300 text-base sm:text-[17px] leading-[1.75]">
            {post.sections.map((sec) => (
              <section key={sec.heading} className="space-y-4">
                <h2 className="text-xl sm:text-2xl font-display font-bold text-slate-900 dark:text-white tracking-tight">
                  {sec.heading}
                </h2>
                {sec.paragraphs.map((p) => (
                  <p key={p}>{p}</p>
                ))}
                {sec.callout && (
                  <div className="rounded-xl border-l-4 border-[#5B2F98] bg-slate-50 dark:bg-slate-900/70 px-5 py-4 text-sm sm:text-[15px] font-medium text-slate-800 dark:text-slate-100">
                    {sec.callout}
                  </div>
                )}
              </section>
            ))}
          </div>

          {/* Production Checklist */}
          <section className="mt-12 rounded-2xl bg-slate-900 dark:bg-[#1D1036] text-white p-6 sm:p-8 border border-slate-800 dark:border-violet-500/25">
            <h2 className="text-xl font-display font-bold mb-4">
              Production Security &amp; Engineering Checklist
            </h2>
            <ol className="space-y-3 text-sm sm:text-[15px] text-slate-200">
              {post.checklist.map((step, idx) => (
                <li key={step} className="flex items-start gap-3">
                  <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#5B2F98] text-white text-xs font-bold shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </section>

          {/* Contextual Internal & External Backlinks */}
          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#1B0E32] p-5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
                Explore Related VIMS Solutions
              </h3>
              <ul className="space-y-2.5 text-sm">
                {post.internalLinks.map((lnk) => (
                  <li key={lnk.href}>
                    <a
                      href={lnk.href}
                      onClick={(e) => handleSmartLink(e, lnk.href, lnk.external)}
                      target={lnk.external ? '_blank' : undefined}
                      rel={lnk.external ? 'noopener noreferrer' : undefined}
                      className="inline-flex items-center gap-1.5 font-semibold text-[#5B2F98] dark:text-violet-300 hover:underline"
                    >
                      <span>{lnk.label}</span>
                      {lnk.external ? <ExternalLink size={13} /> : <ArrowRight size={13} />}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#1B0E32] p-5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
                Industry Standards &amp; References
              </h3>
              <ul className="space-y-2.5 text-sm">
                {post.externalRefs.map((ref) => (
                  <li key={ref.href}>
                    <a
                      href={ref.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300 hover:text-[#5B2F98] dark:hover:text-violet-300 hover:underline"
                    >
                      <span>{ref.label}</span>
                      <ExternalLink size={13} />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Inline Audit CTA */}
          <div className="mt-10 rounded-2xl bg-[#5B2F98] text-white p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
            <div>
              <h3 className="text-xl font-display font-bold">
                Want us to audit your website, SaaS, or app security?
              </h3>
              <p className="text-sm text-violet-100 mt-1">
                Book a Free 15-Min Audit with our engineering team. You leave with a clear action plan.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenBooking(`Free 15-Min Security & App Audit (${post.category})`)}
              className="shrink-0 inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-[#3A1C6B] font-semibold text-sm hover:bg-[#D8EFFC] transition-colors"
            >
              <span>Book Free 15-Min Audit</span>
              <ArrowRight size={15} />
            </button>
          </div>

          {/* Related Articles */}
          {related.length > 0 && (
            <section className="mt-14 pt-10 border-t border-slate-200 dark:border-slate-800">
              <h2 className="text-xl font-display font-bold text-slate-900 dark:text-white mb-6">
                Continue Reading
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {related.map((r) => (
                  <a
                    key={r.slug}
                    href={`/blog/${r.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onSelectPost(r.slug);
                    }}
                    className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1D1036] overflow-hidden hover:border-[#5B2F98]/50 transition-all"
                  >
                    <img
                      src={r.coverImage}
                      alt={r.coverAlt}
                      loading="lazy"
                      className="w-full aspect-[16/9] object-cover border-b border-slate-200 dark:border-slate-800"
                    />
                    <div className="p-5">
                      <span className="text-xs font-bold text-[#5B2F98] dark:text-violet-300">
                        {r.category} &middot; {r.readTime}
                      </span>
                      <h3 className="mt-1.5 text-base font-display font-bold text-slate-900 dark:text-white group-hover:text-[#5B2F98] dark:group-hover:text-violet-300 transition-colors">
                        {r.title}
                      </h3>
                    </div>
                  </a>
                ))}
              </div>
            </section>
          )}
        </div>
      </article>
    );
  }

  // Blog Index (/blog)
  const filteredPosts =
    activeCategory === 'All'
      ? BLOG_POSTS
      : BLOG_POSTS.filter((p) => p.category === activeCategory);

  return (
    <div className="min-h-screen bg-white dark:bg-[#130926] pt-28 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Hero Header */}
        <div className="max-w-3xl space-y-4">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#F3EFF9] dark:bg-violet-500/15 text-[#5B2F98] dark:text-violet-300 border border-[#5B2F98]/15">
            <BookOpen size={13} />
            VIMS Engineering &amp; Security Insights
          </span>
          <h1 className="text-3xl sm:text-5xl font-display font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
            Practical Guides on Cybersecurity, SaaS, Payments &amp; App Engineering.
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
            Real production playbooks written by our engineering team covering web security, multi-tenant SaaS, payment verification, IoT hardware, and healthcare clinics.
          </p>
        </div>

        {/* Category Filter Pills */}
        <div className="mt-8 flex flex-wrap gap-2.5">
          {CATEGORIES.map((cat) => {
            const active = cat === activeCategory;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-4 py-2 rounded-full text-sm font-semibold transition-all ${
                  active
                    ? 'bg-[#5B2F98] text-white shadow-sm'
                    : 'bg-[#F3EFF9] dark:bg-[#1D1036] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-[#5B2F98]/50'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Articles Grid */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {filteredPosts.map((item) => (
            <a
              key={item.slug}
              href={`/blog/${item.slug}`}
              onClick={(e) => {
                e.preventDefault();
                onSelectPost(item.slug);
              }}
              className="group flex flex-col rounded-2xl bg-white dark:bg-[#1D1036] border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm hover:shadow-xl hover:border-[#5B2F98]/50 transition-all duration-200"
            >
              <div className="relative overflow-hidden border-b border-slate-200 dark:border-slate-800">
                <img
                  src={item.coverImage}
                  alt={item.coverAlt}
                  loading="lazy"
                  className="w-full aspect-[16/9] object-cover group-hover:scale-[1.02] transition-transform duration-300"
                />
              </div>

              <div className="p-6 flex flex-col flex-1">
                <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#5B2F98] dark:text-violet-300">
                  <span>{item.category}</span>
                  <span className="text-slate-500 dark:text-slate-400 font-medium">{item.readTime}</span>
                </div>

                <h2 className="mt-2.5 text-lg sm:text-xl font-display font-bold text-slate-900 dark:text-white leading-snug group-hover:text-[#5B2F98] dark:group-hover:text-violet-300 transition-colors">
                  {item.title}
                </h2>

                <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed flex-1">
                  {item.excerpt}
                </p>

                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-semibold">
                  <span className="text-slate-500 dark:text-slate-400">{item.author}</span>
                  <span className="inline-flex items-center gap-1 text-[#5B2F98] dark:text-violet-300">
                    Read article
                    <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                  </span>
                </div>
              </div>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
};

export default BlogPage;
