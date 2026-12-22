import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  ClipboardList,
  Clock,
  FilePlus2,
  HelpCircle,
  LayoutDashboard,
  Leaf,
  Megaphone,
  MessageSquareHeart,
  Search,
  Star,
  TrendingUp,
  User,
} from 'lucide-react';
import { Complaint, PortalRole } from '../../types/civic';
import { useCivic } from '../../context/CivicContext';
import { NavItem, PortalLayout } from '../PortalLayout';
import {
  ComplaintDetailModal,
  HelpSupportView,
  NotificationsView,
  ProfileView,
} from '../SharedViews';
import { DomainLabel, StatusText } from '../StatusText';
import { DomainEvidencePreview } from '../DomainIllustration';
import { CircularProgressRing } from '../ProgressGauge';
import { CitizenReportWizard } from './CitizenReportWizard';
import { CapturedLivePhoto, LiveCameraCapture } from '../LiveCameraCapture';
import { AIProgressAuditorPanel } from '../AIProgressAuditorPanel';
import { ProgressPhotoGallery } from '../ProgressPhotoGallery';
import { getTranslations } from '../../data/translations';
import { tr } from '../../data/i18n/translate';

export const CitizenPortal: React.FC<{
  onSwitchPortal: (role: PortalRole) => void;
  onLogout: () => void;
}> = ({ onSwitchPortal, onLogout }) => {
  const { complaints, inspections, notifications, feedback, users, language, raiseDispute, addFeedback } = useCivic();
  const t = getTranslations(language);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedComplaintId, setSelectedComplaintId] = useState<string>('URB-1024');
  const [modalComplaint, setModalComplaint] = useState<Complaint | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Pending' | 'In Progress' | 'Disputed' | 'Resolved'>('All');
  const [disputeNote, setDisputeNote] = useState('');
  const [disputeEstPct, setDisputeEstPct] = useState(50);
  const [disputePhotos, setDisputePhotos] = useState<CapturedLivePhoto[]>([]);
  const [showDisputeBox, setShowDisputeBox] = useState(false);

  // Feedback form state
  const [fbComplaintId, setFbComplaintId] = useState(complaints[0]?.id || 'URB-1023');
  const [fbRating, setFbRating] = useState(4);
  const [fbComment, setFbComment] = useState('');

  const unread = notifications.filter((n) => n.targetRoles.includes('citizen') && !n.read).length;

  const citizenComplaints = complaints;
  const inProgressCount = citizenComplaints.filter((c) => c.status === 'In Progress' || c.status === 'Assigned').length;
  const pendingCount = citizenComplaints.filter((c) => c.status === 'Pending' || c.status === 'Under Review' || c.status === 'Verified').length;
  const resolvedCount = citizenComplaints.filter((c) => c.status === 'Resolved').length;

  const filteredComplaints = useMemo(() => {
    return citizenComplaints.filter((c) => {
      const q = searchQuery.toLowerCase();
      const matchText =
        !q ||
        c.id.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.domain.toLowerCase().includes(q) ||
        c.location.address.toLowerCase().includes(q);
      if (!matchText) return false;
      if (statusFilter === 'All') return true;
      if (statusFilter === 'In Progress') return c.status === 'In Progress' || c.status === 'Assigned';
      if (statusFilter === 'Pending')
        return c.status === 'Pending' || c.status === 'Under Review' || c.status === 'Verified';
      return c.status === statusFilter;
    });
  }, [citizenComplaints, searchQuery, statusFilter]);

  const tracked = citizenComplaints.find((c) => c.id === selectedComplaintId) || citizenComplaints[0];

  const navItems: NavItem[] = [
    { id: 'dashboard', label: t.dashboard, icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'report', label: t.reportProblem, icon: <FilePlus2 className="w-4 h-4" /> },
    { id: 'complaints', label: t.myComplaints, icon: <ClipboardList className="w-4 h-4" />, badgeCount: citizenComplaints.length },
    { id: 'track', label: t.trackProgress, icon: <TrendingUp className="w-4 h-4" /> },
    { id: 'feedback', label: t.feedback, icon: <MessageSquareHeart className="w-4 h-4" /> },
    { id: 'notifications', label: t.notifications, icon: <Bell className="w-4 h-4" />, badgeCount: unread },
    { id: 'help', label: t.helpSupport, icon: <HelpCircle className="w-4 h-4" /> },
    { id: 'profile', label: t.myProfile, icon: <User className="w-4 h-4" /> },
  ];

  const milestoneStep = (c: Complaint) => {
    if (c.status === 'Resolved') return 4;
    if (c.status === 'Disputed' || c.inspectionStatus === 'In Progress') return 3;
    if (c.status === 'In Progress') return 2;
    if (c.status === 'Assigned') return 1;
    return 0;
  };

  const handleDisputeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tracked || !disputeNote.trim()) return;
    raiseDispute(
      tracked.id,
      disputeNote.trim(),
      disputeEstPct,
      disputePhotos[0]?.dataUrl,
      disputePhotos[0]?.locationLabel
    );
    setDisputeNote('');
    setDisputePhotos([]);
    setShowDisputeBox(false);
  };

  const handleFeedbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fbComment.trim()) return;
    addFeedback(fbComplaintId, fbRating, fbComment.trim(), users.citizen.name);
    setFbComment('');
  };

  return (
    <PortalLayout
      role="citizen"
      roleLabel="Citizen Portal"
      roleTagBg="bg-blue-500/25 text-blue-100"
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onSwitchPortal={onSwitchPortal}
      onLogout={onLogout}
    >
      {/* 1. Citizen Dashboard */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
                {tr('Hello,', language)} {users.citizen.name.split(' ')[0]}!
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                {tr('Report problems in your area and check work updates', language)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('report')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1D63ED] text-white text-sm font-semibold hover:bg-blue-700 transition-colors"
            >
              <FilePlus2 className="w-4 h-4" />
              {tr('Report a Problem', language)}
            </button>
          </div>

          {/* 4 KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: tr('Total Complaints', language), value: citizenComplaints.length, icon: <Megaphone className="w-5 h-5" />, bg: 'bg-blue-50 border-blue-100', iconBg: 'bg-[#1D63ED] text-white' },
              { label: tr('In Progress', language), value: inProgressCount, icon: <CheckCircle2 className="w-5 h-5" />, bg: 'bg-emerald-50 border-emerald-100', iconBg: 'bg-emerald-600 text-white' },
              { label: tr('Pending Review', language), value: pendingCount, icon: <Clock className="w-5 h-5" />, bg: 'bg-amber-50 border-amber-100', iconBg: 'bg-amber-500 text-white' },
              { label: tr('Resolved', language), value: resolvedCount, icon: <CheckCircle2 className="w-5 h-5" />, bg: 'bg-violet-50 border-violet-100', iconBg: 'bg-violet-600 text-white' },
            ].map((stat) => (
              <div key={stat.label} className={`rounded-2xl border p-5 flex flex-col items-center text-center ${stat.bg}`}>
                <div className={`w-11 h-11 rounded-full flex items-center justify-center mb-3 ${stat.iconBg}`}>
                  {stat.icon}
                </div>
                <div className="font-mono font-bold text-3xl text-slate-900 tabular-nums leading-none">
                  {stat.value}
                </div>
                <div className="text-xs font-medium text-slate-600 mt-1.5">{stat.label}</div>
              </div>
            ))}
          </div>

          {/* Green City Banner + Quick Actions */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <h2 className="text-base font-bold text-slate-900">{tr('Recent Complaints', language)}</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('complaints')}
                    className="text-xs font-semibold text-[#1D63ED] hover:underline"
                  >
                    {tr('View All →', language)}
                  </button>
                </div>
                <div className="divide-y divide-slate-100">
                  {citizenComplaints.slice(0, 4).map((c) => (
                    <div
                      key={c.id}
                      onClick={() => {
                        setSelectedComplaintId(c.id);
                        setActiveTab('track');
                      }}
                      className="py-3 flex items-center gap-3.5 cursor-pointer hover:bg-slate-50 -mx-2 px-2 rounded-lg transition-colors"
                    >
                      <div className="w-16 h-12 shrink-0">
                        <DomainEvidencePreview domain={c.domain} imageUrl={c.evidenceDataUrls[0]} className="w-full h-full" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="font-mono font-semibold text-slate-800">#{c.id}</span>
                          <span>·</span>
                          <DomainLabel domain={c.domain} />
                        </div>
                        <div className="text-sm font-semibold text-slate-900 truncate">{c.title}</div>
                        <div className="text-xs text-slate-500 truncate">{c.location.address}</div>
                      </div>
                      <StatusText status={c.status} />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white p-6 flex flex-col justify-between">
              <div>
                <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center mb-4">
                  <Leaf className="w-6 h-6" />
                </div>
                <h2 className="text-xl font-bold leading-snug">{tr('Cleaner & Better Tekkali', language)}</h2>
                <p className="text-sm text-emerald-100 mt-2 leading-relaxed">
                  {tr('Report waste, drainage, traffic, or government land problems in one form and track daily work photos.', language)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('report')}
                className="mt-6 w-full py-2.5 rounded-lg bg-white text-emerald-800 text-sm font-semibold hover:bg-emerald-50 transition-colors"
              >
                {tr('Start a New Report', language)}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Report a Problem Wizard */}
      {activeTab === 'report' && (
        <CitizenReportWizard
          onSubmitted={(id) => {
            setSelectedComplaintId(id);
            setActiveTab('track');
          }}
          onCancel={() => setActiveTab('dashboard')}
        />
      )}

      {/* 3. My Complaints */}
      {activeTab === 'complaints' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{tr('My Complaints', language)}</h1>
              <p className="text-sm text-slate-600 mt-0.5">
                {tr('Search and monitor all reported issues across departments', language)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('report')}
              className="px-4 py-2 rounded-lg bg-[#1D63ED] text-white text-sm font-semibold hover:bg-blue-700"
            >
              {tr('+ New Complaint', language)}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={tr('Search complaints by ID, domain, or street...', language)}
                className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 bg-slate-200/70 p-1 rounded-lg">
              {(['All', 'Pending', 'In Progress', 'Disputed', 'Resolved'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                    statusFilter === tab
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tr(tab, language)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredComplaints.map((c) => (
              <div
                key={c.id}
                className="bg-white rounded-xl border border-slate-200 p-4 flex gap-4 hover:border-slate-300 transition-colors"
              >
                <div className="w-28 shrink-0">
                  <DomainEvidencePreview
                    domain={c.domain}
                    imageUrl={c.evidenceDataUrls[0]}
                    caption={tr(c.domain, language)}
                    className="w-full h-24"
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-slate-700">#{c.id}</span>
                      <StatusText status={c.status} />
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 mt-1 line-clamp-1">{c.title}</h3>
                    <div className="text-xs text-slate-500 mt-0.5 truncate">
                      {c.location.address} · {c.reportedAt}
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <div className="text-xs font-mono text-slate-600 tabular-nums">
                      {tr('Progress', language)}: {c.progressPercent}%
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedComplaintId(c.id);
                          setActiveTab('track');
                        }}
                        className="text-xs font-semibold text-slate-700 hover:text-blue-600"
                      >
                        {tr('Track', language)}
                      </button>
                      <button
                        type="button"
                        onClick={() => setModalComplaint(c)}
                        className="text-xs font-semibold text-[#1D63ED] hover:underline"
                      >
                        {tr('View Details →', language)}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {filteredComplaints.length === 0 && (
            <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              {tr('No matching complaints found.', language)}
            </div>
          )}
        </div>
      )}

      {/* 4. Track Progress */}
      {activeTab === 'track' && tracked && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{tr('Track Work Progress', language)}</h1>
              <p className="text-sm text-slate-600 mt-0.5">
                {tr('Check contractor daily photos and inspector updates', language)}
              </p>
            </div>
            <select
              value={tracked.id}
              onChange={(e) => {
                setSelectedComplaintId(e.target.value);
                setShowDisputeBox(false);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 max-w-sm"
            >
              {citizenComplaints.map((c) => (
                <option key={c.id} value={c.id}>
                  #{c.id} — {c.title}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono font-semibold text-slate-800">#{tracked.id}</span>
                  <span>·</span>
                  <DomainLabel domain={tracked.domain} />
                  <span>·</span>
                  <span>{tracked.location.address}</span>
                </div>
                <h2 className="text-lg font-bold text-slate-900 mt-1">{tracked.title}</h2>
              </div>
              <StatusText status={tracked.status} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
              <div className="flex items-center justify-center gap-7">
                <CircularProgressRing percent={tracked.progressPercent} size={146} strokeWidth={13} />
                <div className="space-y-3">
                  <div>
                    <div className="text-xs text-slate-500">{tr('Completed', language)}</div>
                    <div className="font-mono text-xl font-bold text-slate-900 tabular-nums">
                      {tracked.completedValue} {tr(tracked.unit, language)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">{tr('Remaining', language)}</div>
                    <div className="font-mono text-xl font-bold text-slate-500 tabular-nums">
                      {Math.max(0, tracked.targetValue - tracked.completedValue)} {tr(tracked.unit, language)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2 text-sm text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-4">
                <div>
                  <span className="text-slate-500">{tr('Assigned Contractor:', language)}</span>{' '}
                  <strong className="text-slate-800">
                    {tracked.assignedContractorName || tr('Awaiting assignment', language)}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500">{tr('Target Deadline:', language)}</span>{' '}
                  <strong className="font-mono text-slate-800">
                    {tracked.deadline || tr('Pending verification', language)}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500">{tr('Inspector Status:', language)}</span>{' '}
                  <strong className="text-slate-800">
                    {tr(tracked.inspectionStatus || 'Not Scheduled', language)}
                  </strong>
                </div>
                <div className="pt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setModalComplaint(tracked)}
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    {tr('Full Details', language)}
                  </button>
                  {tracked.status !== 'Disputed' && tracked.status !== 'Resolved' && (
                    <button
                      type="button"
                      onClick={() => setShowDisputeBox((v) => !v)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <AlertCircle className="w-3.5 h-3.5" />
                      {tr('Raise Dispute', language)}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {showDisputeBox && (
              <form onSubmit={handleDisputeSubmit} className="rounded-xl border border-rose-200 bg-rose-50/70 p-4 space-y-4">
                <div className="text-sm font-semibold text-rose-900">
                  {tr('Report Incomplete Work (Sent to Inspector)', language)}
                </div>
                <div>
                  <div className="flex justify-between text-xs font-medium text-rose-900 mb-1">
                    <span>{tr('How much work do you actually see done?', language)}</span>
                    <span className="font-mono font-bold">{disputeEstPct}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={disputeEstPct}
                    onChange={(e) => setDisputeEstPct(Number(e.target.value))}
                    className="w-full accent-rose-600"
                  />
                </div>
                <textarea
                  rows={2}
                  value={disputeNote}
                  onChange={(e) => setDisputeNote(e.target.value)}
                  placeholder={tr('Write what work is still left so the inspector can check it...', language)}
                  className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
                  required
                />
                <LiveCameraCapture
                  contextLabel={`Dispute #${tracked.id}`}
                  locationLabel={tracked.location.address}
                  maxPhotos={1}
                  photos={disputePhotos}
                  onAddPhoto={(p) => setDisputePhotos([p])}
                  onRemovePhoto={() => setDisputePhotos([])}
                  buttonText={tr('Take Live Proof Photo', language)}
                  noteText={tr('Gallery upload is off. Take a live photo of the spot so the inspector can compare.', language)}
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowDisputeBox(false)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-white"
                  >
                    {tr('Cancel', language)}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                  >
                    {tr('Submit Dispute to Municipality & Inspector', language)}
                  </button>
                </div>
              </form>
            )}

            {tracked.aiAssessment && (
              <AIProgressAuditorPanel complaint={tracked} compact />
            )}

            {/* Milestone Stepper */}
            <div className="pt-2">
              <div className="grid grid-cols-5 gap-2">
                {['Reported', 'Assigned', 'Work Started', 'Review', 'Resolved'].map((label, idx) => {
                  const current = milestoneStep(tracked);
                  const reached = idx <= current;
                  return (
                    <div key={label} className="flex flex-col items-center text-center gap-1.5">
                      <div className="w-full flex items-center">
                        <div className={`flex-1 h-1 ${idx === 0 ? 'bg-transparent' : idx <= current ? 'bg-emerald-500' : 'bg-slate-200'}`} />
                        <div
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                            reached ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-500'
                          }`}
                        >
                          {reached ? '✓' : idx + 1}
                        </div>
                        <div className={`flex-1 h-1 ${idx === 4 ? 'bg-transparent' : idx < current ? 'bg-emerald-500' : 'bg-slate-200'}`} />
                      </div>
                      <span className={`text-[11px] font-medium ${reached ? 'text-slate-900' : 'text-slate-400'}`}>
                        {tr(label, language)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Full Daily Progress & Site Photo Gallery (Before -> Latest + Filterable) */}
            <div className="border-t border-slate-100 pt-5">
              <ProgressPhotoGallery
                complaint={tracked}
                inspections={inspections}
                title="Daily Work Progress Photos"
                showComparison
              />
            </div>

            {/* Latest Updates with Real Live Photo Thumbnails */}
            <div className="border-t border-slate-100 pt-5">
              <h3 className="text-sm font-bold text-slate-900 mb-3">{tr('Latest Updates', language)}</h3>
              <div className="space-y-3">
                {[...tracked.updates].reverse().map((u) => {
                  const imgs =
                    u.photoUrls && u.photoUrls.length > 0
                      ? u.photoUrls
                      : u.photoDataUrl
                        ? [u.photoDataUrl]
                        : [];
                  return (
                    <div key={u.id} className="flex flex-col sm:flex-row items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                      <div className="flex-1 min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                          <span className="font-semibold text-slate-800">{u.authorName}</span>
                          <span>·</span>
                          <span className="font-mono">{u.timestamp}</span>
                          {typeof u.percentAfter === 'number' && (
                            <span className="font-mono font-bold text-[#1D63ED] bg-blue-50 px-1.5 py-0.5 rounded">
                              {u.percentAfter}%
                            </span>
                          )}
                          {u.capturedLive && imgs.length > 0 && (
                            <span className="text-emerald-700 font-semibold text-[10px]">
                              {tr('● Live Photo', language)}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-slate-700">{u.message}</p>
                        {imgs.length > 0 && (
                          <div className="flex flex-wrap gap-2 pt-1.5">
                            {imgs.map((url, idx) => (
                              <div key={idx} className="w-28 sm:w-32">
                                <DomainEvidencePreview
                                  domain={tracked.domain}
                                  imageUrl={url}
                                  caption={u.photoLabels[idx] || `Live photo #${idx + 1}`}
                                  className="w-full h-20"
                                />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                      {imgs.length === 0 && (
                        <div className="w-20 h-14 shrink-0 hidden sm:block">
                          <DomainEvidencePreview domain={tracked.domain} className="w-full h-full" caption={u.photoLabels[0]} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. Feedback */}
      {activeTab === 'feedback' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <form onSubmit={handleFeedbackSubmit} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{tr('Share Your Feedback', language)}</h1>
              <p className="text-sm text-slate-600 mt-0.5">
                {tr('Your feedback helps improve civic service quality', language)}
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {tr('Select Complaint', language)}
              </label>
              <select
                value={fbComplaintId}
                onChange={(e) => setFbComplaintId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {citizenComplaints.map((c) => (
                  <option key={c.id} value={c.id}>
                    #{c.id} — {c.title} ({tr(c.status, language)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-700 mb-2">{tr('Rate Your Experience', language)}</div>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setFbRating(star)}
                    className="p-1 focus:outline-none"
                    aria-label={`Rate ${star} stars`}
                  >
                    <Star
                      className={`w-9 h-9 transition-colors ${
                        star <= fbRating
                          ? 'text-amber-400 fill-amber-400'
                          : 'text-slate-300 hover:text-amber-300'
                      }`}
                    />
                  </button>
                ))}
                <span className="ml-2 font-mono text-sm font-semibold text-slate-700">{fbRating} / 5</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">{tr('Your Comments', language)}</label>
              <textarea
                rows={4}
                value={fbComment}
                onChange={(e) => setFbComment(e.target.value)}
                placeholder={tr('Tell us about your experience with the response speed and work quality...', language)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-[#1D63ED] text-white text-sm font-semibold hover:bg-blue-700 transition-colors"
            >
              {tr('Submit Feedback', language)}
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900">{tr('Submitted Feedback History', language)}</h2>
            <div className="divide-y divide-slate-100">
              {feedback.map((f) => (
                <div key={f.id} className="py-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-700">#{f.complaintId}</span>
                    <span className="text-xs text-slate-400 font-mono">{f.submittedAt}</span>
                  </div>
                  <div className="text-sm font-semibold text-slate-900">{f.complaintTitle}</div>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-3.5 h-3.5 ${
                          s <= f.rating ? 'text-amber-400 fill-amber-400' : 'text-slate-200'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-sm text-slate-600">{f.comment}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'notifications' && <NotificationsView role="citizen" />}
      {activeTab === 'help' && <HelpSupportView />}
      {activeTab === 'profile' && <ProfileView role="citizen" />}

      <ComplaintDetailModal complaint={modalComplaint} onClose={() => setModalComplaint(null)} />
    </PortalLayout>
  );
};
