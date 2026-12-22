import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  HelpCircle,
  History,
  LayoutDashboard,
  Map as MapIcon,
  Scale,
  Search,
  User,
} from 'lucide-react';
import { Complaint, IssueDomain, PortalRole } from '../../types/civic';
import { useCivic } from '../../context/CivicContext';
import { DOMAIN_LIST, INSPECTION_DECISIONS } from '../../data/civicOptions';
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
import { CapturedLivePhoto, LiveCameraCapture } from '../LiveCameraCapture';
import { AIProgressAuditorPanel } from '../AIProgressAuditorPanel';
import { ProgressPhotoGallery } from '../ProgressPhotoGallery';
import { getTranslations } from '../../data/translations';
import { tr } from '../../data/i18n/translate';

export const InspectorPortal: React.FC<{
  onSwitchPortal: (role: PortalRole) => void;
  onLogout: () => void;
}> = ({ onSwitchPortal, onLogout }) => {
  const { complaints, inspections, notifications, language, submitInspectionReport, resolveDispute } = useCivic();
  const t = getTranslations(language);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [domainFilter, setDomainFilter] = useState<IssueDomain | 'All'>('All');
  const [statusFilter, setStatusFilter] = useState('All Statuses');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(complaints[0]?.id || 'URB-1024');
  const [modalComplaint, setModalComplaint] = useState<Complaint | null>(null);

  // Inspection report state
  const [siteVisited, setSiteVisited] = useState(true);
  const [workConditionChecked, setWorkConditionChecked] = useState(true);
  const [photosUploaded, setPhotosUploaded] = useState(true);
  const [verifiedProgress, setVerifiedProgress] = useState(65);
  const [finalDecision, setFinalDecision] = useState(INSPECTION_DECISIONS[1]);
  const [remarks, setRemarks] = useState('');
  const [inspectionPhotos, setInspectionPhotos] = useState<CapturedLivePhoto[]>([]);
  const [disputeInspPhotos, setDisputeInspPhotos] = useState<CapturedLivePhoto[]>([]);

  // Dispute verification state
  const disputedList = complaints.filter((c) => c.status === 'Disputed');
  const [disputeTargetId, setDisputeTargetId] = useState<string>(disputedList[0]?.id || '');
  const [disputeVerifiedPct, setDisputeVerifiedPct] = useState<number>(70);
  const [disputeRec, setDisputeRec] = useState('More work is required on unpatched corner before final approval.');

  const activeDispute =
    disputedList.find((c) => c.id === disputeTargetId) || disputedList[0];

  const activeComplaint = complaints.find((c) => c.id === selectedId) || complaints[0];

  const unread = notifications.filter((n) => n.targetRoles.includes('inspector') && !n.read).length;

  const filteredInspections = useMemo(() => {
    return complaints.filter((c) => {
      if (domainFilter !== 'All' && c.domain !== domainFilter) return false;
      if (statusFilter !== 'All Statuses' && (c.inspectionStatus || 'Not Scheduled') !== statusFilter) return false;
      const q = searchQuery.toLowerCase();
      if (!q) return true;
      return (
        c.id.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.location.address.toLowerCase().includes(q)
      );
    });
  }, [complaints, domainFilter, statusFilter, searchQuery]);

  const completedCount = inspections.length;
  const pendingCount = complaints.filter((c) => c.inspectionStatus !== 'Completed').length;

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeComplaint) return;
    submitInspectionReport(activeComplaint.id, {
      siteVisited,
      workConditionChecked,
      photosUploaded: inspectionPhotos.length > 0 || photosUploaded,
      verifiedProgress,
      finalDecision,
      remarks: remarks.trim() || 'Site inspected and logged.',
      photoCount: inspectionPhotos.length,
      livePhotoDataUrl: inspectionPhotos[0]?.dataUrl,
      livePhotoUrls: inspectionPhotos.map((p) => p.dataUrl),
      liveLocation: inspectionPhotos[0]?.locationLabel,
      liveLocations: inspectionPhotos.map((p) => p.locationLabel),
    });
    setRemarks('');
    setInspectionPhotos([]);
  };

  const navItems: NavItem[] = [
    { id: 'dashboard', label: t.dashboard, icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'inspections', label: tr('Assigned Inspections', language), icon: <ClipboardCheck className="w-4 h-4" />, badgeCount: pendingCount },
    { id: 'map', label: tr('Inspection Map', language), icon: <MapIcon className="w-4 h-4" /> },
    { id: 'disputes', label: tr('Dispute Cases', language), icon: <Scale className="w-4 h-4" />, badgeCount: disputedList.length },
    { id: 'report', label: tr('Inspection Reports', language), icon: <FileText className="w-4 h-4" /> },
    { id: 'history', label: tr('History', language), icon: <History className="w-4 h-4" /> },
    { id: 'notifications', label: t.notifications, icon: <Bell className="w-4 h-4" />, badgeCount: unread },
    { id: 'help', label: t.helpSupport, icon: <HelpCircle className="w-4 h-4" /> },
    { id: 'profile', label: t.myProfile, icon: <User className="w-4 h-4" /> },
  ];

  return (
    <PortalLayout
      role="inspector"
      roleLabel="Inspector Portal"
      roleTagBg="bg-violet-500/30 text-violet-100"
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onSwitchPortal={onSwitchPortal}
      onLogout={onLogout}
    >
      {/* 1. Dashboard */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">{tr('Inspector Dashboard', language)}</h1>
            <p className="text-sm text-slate-600 mt-0.5">
              {tr('Visit work spots, check quality, and review disputed complaints', language)}
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: tr('Assigned Cases', language), val: complaints.length, bg: 'bg-blue-50 border-blue-100', iconBg: 'bg-[#1D63ED] text-white', icon: <Calendar className="w-5 h-5" /> },
              { label: tr('Completed Reports', language), val: completedCount, bg: 'bg-emerald-50 border-emerald-100', iconBg: 'bg-emerald-600 text-white', icon: <CheckCircle2 className="w-5 h-5" /> },
              { label: tr('Pending Visits', language), val: pendingCount, bg: 'bg-amber-50 border-amber-100', iconBg: 'bg-amber-500 text-white', icon: <ClipboardCheck className="w-5 h-5" /> },
              { label: tr('Open Disputes', language), val: disputedList.length, bg: 'bg-rose-50 border-rose-100', iconBg: 'bg-rose-600 text-white', icon: <AlertTriangle className="w-5 h-5" /> },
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
              <h2 className="text-base font-bold text-slate-900">{tr('Inspection Map', language)}</h2>
              <InteractiveCityMap
                complaints={complaints}
                selectedId={selectedId}
                onSelectComplaint={(c) => {
                  setSelectedId(c.id);
                  setVerifiedProgress(c.progressPercent);
                  setActiveTab('report');
                }}
                heightClass="h-[290px]"
                compact
              />
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">{tr('Recent Activities', language)}</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('history')}
                  className="text-xs font-semibold text-[#1D63ED] hover:underline"
                >
                  {tr('View All →', language)}
                </button>
              </div>
              <div className="space-y-3">
                {inspections.slice(0, 3).map((ins) => (
                  <div key={ins.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                    <div className="flex justify-between font-mono text-slate-500">
                      <span className="font-semibold text-slate-800">#{ins.complaintId}</span>
                      <span>{ins.verifiedProgress}%</span>
                    </div>
                    <div className="font-medium text-slate-700 mt-1">{tr(ins.finalDecision, language)}</div>
                    <div className="text-slate-400 mt-0.5">{ins.submittedAt}</div>
                  </div>
                ))}
                {disputedList.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('disputes')}
                    className="w-full p-3 rounded-xl bg-rose-50 border border-rose-200 text-left text-xs hover:bg-rose-100 transition-colors"
                  >
                    <div className="font-bold text-rose-800">
                      {disputedList.length} · {tr('Active Disputes', language)}
                    </div>
                    <div className="text-rose-700 mt-0.5">{tr('View Details →', language)}</div>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. Assigned Inspections */}
      {activeTab === 'inspections' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{tr('Assigned Inspections', language)}</h1>
              <p className="text-sm text-slate-600 mt-0.5">{tr('Filter by department or inspection status', language)}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <select
                value={domainFilter}
                onChange={(e) => setDomainFilter(e.target.value as IssueDomain | 'All')}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
              >
                <option value="All">{tr('All Domains', language)}</option>
                {DOMAIN_LIST.map((d) => <option key={d} value={d}>{tr(d, language)}</option>)}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
              >
                <option value="All Statuses">{tr('All Statuses', language)}</option>
                <option value="Not Scheduled">{tr('Not Scheduled', language)}</option>
                <option value="Scheduled">{tr('Scheduled', language)}</option>
                <option value="In Progress">{tr('In Progress', language)}</option>
                <option value="Completed">{tr('Completed', language)}</option>
              </select>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={tr('Search...', language)}
                  className="rounded-lg border border-slate-300 bg-white pl-8 pr-3 py-2 text-xs w-44"
                />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[740px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">{tr('ID', language)}</th>
                  <th className="px-4 py-3">{tr('Location', language)}</th>
                  <th className="px-4 py-3">{tr('Issue Type', language)}</th>
                  <th className="px-4 py-3">{tr('Priority', language)}</th>
                  <th className="px-4 py-3">{tr('Inspection Status', language)}</th>
                  <th className="px-4 py-3 text-right">{tr('Action', language)}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredInspections.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs font-semibold">#{c.id}</td>
                    <td className="px-4 py-3 text-xs text-slate-700">{c.location.address}</td>
                    <td className="px-4 py-3"><DomainLabel domain={c.domain} /></td>
                    <td className="px-4 py-3"><PriorityText priority={c.priority} /></td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-700">
                      {tr(c.inspectionStatus || 'Not Scheduled', language)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedId(c.id);
                          setVerifiedProgress(c.progressPercent);
                          setActiveTab('report');
                        }}
                        className="px-3 py-1 rounded-md bg-[#1D63ED] text-white text-xs font-semibold hover:bg-blue-700"
                      >
                        {tr('Inspect', language)}
                      </button>
                      <button
                        type="button"
                        onClick={() => setModalComplaint(c)}
                        className="text-xs font-semibold text-slate-600 hover:underline"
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

      {/* 3. Inspection Map */}
      {activeTab === 'map' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{tr('Inspection Map', language)}</h1>
              <p className="text-sm text-slate-600 mt-0.5">{tr('Locate assigned field sites and disputed zones', language)}</p>
            </div>
            <div className="flex flex-wrap items-center gap-1 bg-slate-200/70 p-1 rounded-lg">
              {(['All', ...DOMAIN_LIST] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setDomainFilter(tab)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                    domainFilter === tab ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {tab === 'Government Land' ? tr('Land', language) : tr(tab, language)}
                </button>
              ))}
            </div>
          </div>

          <InteractiveCityMap
            complaints={complaints}
            domainFilter={domainFilter}
            selectedId={selectedId}
            onSelectComplaint={(c) => {
              setSelectedId(c.id);
              setModalComplaint(c);
            }}
            showLayerPanel
            heightClass="h-[460px]"
          />
        </div>
      )}

      {/* 4. Inspection Report */}
      {activeTab === 'report' && activeComplaint && (
        <form onSubmit={handleReportSubmit} className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{tr('Inspection Report', language)}</h1>
              <p className="text-sm text-slate-600 mt-0.5">
                {tr('Submit verified findings visible to Municipality and Citizen portals', language)}
              </p>
            </div>
            <select
              value={activeComplaint.id}
              onChange={(e) => {
                const id = e.target.value;
                setSelectedId(id);
                const found = complaints.find((x) => x.id === id);
                if (found) setVerifiedProgress(found.progressPercent);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium max-w-sm"
            >
              {complaints.map((c) => (
                <option key={c.id} value={c.id}>
                  #{c.id} — {c.title}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left details */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <div className="flex items-start gap-4">
                <div className="w-28 shrink-0">
                  <DomainEvidencePreview
                    domain={activeComplaint.domain}
                    imageUrl={activeComplaint.evidenceDataUrls[0]}
                    caption={tr(activeComplaint.domain, language)}
                    className="w-full h-24"
                  />
                </div>
                <div className="min-w-0">
                  <div className="font-mono text-xs font-semibold text-slate-700">#{activeComplaint.id}</div>
                  <h2 className="text-lg font-bold text-slate-900">{activeComplaint.title}</h2>
                  <div className="text-xs text-slate-500 mt-1">{activeComplaint.location.address}</div>
                  <div className="text-xs text-slate-500">
                    {tr('Contractor:', language)} {activeComplaint.assignedContractorName || tr('Not assigned', language)}
                  </div>
                  {activeComplaint.inspectionAssignmentNote && (
                    <div className="mt-2 rounded-lg bg-violet-50 border border-violet-200 px-3 py-1.5 text-xs text-violet-900">
                      <strong>{tr('Municipality Note:', language)}</strong> {activeComplaint.inspectionAssignmentNote}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">{tr('Inspector Remarks', language)}</label>
                <textarea
                  rows={4}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder={tr('Add your field observations, quality notes, and safety findings...', language)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
            </div>

            {/* Right checklist & decision */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
              <div>
                <div className="text-sm font-bold text-slate-900 mb-2.5">{tr('Your Findings Checklist', language)}</div>
                <div className="space-y-2 text-sm">
                  {[
                    { label: tr('Site Visited in Person', language), checked: siteVisited, toggle: () => setSiteVisited((v) => !v) },
                    { label: tr('Work Condition & Safety Checked', language), checked: workConditionChecked, toggle: () => setWorkConditionChecked((v) => !v) },
                    { label: tr('Inspection Evidence Photos Uploaded', language), checked: photosUploaded, toggle: () => setPhotosUploaded((v) => !v) },
                  ].map((item) => (
                    <label key={item.label} className="flex items-center gap-2.5 cursor-pointer text-slate-700">
                      <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={item.toggle}
                        className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1.5">
                  <span>{tr('Actual Verified Progress', language)}</span>
                  <span className="font-mono text-[#1D63ED]">{verifiedProgress}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={verifiedProgress}
                  onChange={(e) => setVerifiedProgress(Number(e.target.value))}
                  className="w-full accent-[#1D63ED]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">{tr('Final Decision', language)} *</label>
                <select
                  value={finalDecision}
                  onChange={(e) => setFinalDecision(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {INSPECTION_DECISIONS.map((dec) => (
                    <option key={dec} value={dec}>{tr(dec, language)}</option>
                  ))}
                </select>
              </div>

              <div>
                <LiveCameraCapture
                  contextLabel={`Inspection #${activeComplaint.id}`}
                  locationLabel={activeComplaint.location.address}
                  maxPhotos={2}
                  photos={inspectionPhotos}
                  onAddPhoto={(p) => setInspectionPhotos((prev) => [...prev, p].slice(0, 2))}
                  onRemovePhoto={(idx) => setInspectionPhotos((prev) => prev.filter((_, i) => i !== idx))}
                  buttonText={tr('Take Live Inspection Photo', language)}
                  noteText={tr('Gallery upload is off. Take a live photo at the site with date, time, and location.', language)}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('inspections')}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  {tr('Cancel', language)}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#1D63ED] text-white text-sm font-semibold hover:bg-blue-700"
                >
                  {tr('Submit Report →', language)}
                </button>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <ProgressPhotoGallery
              complaint={activeComplaint}
              inspections={inspections}
              title="All Site & Daily Work Photos Submitted So Far"
              showComparison
            />
          </div>

          <AIProgressAuditorPanel
            complaint={activeComplaint}
            afterImageDataUrl={inspectionPhotos[0]?.dataUrl}
            inspectorNotes={remarks}
            onApplyAssessment={(a) => setVerifiedProgress(a.estimatedProgressPercent)}
          />
        </form>
      )}

      {/* 5. Dispute Verification */}
      {activeTab === 'disputes' && (
        <div className="space-y-5">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{tr('Dispute Verification', language)}</h1>
            <p className="text-sm text-slate-600 mt-0.5">
              {tr('Review conflicting claims between contractors and citizens', language)}
            </p>
          </div>

          {!activeDispute ? (
            <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              {tr('No active disputes require verification.', language)}
            </div>
          ) : (
            <div className="space-y-5">
              {disputedList.length > 1 && (
                <select
                  value={activeDispute.id}
                  onChange={(e) => setDisputeTargetId(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium"
                >
                  {disputedList.map((d) => (
                    <option key={d.id} value={d.id}>#{d.id} — {d.title}</option>
                  ))}
                </select>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                  <div>
                    <div className="font-mono text-xs font-semibold text-rose-700">#{activeDispute.id}</div>
                    <h2 className="text-lg font-bold text-slate-900">{activeDispute.title}</h2>
                    <div className="text-xs text-slate-500 mt-0.5">{activeDispute.location.address}</div>
                    {activeDispute.inspectionAssignmentNote && (
                      <div className="mt-2 rounded-lg bg-violet-50 border border-violet-200 px-3 py-1.5 text-xs text-violet-900">
                        <strong>{tr('Municipality Instruction:', language)}</strong> {activeDispute.inspectionAssignmentNote}
                      </div>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 space-y-2">
                      <div className="text-xs font-semibold text-amber-800">{tr('Contractor Claim', language)}</div>
                      <div className="font-mono text-xl font-bold text-slate-900">
                        {activeDispute.dispute?.contractorClaimPercent ?? 100}%
                      </div>
                      <DomainEvidencePreview
                        domain={activeDispute.domain}
                        imageUrl={
                          [...activeDispute.updates]
                            .reverse()
                            .find((u) => u.authorRole === 'contractor' && (u.photoUrls?.[0] || u.photoDataUrl))
                            ?.photoUrls?.[0] ||
                          [...activeDispute.updates]
                            .reverse()
                            .find((u) => u.authorRole === 'contractor' && u.photoDataUrl)
                            ?.photoDataUrl ||
                          activeDispute.evidenceDataUrls[0]
                        }
                        caption={tr('Contractor latest live photo', language)}
                        className="h-24"
                      />
                    </div>
                    <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 space-y-2">
                      <div className="text-xs font-semibold text-rose-800">{tr('Citizen Dispute Report', language)}</div>
                      <div className="text-xs font-semibold text-rose-900">
                        {typeof activeDispute.dispute?.citizenEstimatedPercent === 'number'
                          ? `${activeDispute.dispute.citizenEstimatedPercent}%`
                          : tr('Work Incomplete', language)}
                      </div>
                      <DomainEvidencePreview
                        domain={activeDispute.domain}
                        imageUrl={activeDispute.dispute?.citizenPhotoDataUrl}
                        caption={tr('Citizen live evidence', language)}
                        className="h-24"
                      />
                    </div>
                  </div>
                  <p className="text-xs text-slate-600">
                    {tr('Citizen Dispute Report', language)}: <strong className="text-slate-800">{activeDispute.dispute?.citizenReportSummary}</strong>
                  </p>
                  <LiveCameraCapture
                    contextLabel={`Dispute Check #${activeDispute.id}`}
                    locationLabel={activeDispute.location.address}
                    maxPhotos={1}
                    photos={disputeInspPhotos}
                    onAddPhoto={(p) => setDisputeInspPhotos([p])}
                    onRemovePhoto={() => setDisputeInspPhotos([])}
                    buttonText={tr('Take Live Verification Photo', language)}
                    noteText={tr('Take a live site photo to compare with the contractor claim and citizen report.', language)}
                  />
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-slate-900">{tr('Your Inspection Decision', language)}</h3>
                    <span className="text-xs font-semibold text-emerald-700">{tr('Site Checked', language)}</span>
                  </div>

                  <AIProgressAuditorPanel
                    complaint={activeDispute}
                    afterImageDataUrl={disputeInspPhotos[0]?.dataUrl}
                    inspectorNotes={disputeRec}
                    compact
                    onApplyAssessment={(a) => {
                      setDisputeVerifiedPct(a.estimatedProgressPercent);
                      setDisputeRec(`${a.verdict}: ${a.summary}`);
                    }}
                  />

                  <div className="text-center py-4 bg-slate-50 rounded-xl border border-slate-200">
                    <div className="font-mono text-4xl font-bold text-slate-900 tabular-nums">{disputeVerifiedPct}%</div>
                    <div className="text-xs text-slate-500 mt-1">{tr('Final Verified Progress %', language)}</div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={disputeVerifiedPct}
                      onChange={(e) => setDisputeVerifiedPct(Number(e.target.value))}
                      className="w-4/5 mt-4 accent-[#1D63ED]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">{tr('Recommendation', language)}</label>
                    <textarea
                      rows={3}
                      value={disputeRec}
                      onChange={(e) => setDisputeRec(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        resolveDispute(
                          activeDispute.id,
                          'reject',
                          disputeVerifiedPct,
                          disputeRec,
                          disputeInspPhotos[0]?.dataUrl,
                          disputeInspPhotos[0]?.locationLabel
                        );
                        setDisputeInspPhotos([]);
                      }}
                      className="py-2.5 rounded-lg bg-slate-100 border border-slate-300 text-slate-800 text-sm font-semibold hover:bg-slate-200"
                    >
                      {tr('Reject Claim & Send Report', language)}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        resolveDispute(
                          activeDispute.id,
                          'confirm',
                          disputeVerifiedPct,
                          disputeRec,
                          disputeInspPhotos[0]?.dataUrl,
                          disputeInspPhotos[0]?.locationLabel
                        );
                        setDisputeInspPhotos([]);
                      }}
                      className="py-2.5 rounded-lg bg-[#1D63ED] text-white text-sm font-semibold hover:bg-blue-700"
                    >
                      {tr('Confirm & Send Report', language)}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 6. Inspection History */}
      {activeTab === 'history' && (
        <div className="space-y-5">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{tr('Inspection History', language)}</h1>
            <p className="text-sm text-slate-600 mt-0.5">{tr('Archive of all submitted verification reports', language)}</p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[680px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">{tr('Complaint ID', language)}</th>
                  <th className="px-4 py-3">{tr('Inspector', language)}</th>
                  <th className="px-4 py-3">{tr('Decision', language)}</th>
                  <th className="px-4 py-3">{tr('Date', language)}</th>
                  <th className="px-4 py-3 text-right">{tr('Verified', language)}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {inspections.map((ins) => (
                  <tr key={ins.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs font-semibold">#{ins.complaintId}</td>
                    <td className="px-4 py-3 text-xs text-slate-700">{ins.inspectorName}</td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-800">{tr(ins.finalDecision, language)}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">{ins.submittedAt}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs font-bold text-emerald-700 tabular-nums">
                      {ins.verifiedProgress}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'notifications' && <NotificationsView role="inspector" />}
      {activeTab === 'help' && <HelpSupportView />}
      {activeTab === 'profile' && <ProfileView role="inspector" />}

      <ComplaintDetailModal complaint={modalComplaint} onClose={() => setModalComplaint(null)} />
    </PortalLayout>
  );
};
