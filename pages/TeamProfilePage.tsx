import React from 'react';
import { Linkedin, Mail, ArrowLeft, Calendar, CheckCircle2, MessageSquare, Phone, Compass } from 'lucide-react';
import { TEAM_MEMBERS } from '../constants';
import Portrait from '../components/Portrait';

interface TeamProfilePageProps {
  memberId: string;
  onBack: () => void;
  onOpenBooking: (topic?: string) => void;
}

const TeamProfilePage: React.FC<TeamProfilePageProps> = ({ memberId, onBack, onOpenBooking }) => {
  const member = TEAM_MEMBERS.find((m) => m.id === memberId) || TEAM_MEMBERS[0];
  const headlineTags = member.headline
    ? member.headline.split('|').map((item) => item.trim()).filter(Boolean)
    : [];

  return (
    <div className="bg-white dark:bg-[#130926] min-h-screen pt-12 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#5B2F98] dark:text-violet-300 hover:underline mb-8"
        >
          <ArrowLeft size={17} />
          <span>Back to About &amp; Leadership</span>
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-4 lg:sticky lg:top-28 space-y-5">
            <Portrait
              name={member.name}
              src={member.imageUrl}
              alt={member.name}
              className="w-full aspect-square rounded-2xl object-cover object-top shadow-md"
            />
            <div>
              <span className="text-sm text-[#5B2F98] dark:text-violet-300 font-semibold">
                {member.badge}
              </span>
              <h1 className="text-2xl font-display font-bold text-slate-900 dark:text-white mt-0.5">
                {member.name}
              </h1>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-0.5">{member.role}</p>
            </div>

            <div className="space-y-2.5 pt-3 border-t border-slate-200 dark:border-slate-800 empty:hidden">
              {member.email ? (
                <a
                  href={`mailto:${member.email}`}
                  className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 hover:text-[#5B2F98]"
                >
                  <Mail size={15} className="text-[#5B2F98] shrink-0" />
                  <span className="truncate">{member.email}</span>
                </a>
              ) : null}
              {member.phone ? (
                <a
                  href={`tel:${member.phone.replace(/\s+/g, '')}`}
                  className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 hover:text-[#5B2F98]"
                >
                  <Phone size={15} className="text-slate-500 shrink-0" />
                  <span>{member.phone}</span>
                </a>
              ) : null}
              {member.whatsappUrl ? (
                <a
                  href={member.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 text-xs text-[#1F6FAE] dark:text-sky-400 font-semibold hover:underline"
                >
                  <MessageSquare size={15} className="shrink-0" />
                  <span>Direct WhatsApp</span>
                </a>
              ) : null}
              {member.linkedin ? (
                <a
                  href={member.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 hover:text-[#5B2F98]"
                >
                  <Linkedin size={15} className="text-[#5B2F98] shrink-0" />
                  <span>LinkedIn Profile</span>
                </a>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() => onOpenBooking(member.email ? `Consultation with ${member.name}` : '')}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#5B2F98] hover:bg-[#4A2480] text-white text-xs font-semibold transition-all shadow-sm"
            >
              <Calendar size={14} />
              <span>{member.email ? `Schedule Call with ${member.name.split(' ')[0]}` : 'Book a Call with VIMS'}</span>
            </button>
          </div>

          <div className="lg:col-span-8 space-y-10">
            {headlineTags.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {headlineTags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-[#F3EFF9] dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700/80"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            ) : null}

            <div className="space-y-4">
              <h2 className="text-xl font-display font-bold text-slate-900 dark:text-white">Executive Overview</h2>
              {member.bioParagraphs && member.bioParagraphs.length > 0 ? (
                <div className="space-y-4">
                  {member.bioParagraphs.map((para, idx) => (
                    <p
                      key={idx}
                      className={
                        idx === 0
                          ? 'text-base sm:text-[17px] font-medium text-slate-800 dark:text-slate-100 leading-relaxed'
                          : 'text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed'
                      }
                    >
                      {para}
                    </p>
                  ))}
                </div>
              ) : (
                <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">{member.description}</p>
              )}
            </div>

            {member.experience ? (
              <>
                <hr className="border-slate-200 dark:border-slate-800" />
                <div className="space-y-3">
                  <h3 className="text-xl font-display font-bold text-slate-900 dark:text-white">
                    Track Record &amp; Impact
                  </h3>
                  <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                    {member.experience}
                  </p>
                </div>
              </>
            ) : null}

            <hr className="border-slate-200 dark:border-slate-800" />

            <div className="space-y-5">
              <h3 className="text-xl font-display font-bold text-slate-900 dark:text-white">Areas of Focus</h3>
              {member.focusAreas && member.focusAreas.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {member.focusAreas.map((area) => (
                    <div
                      key={area.title}
                      className="rounded-2xl bg-[#F3EFF9] dark:bg-[#1D1036] border border-slate-200/80 dark:border-slate-800 p-5 space-y-2"
                    >
                      <div className="flex items-start gap-2.5">
                        <CheckCircle2 size={16} className="text-[#1F6FAE] dark:text-sky-400 shrink-0 mt-0.5" />
                        <h4 className="text-sm font-display font-bold text-slate-900 dark:text-white leading-snug">
                          {area.title}
                        </h4>
                      </div>
                      <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-400 leading-relaxed pl-6">
                        {area.description}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {member.expertise.map((skill) => (
                    <div
                      key={skill}
                      className="flex items-center gap-2.5 py-2 border-b border-slate-100 dark:border-slate-800 text-sm font-medium text-slate-800 dark:text-slate-200"
                    >
                      <CheckCircle2 size={15} className="text-[#1F6FAE] dark:text-sky-400 shrink-0" />
                      <span>{skill}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {member.vision ? (
              <>
                <hr className="border-slate-200 dark:border-slate-800" />
                <div className="rounded-2xl border-l-4 border-[#5B2F98] bg-violet-50/50 dark:bg-violet-500/5 py-6 px-6 sm:px-7 space-y-2.5">
                  <div className="inline-flex items-center gap-2 text-sm text-[#5B2F98] dark:text-violet-300 font-semibold">
                    <Compass size={14} />
                    <span>Vision</span>
                  </div>
                  <p className="text-base sm:text-lg font-display font-semibold text-slate-900 dark:text-white leading-relaxed">
                    &ldquo;{member.vision}&rdquo;
                  </p>
                </div>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TeamProfilePage;
