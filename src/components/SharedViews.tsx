import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Info,
  Mail,
  MapPin,
  Phone,
  PlayCircle,
  Save,
  User,
  X,
} from 'lucide-react';
import { AppLanguage, Complaint, PortalRole } from '../types/civic';
import { useCivic } from '../context/CivicContext';
import { HELP_FAQS, WARDS } from '../data/civicOptions';
import { LANGUAGE_OPTIONS } from '../data/translations';
import { tr, trFaqs } from '../data/i18n/translate';
import { DomainLabel, PriorityText, StatusText } from './StatusText';
import { DomainEvidencePreview } from './DomainIllustration';
import { CircularProgressRing } from './ProgressGauge';
import { ProgressPhotoGallery } from './ProgressPhotoGallery';

/* ---------------- Complaint Detail Modal ---------------- */
export const ComplaintDetailModal: React.FC<{
  complaint: Complaint | null;
  onClose: () => void;
  actions?: React.ReactNode;
}> = ({ complaint, onClose, actions }) => {
  const { inspections, language } = useCivic();
  if (!complaint) return null;

  const detailEntries = Object.entries(complaint.domainDetails || {}).filter(
    ([, val]) => Boolean(val && String(val).trim())
  );

  const labelize = (k: string) =>
    k
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, (s) => s.toUpperCase());

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/55 flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-start justify-between gap-4 z-10">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-mono font-semibold text-slate-800">#{complaint.id}</span>
              <span>·</span>
              <DomainLabel domain={complaint.domain} />
              <span>·</span>
              <PriorityText priority={complaint.priority} />
            </div>
            <h2 className="text-xl font-bold text-slate-900 mt-1">{complaint.title}</h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <StatusText status={complaint.status} />
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              aria-label="Close details"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Top summary grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-center">
            <div className="md:col-span-2 space-y-3">
              <p className="text-sm text-slate-700 leading-relaxed">{complaint.description}</p>
              <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {complaint.location.address} ({complaint.location.ward})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  Reported {complaint.reportedAt}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-slate-400" />
                  By {complaint.reportedBy}
                </span>
              </div>
              <div className="text-xs text-slate-500">
                {tr('Issue Type:', language)}{' '}
                <span className="font-medium text-slate-800">
                  {complaint.customIssueType || tr(complaint.subType, language)}
                </span>
                {complaint.assignedContractorName && (
                  <>
                    {' · '}{tr('Contractor:', language)}{' '}
                    <span className="font-medium text-slate-800">{complaint.assignedContractorName}</span>
                  </>
                )}
                {complaint.assignedInspectorName && (
                  <>
                    {' · '}{tr('Inspector:', language)}{' '}
                    <span className="font-medium text-slate-800">{complaint.assignedInspectorName}</span>
                  </>
                )}
                {complaint.deadline && (
                  <>
                    {' · '}{tr('Deadline:', language)}{' '}
                    <span className="font-mono font-medium text-slate-800">{complaint.deadline}</span>
                  </>
                )}
              </div>
            </div>
            <div className="flex flex-col items-center justify-center py-2 bg-slate-50 rounded-xl border border-slate-200/80">
              <CircularProgressRing percent={complaint.progressPercent} size={108} strokeWidth={10} />
              <div className="text-xs text-slate-600 mt-2 font-mono tabular-nums">
                {complaint.completedValue} / {complaint.targetValue} {complaint.unit}
              </div>
            </div>
          </div>

          {complaint.aiAssessment && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-4 text-xs space-y-1">
              <div className="font-bold text-indigo-900 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-indigo-600" />
                Photo Progress Check: {complaint.aiAssessment.estimatedProgressPercent}% done · Score{' '}
                {complaint.aiAssessment.performanceScore}% ({complaint.aiAssessment.verdict})
              </div>
              <p className="text-slate-700">{complaint.aiAssessment.summary}</p>
            </div>
          )}

          {/* Domain-specific attributes */}
          {detailEntries.length > 0 && (
            <div className="border-t border-slate-200 pt-5">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">
                {tr(complaint.domain, language)} · {tr('Form Specifications', language)}
              </h3>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
                {detailEntries.map(([k, v]) => (
                  <div key={k} className="border-b border-slate-100 pb-2">
                    <dt className="text-xs text-slate-500">{tr(labelize(k), language)}</dt>
                    <dd className="text-slate-800 font-medium mt-0.5">{tr(v, language)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {/* All Evidence & Daily Progress Photos */}
          <div className="border-t border-slate-200 pt-5">
            <ProgressPhotoGallery
              complaint={complaint}
              inspections={inspections}
              title="Evidence & Daily Progress Photos"
              showComparison
            />
          </div>

          {/* Dispute Info if active */}
          {complaint.dispute && (
            <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4 text-sm space-y-1.5">
              <div className="font-semibold text-rose-800 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                Dispute Record ({complaint.dispute.status})
              </div>
              <p className="text-slate-700">
                Contractor Claim: <strong className="font-mono">{complaint.dispute.contractorClaimPercent}%</strong>
                {' · '}Citizen Report: {complaint.dispute.citizenReportSummary}
              </p>
              {complaint.dispute.inspectorRecommendation && (
                <p className="text-xs text-slate-600">
                  Inspector Note: {complaint.dispute.inspectorRecommendation}
                </p>
              )}
            </div>
          )}

          {/* Activity Timeline with inline live photo thumbnails */}
          <div className="border-t border-slate-200 pt-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">{tr('Updates & Timeline', language)}</h3>
            <ol className="space-y-3.5">
              {complaint.updates.map((upd) => {
                const imgs =
                  upd.photoUrls && upd.photoUrls.length > 0
                    ? upd.photoUrls
                    : upd.photoDataUrl
                      ? [upd.photoDataUrl]
                      : [];
                return (
                  <li key={upd.id} className="flex items-start gap-3 text-sm pb-3 border-b border-slate-100 last:border-b-0 last:pb-0">
                    <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                        <span className="font-semibold text-slate-800">{upd.authorName}</span>
                        <span>·</span>
                        <span className="font-mono">{upd.timestamp}</span>
                        {typeof upd.percentAfter === 'number' && (
                          <span className="font-mono font-bold text-[#1D63ED] bg-blue-50 px-1.5 py-0.5 rounded">
                            {upd.percentAfter}%
                          </span>
                        )}
                        {upd.capturedLive && imgs.length > 0 && (
                          <span className="text-emerald-700 font-semibold text-[10px]">
                            ● Live Verified
                          </span>
                        )}
                      </div>
                      <p className="text-slate-700">{upd.message}</p>
                      {imgs.length > 0 ? (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {imgs.map((url, idx) => (
                            <div key={idx} className="w-28 sm:w-32">
                              <DomainEvidencePreview
                                domain={complaint.domain}
                                imageUrl={url}
                                caption={upd.photoLabels[idx] || `Live photo #${idx + 1}`}
                                className="w-full h-20"
                              />
                            </div>
                          ))}
                        </div>
                      ) : upd.photoLabels.length > 0 ? (
                        <div className="text-[11px] text-slate-500 font-medium">
                          Attached record: {upd.photoLabels.join(', ')}
                        </div>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="sticky bottom-0 bg-slate-50 border-t border-slate-200 px-6 py-3.5 flex flex-wrap items-center justify-end gap-2">
          {actions}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            {tr('Close', language)}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------------- Notifications View ---------------- */
export const NotificationsView: React.FC<{ role: PortalRole }> = ({ role }) => {
  const { notifications, markNotificationRead, markAllNotificationsRead, language } = useCivic();
  const list = notifications.filter((n) => n.targetRoles.includes(role));
  const unread = list.filter((n) => !n.read).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{tr('Notifications', language)}</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            {tr('Latest updates from your complaints', language)} ·{' '}
            <span className="tabular-nums font-medium">{unread} {tr('unread', language)}</span>
          </p>
        </div>
        {unread > 0 && (
          <button
            type="button"
            onClick={() => markAllNotificationsRead(role)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1D63ED] text-white text-sm font-medium hover:bg-blue-700 transition-colors"
          >
            <CheckCheck className="w-4 h-4" />
            {tr('Mark All as Read', language)}
          </button>
        )}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
        {list.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">{tr('No notifications yet.', language)}</div>
        ) : (
          list.map((n) => {
            const Icon =
              n.type === 'success'
                ? CheckCircle2
                : n.type === 'alert'
                  ? AlertTriangle
                  : Info;
            const iconStyle =
              n.type === 'success'
                ? 'text-emerald-600 bg-emerald-50'
                : n.type === 'alert'
                  ? 'text-rose-600 bg-rose-50'
                  : n.type === 'warning'
                    ? 'text-amber-600 bg-amber-50'
                    : 'text-blue-600 bg-blue-50';

            return (
              <div
                key={n.id}
                onClick={() => markNotificationRead(n.id)}
                className={`p-4 sm:p-5 flex items-start gap-4 cursor-pointer transition-colors hover:bg-slate-50 ${
                  !n.read ? 'bg-blue-50/35' : ''
                }`}
              >
                <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${iconStyle}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className={`text-sm ${!n.read ? 'font-semibold text-slate-900' : 'font-medium text-slate-700'}`}>
                      {n.title}
                    </div>
                    <span className="text-xs text-slate-400 font-mono whitespace-nowrap">{n.timestamp}</span>
                  </div>
                  <p className="text-sm text-slate-600 mt-0.5">{n.message}</p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

/* ---------------- Help & Support View ---------------- */
export const HelpSupportView: React.FC = () => {
  const { showToast, language } = useCivic();
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const [subject, setSubject] = useState('Complaint Status Inquiry');
  const [message, setMessage] = useState('');
  const faqs = trFaqs(language) || HELP_FAQS;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    showToast(tr('Send Support Request', language));
    setMessage('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{tr('Help & Support', language)}</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          {tr('Find quick answers or send a message if you need help', language)}
        </p>
      </div>

      {/* Quick support cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
            <HelpCircle className="w-5 h-5" />
          </div>
          <div className="font-semibold text-slate-900">{tr('Quick FAQ', language)}</div>
          <p className="text-xs text-slate-500 mt-1">{tr('Common answers on reporting and tracking', language)}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
            <Mail className="w-5 h-5" />
          </div>
          <div className="font-semibold text-slate-900">{tr('Email Helpdesk', language)}</div>
          <p className="text-xs text-slate-500 mt-1">support@civiccommand.gov</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center mb-3">
            <PlayCircle className="w-5 h-5" />
          </div>
          <div className="font-semibold text-slate-900">{tr('Guided Walkthrough', language)}</div>
          <p className="text-xs text-slate-500 mt-1">{tr('Learn how reports flow across all 4 portals', language)}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="w-10 h-10 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center mb-3">
            <Phone className="w-5 h-5" />
          </div>
          <div className="font-semibold text-slate-900">{tr('Toll-Free Helpline', language)}</div>
          <p className="text-xs font-mono font-semibold text-violet-700 mt-1">1800-123-4567 (9 AM – 6 PM)</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* FAQ Accordion */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-4">
            <BookOpen className="w-4 h-4 text-blue-600" />
            {tr('Frequently Asked Questions', language)}
          </h2>
          <div className="divide-y divide-slate-100">
            {faqs.map((item, idx) => {
              const open = openIdx === idx;
              return (
                <div key={idx} className="py-3">
                  <button
                    type="button"
                    onClick={() => setOpenIdx(open ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 text-left text-sm font-semibold text-slate-800 hover:text-blue-600"
                  >
                    <span>{item.q}</span>
                    {open ? <ChevronUp className="w-4 h-4 shrink-0" /> : <ChevronDown className="w-4 h-4 shrink-0" />}
                  </button>
                  {open && <p className="text-sm text-slate-600 mt-2 leading-relaxed">{item.a}</p>}
                </div>
              );
            })}
          </div>
        </div>

        {/* Support Form */}
        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">{tr('Contact Support', language)}</h2>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">{tr('Topic', language)}</label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="Complaint Status Inquiry">{tr('Complaint Status Inquiry', language)}</option>
              <option value="Contractor Assignment Issue">{tr('Contractor Assignment Issue', language)}</option>
              <option value="Inspection / Dispute Help">{tr('Inspection / Dispute Help', language)}</option>
              <option value="Account & Profile Update">{tr('Account & Profile Update', language)}</option>
              <option value="Technical Feedback">{tr('Technical Feedback', language)}</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">{tr('Message', language)}</label>
            <textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={tr('Describe how we can assist you...', language)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-[#1D63ED] text-white text-sm font-semibold hover:bg-blue-700 transition-colors"
          >
            {tr('Send Support Request', language)}
          </button>
        </form>
      </div>
    </div>
  );
};

/* ---------------- Profile View ---------------- */
export const ProfileView: React.FC<{ role: PortalRole }> = ({ role }) => {
  const { users, updateUserProfile, language: appLanguage, setLanguage: setAppLanguage } = useCivic();
  const user = users[role];
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone);
  const [wardOrZone, setWardOrZone] = useState(user.wardOrZone);
  const [langCode, setLangCode] = useState<AppLanguage>(appLanguage);

  const initials = name
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setAppLanguage(langCode);
    const chosen = LANGUAGE_OPTIONS.find((l) => l.code === langCode)?.englishLabel || 'English';
    updateUserProfile(role, { name, email, phone, wardOrZone, language: chosen });
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{tr('My Profile', appLanguage)}</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          {tr('Manage your account details and portal preferences', appLanguage)}
        </p>
      </div>

      <form onSubmit={handleSave} className="bg-white rounded-xl border border-slate-200 p-6 space-y-6">
        <div className="flex items-center gap-4 pb-5 border-b border-slate-100">
          <div className="w-16 h-16 rounded-full bg-[#0C2340] text-white font-display font-bold text-xl flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div>
            <div className="text-lg font-bold text-slate-900">{user.name}</div>
            <div className="text-sm text-slate-500">
              {tr(user.department, appLanguage)} · {user.email}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              {tr('Full Name / Organization', appLanguage)}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              {tr('Mobile Number', appLanguage)}
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              {tr('Email Address', appLanguage)}
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              {tr('Primary Ward / Zone', appLanguage)}
            </label>
            <select
              value={wardOrZone}
              onChange={(e) => setWardOrZone(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="All Wards (1–12)">{tr('All Wards (1–12)', appLanguage)}</option>
              <option value="Central & South Zones">{tr('Central & South Zones', appLanguage)}</option>
              {WARDS.map((w) => (
                <option key={w} value={w}>{w}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              {tr('Language Preference', appLanguage)}
            </label>
            <select
              value={langCode}
              onChange={(e) => setLangCode(e.target.value as AppLanguage)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.nativeLabel} ({opt.englishLabel})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1D63ED] text-white text-sm font-semibold hover:bg-blue-700 transition-colors"
          >
            <Save className="w-4 h-4" />
            {tr('Save Profile', appLanguage)}
          </button>
        </div>
      </form>
    </div>
  );
};
