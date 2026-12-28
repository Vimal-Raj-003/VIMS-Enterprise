import React from 'react';
import { Calendar, Mail, ArrowRight, CheckCircle2 } from 'lucide-react';
import { COMPANY_CONTACT } from '../constants';

interface CtaSectionProps {
  onOpenBooking: (topic?: string) => void;
}

const CtaSection: React.FC<CtaSectionProps> = ({ onOpenBooking }) => {
  return (
    <section className="py-16 md:py-22 px-4 sm:px-6 lg:px-8 border-t border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#130926]">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-8 space-y-4">
          <div className="text-sm text-[#5B2F98] dark:text-violet-300 font-semibold">
            Direct Engineering Consultation
          </div>

          <h2 className="text-2xl sm:text-4xl font-display font-bold text-slate-900 dark:text-white tracking-tight leading-tight">
            Ready to Discuss Your Next System With Our Team?
          </h2>

          <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base max-w-xl leading-relaxed">
            Speak directly with Founder &amp; CEO Gautham Raj M and the VIMS engineering team to map your Voice AI, Website, Automation, HMS, or Academy roadmap.
          </p>

          <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-600 dark:text-slate-400 pt-1">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 size={14} className="text-[#1F6FAE] dark:text-sky-400" /> 30-Min Google Meet
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 size={14} className="text-[#1F6FAE] dark:text-sky-400" /> Clear Scope Walkthrough
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 size={14} className="text-[#1F6FAE] dark:text-sky-400" /> Direct Executive WhatsApp
            </span>
          </div>
        </div>

        <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3">
          <button
            type="button"
            onClick={() => onOpenBooking()}
            className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-xl bg-[#5B2F98] hover:bg-[#4A2480] text-white font-semibold text-sm shadow-sm transition-all"
          >
            <Calendar size={17} />
            <span>Book a Discovery Call</span>
            <ArrowRight size={16} />
          </button>

          <a
            href={COMPANY_CONTACT.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#F3EFF9] dark:bg-slate-800 hover:bg-slate-200/70 dark:hover:bg-slate-700 text-slate-900 dark:text-white font-medium text-sm transition-all"
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="text-[#25D366] shrink-0">
              <path d="M20.52 3.48A11.82 11.82 0 0 0 12.06 0C5.49 0 .14 5.35.14 11.92c0 2.1.55 4.15 1.59 5.96L0 24l6.29-1.65a11.88 11.88 0 0 0 5.77 1.47h.01c6.57 0 11.92-5.35 11.92-11.92 0-3.18-1.24-6.17-3.47-8.42ZM12.07 21.8h-.01a9.9 9.9 0 0 1-5.05-1.38l-.36-.21-3.73.98 1-3.64-.24-.37a9.88 9.88 0 0 1-1.52-5.26c0-5.46 4.44-9.9 9.91-9.9 2.64 0 5.13 1.03 7 2.9a9.84 9.84 0 0 1 2.9 7c0 5.47-4.45 9.88-9.9 9.88Zm5.43-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.69.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35Z" />
            </svg>
            <span>WhatsApp</span>
          </a>

          <a
            href={`mailto:${COMPANY_CONTACT.email}`}
            className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-200 font-medium text-sm transition-all"
          >
            <Mail size={15} className="text-[#5B2F98] dark:text-violet-300 shrink-0" />
            <span>{COMPANY_CONTACT.email}</span>
          </a>
        </div>
      </div>
    </section>
  );
};

export default CtaSection;
