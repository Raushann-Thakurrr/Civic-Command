import React, { useMemo, useState } from 'react';
import {
  Award,
  Bell,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  HelpCircle,
  History,
  LayoutDashboard,
  Send,
  User,
  Wrench,
} from 'lucide-react';
import { Complaint, PortalRole } from '../../types/civic';
import { useCivic } from '../../context/CivicContext';
import { UNITS } from '../../data/civicOptions';
import { NavItem, PortalLayout } from '../PortalLayout';
import {
  ComplaintDetailModal,
  HelpSupportView,
  NotificationsView,
  ProfileView,
} from '../SharedViews';
import { DomainLabel, PriorityText, StatusText } from '../StatusText';
import { InteractiveCityMap } from '../InteractiveCityMap';
import { DomainEvidencePreview } from '../DomainIllustration';
import { CircularProgressRing, SemiCircularGauge } from '../ProgressGauge';
import { CapturedLivePhoto, LiveCameraCapture } from '../LiveCameraCapture';
import { ProgressPhotoGallery } from '../ProgressPhotoGallery';
import { getTranslations } from '../../data/translations';
import { tr } from '../../data/i18n/translate';

export const ContractorPortal: React.FC<{
  onSwitchPortal: (role: PortalRole) => void;
  onLogout: () => void;
}> = ({ onSwitchPortal, onLogout }) => {
  const { complaints, inspections, notifications, feedback, language, submitContractorProgress } = useCivic();
  const t = getTranslations(language);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedWorkId, setSelectedWorkId] = useState<string>(
    complaints.find((c) => c.assignedContractorId)?.id || complaints[0]?.id || ''
  );
  const [modalComplaint, setModalComplaint] = useState<Complaint | null>(null);

  // Daily progress form state
  const [addedValue, setAddedValue] = useState<number>(15);
  const [unit, setUnit] = useState<string>('Metres');
  const [remarks, setRemarks] = useState('');
  const [livePhotos, setLivePhotos] = useState<CapturedLivePhoto[]>([]);

  // History filters
  const [timeframeFilter, setTimeframeFilter] = useState('Last 3 Months');
  const [statusFilter, setStatusFilter] = useState('All Works');

  const assignedWorks = useMemo(
    () => complaints.filter((c) => Boolean(c.assignedContractorId)),
    [complaints]
  );

  const activeWork = assignedWorks.find((c) => c.id === selectedWorkId) || assignedWorks[0];

  const inProgressCount = assignedWorks.filter((c) => c.status === 'In Progress' || c.status === 'Assigned').length;
  const pendingUpdateCount = assignedWorks.filter((c) => c.status === 'Assigned' || c.status === 'Disputed').length;
  const completedCount = assignedWorks.filter((c) => c.status === 'Resolved').length;

  const unread = notifications.filter((n) => n.targetRoles.includes('contractor') && !n.read).length;

  const previewNextCompleted = activeWork
    ? Math.min(activeWork.targetValue, activeWork.completedValue + Math.max(0, addedValue))
    : 0;
  const previewNextPercent = activeWork
    ? Math.min(100, Math.round((previewNextCompleted / Math.max(1, activeWork.targetValue)) * 100))
    : 0;

  const filteredHistory = useMemo(() => {
    return assignedWorks.filter((c) => {
      if (statusFilter === 'All Works') return true;
      if (statusFilter === 'Completed') return c.status === 'Resolved';
      return c.status !== 'Resolved';
    });
  }, [assignedWorks, statusFilter]);

  const handleProgressSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWork || addedValue <= 0) return;
    submitContractorProgress(
      activeWork.id,
      addedValue,
      unit,
      remarks,
      livePhotos.length > 0
        ? livePhotos.map((p, i) => `Live work photo #${i + 1} (${p.timestamp})`)
        : ['Progress logged without photo'],
      livePhotos[0]?.dataUrl,
      livePhotos.length > 0,
      livePhotos.map((p) => p.dataUrl),
      livePhotos.map((p) => p.locationLabel)
    );
    setRemarks('');
    setLivePhotos([]);
    setAddedValue(10);
  };

  // Performance score: blend AI audit scores when available with operational metrics
  const aiAuditedWorks = assignedWorks.filter((c) => Boolean(c.aiAssessment));
  const aiAvgPerf = aiAuditedWorks.length
    ? Math.round(
        aiAuditedWorks.reduce((s, c) => s + (c.aiAssessment?.performanceScore || 0), 0) /
          aiAuditedWorks.length
      )
    : null;

  // Performance score derived from shared records
  const avgFeedback = feedback.length
    ? feedback.reduce((s, f) => s + f.rating, 0) / feedback.length
    : 4.5;
  const timelyScore = Math.min(30, 22 + completedCount * 4);
  const qualityScore = Math.min(30, 24 + (completedCount > 0 ? 4 : 0));
  const dailyUpdateScore = 15;
  const verificationScore = Math.max(8, 15 - assignedWorks.filter((c) => c.status === 'Disputed').length * 3);
  const citizenScore = Math.round((avgFeedback / 5) * 10);
  const totalScore = Math.min(100, timelyScore + qualityScore + dailyUpdateScore + verificationScore + citizenScore);

  const navItems: NavItem[] = [
    { id: 'dashboard', label: t.dashboard, icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'assigned', label: tr('Assigned Works', language), icon: <Wrench className="w-4 h-4" />, badgeCount: assignedWorks.length },
    { id: 'progress', label: tr('Daily Progress', language), icon: <CalendarClock className="w-4 h-4" /> },
    { id: 'history', label: tr('Work History', language), icon: <History className="w-4 h-4" /> },
    { id: 'performance', label: tr('Performance Overview', language), icon: <Award className="w-4 h-4" /> },
    { id: 'notifications', label: t.notifications, icon: <Bell className="w-4 h-4" />, badgeCount: unread },
    { id: 'help', label: t.helpSupport, icon: <HelpCircle className="w-4 h-4" /> },
    { id: 'profile', label: t.myProfile, icon: <User className="w-4 h-4" /> },
  ];

  return (
    <PortalLayout
      role="contractor"
      roleLabel="Contractor Portal"
      roleTagBg="bg-amber-400/25 text-amber-200"
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onSwitchPortal={onSwitchPortal}
      onLogout={onLogout}
    >
      {/* 1. Dashboard */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">{tr('Contractor Dashboard', language)}</h1>
              <p className="text-sm text-slate-600 mt-0.5">
                {tr('Check your assigned works and upload daily progress photos', language)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('progress')}
              className="px-5 py-2.5 rounded-lg bg-[#1D63ED] text-white text-sm font-semibold hover:bg-blue-700"
            >
              {tr('+ Submit Daily Progress', language)}
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: tr('Assigned Works', language), val: assignedWorks.length, bg: 'bg-blue-50 border-blue-100', iconBg: 'bg-[#1D63ED] text-white', icon: <ClipboardList className="w-5 h-5" /> },
              { label: tr('In Progress', language), val: inProgressCount, bg: 'bg-emerald-50 border-emerald-100', iconBg: 'bg-emerald-600 text-white', icon: <Wrench className="w-5 h-5" /> },
              { label: tr('Pending Update', language), val: pendingUpdateCount, bg: 'bg-amber-50 border-amber-100', iconBg: 'bg-amber-500 text-white', icon: <Clock className="w-5 h-5" /> },
              { label: tr('Completed', language), val: completedCount, bg: 'bg-violet-50 border-violet-100', iconBg: 'bg-violet-600 text-white', icon: <CheckCircle2 className="w-5 h-5" /> },
            ].map((k) => (
              <div key={k.label} className={`rounded-2xl border p-5 flex items-center gap-4 ${k.bg}`}>
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${k.iconBg}`}>
                  {k.icon}
                </div>
                <div>
                  <div className="font-mono font-bold text-2xl text-slate-900 tabular-nums leading-none">{k.val}</div>
                  <div className="text-xs font-medium text-slate-600 mt-1">{k.label}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <h2 className="text-base font-bold text-slate-900">{tr('Active Work Map', language)}</h2>
              <InteractiveCityMap
                complaints={assignedWorks}
                selectedId={activeWork?.id}
                onSelectComplaint={(c) => {
                  setSelectedWorkId(c.id);
                  setActiveTab('assigned');
                }}
                heightClass="h-[290px]"
                compact
              />
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">{tr('Upcoming Deadlines', language)}</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('assigned')}
                  className="text-xs font-semibold text-[#1D63ED] hover:underline"
                >
                  {tr('View All →', language)}
                </button>
              </div>
              <div className="space-y-3">
                {assignedWorks
                  .filter((c) => c.status !== 'Resolved')
                  .slice(0, 4)
                  .map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setSelectedWorkId(c.id);
                        setActiveTab('assigned');
                      }}
                      className="w-full text-left p-3 rounded-xl bg-slate-50 border border-slate-100 hover:border-blue-200 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-slate-700">#{c.id}</span>
                        <PriorityText priority={c.priority} />
                      </div>
                      <div className="text-sm font-semibold text-slate-900 mt-1 truncate">{c.title}</div>
                      <div className="text-xs text-slate-500 font-mono mt-0.5">
                        {tr('Deadline:', language)} {c.deadline || tr('Pending', language)} · {c.progressPercent}%
                      </div>
                    </button>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. Assigned Work / Work Details */}
      {activeTab === 'assigned' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{tr('Work Details', language)}</h1>
              <p className="text-sm text-slate-600 mt-0.5">
                {tr('Inspect complete scope, instructions, and live measurements', language)}
              </p>
            </div>
            <select
              value={activeWork?.id || ''}
              onChange={(e) => setSelectedWorkId(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium max-w-sm"
            >
              {assignedWorks.map((c) => (
                <option key={c.id} value={c.id}>
                  #{c.id} — {c.title} ({c.progressPercent}%)
                </option>
              ))}
            </select>
          </div>

          {activeWork && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
              <div className="flex flex-col md:flex-row gap-5 items-start">
                <div className="w-full md:w-56 shrink-0">
                  <DomainEvidencePreview
                    domain={activeWork.domain}
                    imageUrl={activeWork.evidenceDataUrls[0]}
                    caption={tr(activeWork.subType, language)}
                    className="w-full h-36"
                  />
                </div>
                <div className="flex-1 space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-slate-800">#{activeWork.id}</span>
                      <span>·</span>
                      <DomainLabel domain={activeWork.domain} />
                    </div>
                    <StatusText status={activeWork.status} />
                  </div>
                  <h2 className="text-xl font-bold text-slate-900">{activeWork.title}</h2>
                  <p className="text-sm text-slate-600">{activeWork.description}</p>
                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-500 pt-1">
                    <span>{tr('Location:', language)} <strong className="text-slate-700">{activeWork.location.address}</strong></span>
                    <span>{tr('Assigned:', language)} <strong className="font-mono text-slate-700">{activeWork.assignedDate || '—'}</strong></span>
                    <span>{tr('Deadline:', language)} <strong className="font-mono text-slate-700">{activeWork.deadline || '—'}</strong></span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 border-t border-slate-100 pt-5">
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-slate-900">{tr('Work Instructions', language)}</h3>
                  <ul className="space-y-2 text-sm text-slate-700">
                    {(activeWork.workInstructions || [activeWork.workScope || 'Execute assigned repair scope']).map(
                      (ins, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                          <span>{ins}</span>
                        </li>
                      )
                    )}
                  </ul>
                  <div className="pt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setUnit(activeWork.unit);
                        setActiveTab('progress');
                      }}
                      className="px-4 py-2 rounded-lg bg-[#1D63ED] text-white text-xs font-semibold hover:bg-blue-700"
                    >
                      {tr('Update Daily Progress', language)}
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalComplaint(activeWork)}
                      className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50"
                    >
                      {tr('Open Full Timeline', language)}
                    </button>
                  </div>
                </div>

                <div className="bg-slate-50 rounded-xl border border-slate-200 p-5 flex items-center justify-center gap-6">
                  <CircularProgressRing percent={activeWork.progressPercent} size={126} strokeWidth={12} />
                  <div className="space-y-3">
                    <div>
                      <div className="text-xs text-slate-500">{tr('Completed', language)}</div>
                      <div className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                        {activeWork.completedValue} {tr(activeWork.unit, language)}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">{tr('Remaining', language)}</div>
                      <div className="font-mono text-lg font-bold text-slate-500 tabular-nums">
                        {Math.max(0, activeWork.targetValue - activeWork.completedValue)} {tr(activeWork.unit, language)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="border-t border-slate-100 pt-5">
                <ProgressPhotoGallery
                  complaint={activeWork}
                  inspections={inspections}
                  title="Daily Work Progress Photos"
                  showComparison
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. Daily Progress Update */}
      {activeTab === 'progress' && activeWork && (
        <form onSubmit={handleProgressSubmit} className="max-w-3xl bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{tr('Daily Progress Update', language)}</h1>
            <p className="text-sm text-slate-600 mt-0.5">
              {tr('Updates you save here show up right away for citizens and the municipality', language)}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">{tr('Work Details', language)}</label>
                <select
                  value={activeWork.id}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelectedWorkId(id);
                    const comp = assignedWorks.find((x) => x.id === id);
                    if (comp) setUnit(comp.unit);
                  }}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm bg-white"
                >
                  {assignedWorks.map((c) => (
                    <option key={c.id} value={c.id}>
                      #{c.id} — {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">{tr("Today's Progress *", language)}</label>
                  <input
                    type="number"
                    min={1}
                    max={activeWork.targetValue}
                    value={addedValue}
                    onChange={(e) => setAddedValue(Number(e.target.value) || 0)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">{tr('Unit', language)}</label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm bg-white"
                  >
                    {UNITS.map((u) => (
                      <option key={u} value={u}>{tr(u, language)}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">{tr('Projected Completed', language)}</span>
                  <span className="font-mono font-bold text-slate-900 tabular-nums">
                    {previewNextCompleted} / {activeWork.targetValue} {tr(unit, language)}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">{tr('Remaining', language)}</span>
                  <span className="font-mono font-semibold text-slate-600 tabular-nums">
                    {Math.max(0, activeWork.targetValue - previewNextCompleted)} {tr(unit, language)}
                  </span>
                </div>
                <div className="pt-1">
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span>{tr('Overall Progress', language)}</span>
                    <span className="font-mono text-[#1D63ED]">{previewNextPercent}%</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className="h-full bg-[#1D63ED] rounded-full transition-all duration-200"
                      style={{ width: `${previewNextPercent}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {tr('Live Progress Photo (Gallery Disabled)', language)}
                </label>
                <LiveCameraCapture
                  contextLabel={`Work #${activeWork.id}`}
                  locationLabel={activeWork.location.address}
                  maxPhotos={2}
                  photos={livePhotos}
                  onAddPhoto={(p) => setLivePhotos((prev) => [...prev, p].slice(0, 2))}
                  onRemovePhoto={(idx) => setLivePhotos((prev) => prev.filter((_, i) => i !== idx))}
                  buttonText={tr('Take Live Work Photo', language)}
                  noteText={tr('Gallery upload is turned off. Take a live photo with date, time, and location.', language)}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">{tr('Remarks (Optional)', language)}</label>
                <textarea
                  rows={3}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder={tr('Describe work executed today, materials used, or next step...', language)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#1D63ED] text-white text-sm font-semibold hover:bg-blue-700"
              >
                <Send className="w-4 h-4" />
                {tr('Submit Update', language)}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* 4. Work History */}
      {activeTab === 'history' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{tr('Work History', language)}</h1>
              <p className="text-sm text-slate-600 mt-0.5">
                {tr('Review past assignments and completion percentages', language)}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <select
                value={timeframeFilter}
                onChange={(e) => setTimeframeFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
              >
                <option value="Last 3 Months">{tr('Last 3 Months', language)}</option>
                <option value="Last 6 Months">{tr('Last 6 Months', language)}</option>
                <option value="All Time">{tr('All Time', language)}</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
              >
                <option value="All Works">{tr('All Works', language)}</option>
                <option value="In Progress">{tr('In Progress', language)}</option>
                <option value="Completed">{tr('Completed', language)}</option>
              </select>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[700px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">{tr('ID', language)}</th>
                  <th className="px-4 py-3">{tr('Work Type', language)}</th>
                  <th className="px-4 py-3">{tr('Location', language)}</th>
                  <th className="px-4 py-3">{tr('Assigned Date', language)}</th>
                  <th className="px-4 py-3">{tr('Status', language)}</th>
                  <th className="px-4 py-3">{tr('Progress', language)}</th>
                  <th className="px-4 py-3 text-right">{tr('Action', language)}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredHistory.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs font-semibold">#{c.id}</td>
                    <td className="px-4 py-3"><DomainLabel domain={c.domain} /></td>
                    <td className="px-4 py-3 text-xs text-slate-700">{c.location.address}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">{c.assignedDate || '—'}</td>
                    <td className="px-4 py-3"><StatusText status={c.status} /></td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 min-w-[110px]">
                        <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                          <div className="h-full bg-[#1D63ED] rounded-full" style={{ width: `${c.progressPercent}%` }} />
                        </div>
                        <span className="font-mono text-xs font-semibold tabular-nums">{c.progressPercent}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setModalComplaint(c)}
                        className="text-xs font-semibold text-[#1D63ED] hover:underline"
                      >
                        {tr('View', language)}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. Performance Overview */}
      {activeTab === 'performance' && (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{tr('Performance Overview', language)}</h1>
            <p className="text-sm text-slate-600 mt-0.5">
              {tr('Calculated dynamically from verified inspections, daily updates, and citizen ratings', language)}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <div className="flex flex-col items-center">
              <SemiCircularGauge
                score={aiAvgPerf ?? totalScore}
                caption={
                  (aiAvgPerf ?? totalScore) >= 85
                    ? tr('Good Performance', language)
                    : (aiAvgPerf ?? totalScore) >= 70
                      ? tr('Satisfactory', language)
                      : tr('Needs Improvement', language)
                }
              />
              <p className="text-xs text-slate-500 mt-4 text-center max-w-xs">
                {tr('Score updates automatically after inspection and photo progress checks.', language)}
              </p>
            </div>

            <div className="space-y-4">
              <h2 className="text-base font-bold text-slate-900">{tr('Performance Breakdown', language)}</h2>
              {[
                { label: tr('Timely Completion', language), val: timelyScore, max: 30, color: 'bg-emerald-600' },
                { label: tr('Work Quality', language), val: qualityScore, max: 30, color: 'bg-[#1D63ED]' },
                { label: tr('Daily Updates', language), val: dailyUpdateScore, max: 15, color: 'bg-emerald-500' },
                { label: tr('Verification Pass Rate', language), val: verificationScore, max: 15, color: 'bg-sky-600' },
                { label: tr('Citizen Feedback', language), val: citizenScore, max: 10, color: 'bg-amber-500' },
              ].map((row) => (
                <div key={row.label} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-slate-700">{row.label}</span>
                    <span className="font-mono font-semibold text-slate-800 tabular-nums">
                      {row.val}/{row.max}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                    <div className={`h-full rounded-full ${row.color}`} style={{ width: `${(row.val / row.max) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'notifications' && <NotificationsView role="contractor" />}
      {activeTab === 'help' && <HelpSupportView />}
      {activeTab === 'profile' && <ProfileView role="contractor" />}

      <ComplaintDetailModal complaint={modalComplaint} onClose={() => setModalComplaint(null)} />
    </PortalLayout>
  );
};
