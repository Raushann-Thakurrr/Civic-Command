import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  Inbox,
  LayoutDashboard,
  Map as MapIcon,
  RotateCcw,
  Scale,
  Search,
  Settings,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { Complaint, IssueDomain, PortalRole, PriorityLevel } from '../../types/civic';
import { useCivic } from '../../context/CivicContext';
import { DOMAIN_LIST, PRIORITY_OPTIONS } from '../../data/civicOptions';
import { NavItem, PortalLayout } from '../PortalLayout';
import { ComplaintDetailModal, NotificationsView } from '../SharedViews';
import { DomainLabel, PriorityText, StatusText } from '../StatusText';
import { InteractiveCityMap } from '../InteractiveCityMap';
import { DomainEvidencePreview } from '../DomainIllustration';
import { CircularProgressRing } from '../ProgressGauge';
import { AIProgressAuditorPanel } from '../AIProgressAuditorPanel';
import { ProgressPhotoGallery } from '../ProgressPhotoGallery';
import { tr, trDomain, trPriority, trStatus } from '../../data/i18n/translate';

export const MunicipalityPortal: React.FC<{
  onSwitchPortal: (role: PortalRole) => void;
  onLogout: () => void;
}> = ({ onSwitchPortal, onLogout }) => {
  const {
    complaints,
    contractors,
    inspectors,
    inspections,
    settings,
    language,
    updateComplaintStatus,
    assignContractor,
    assignInspector,
    sendToDisputeInspection,
    approveWork,
    requestMoreWork,
    updateSettings,
    restoreSampleDispute,
    resetDemoData,
    showToast,
  } = useCivic();

  const [disputeSubTab, setDisputeSubTab] = useState<'active' | 'reports' | 'inspect'>('active');
  const [disputeInspectorId, setDisputeInspectorId] = useState(inspectors[0]?.id || 'ins-p1');
  const [disputeVisitDate, setDisputeVisitDate] = useState('2025-12-26');
  const [disputeAssignNote, setDisputeAssignNote] = useState(
    'Please visit the spot, check how much work is actually done, and take a live photo with date, time and location.'
  );
  const [inspectRowInspector, setInspectRowInspector] = useState<Record<string, string>>({});

  const [activeTab, setActiveTab] = useState('dashboard');
  const [domainFilter, setDomainFilter] = useState<IssueDomain | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMapComplaint, setSelectedMapComplaint] = useState<Complaint>(complaints[0]);
  const [modalComplaint, setModalComplaint] = useState<Complaint | null>(null);

  // Contractor assignment state
  const [assignId, setAssignId] = useState<string>(
    complaints.find((c) => c.status === 'Verified')?.id || complaints[0]?.id || ''
  );
  const [assignContractorId, setAssignContractorId] = useState(contractors[0].id);
  const [assignScope, setAssignScope] = useState('Clean the area, finish the repair work, and post daily updates.');
  const [assignDeadline, setAssignDeadline] = useState('2025-12-30');
  const [assignPriority, setAssignPriority] = useState<PriorityLevel>('High');
  const [assignSuccessId, setAssignSuccessId] = useState<string | null>(null);

  // Monitoring state
  const [monitorId, setMonitorId] = useState<string>(
    complaints.find((c) => c.status === 'In Progress')?.id || complaints[0]?.id || ''
  );
  const [reworkNote, setReworkNote] = useState('');

  const pendingReview = complaints.filter((c) => c.status === 'Pending' || c.status === 'Under Review');
  const inProgress = complaints.filter((c) => c.status === 'In Progress' || c.status === 'Assigned');
  const resolved = complaints.filter((c) => c.status === 'Resolved');
  const disputed = complaints.filter((c) => c.status === 'Disputed');
  const inspectableWorks = complaints.filter((c) => c.status !== 'Resolved' && c.status !== 'Disputed');
  const reportedDisputes = complaints.filter(
    (c) => Boolean(c.dispute) && (c.dispute?.inspectorReportSubmitted || c.inspectionStatus === 'Completed')
  );

  const filteredTable = useMemo(() => {
    return complaints.filter((c) => {
      if (domainFilter !== 'All' && c.domain !== domainFilter) return false;
      const q = searchQuery.toLowerCase();
      if (!q) return true;
      return (
        c.id.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.subType.toLowerCase().includes(q) ||
        c.location.address.toLowerCase().includes(q) ||
        c.location.ward.toLowerCase().includes(q)
      );
    });
  }, [complaints, domainFilter, searchQuery]);

  const monitoredComplaint =
    complaints.find((c) => c.id === monitorId) || complaints.find((c) => c.assignedContractorId) || complaints[0];

  const handleAssignSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignId || !assignScope.trim()) return;
    const formattedDeadline = new Date(assignDeadline).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    assignContractor(assignId, assignContractorId, assignScope.trim(), formattedDeadline, assignPriority);
    setAssignSuccessId(assignId);
  };

  const handleExportCsv = () => {
    const header = ['ID', 'Domain', 'SubType', 'Title', 'Ward', 'Address', 'Priority', 'Status', 'Progress%', 'Contractor', 'Deadline'];
    const rows = complaints.map((c) => [
      c.id,
      c.domain,
      `"${c.subType.replace(/"/g, '""')}"`,
      `"${c.title.replace(/"/g, '""')}"`,
      `"${c.location.ward.replace(/"/g, '""')}"`,
      `"${c.location.address.replace(/"/g, '""')}"`,
      c.priority,
      c.status,
      c.progressPercent,
      `"${(c.assignedContractorName || 'Unassigned').replace(/"/g, '""')}"`,
      c.deadline || '',
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'civic-command-report.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('CSV report downloaded.');
  };

  const navItems: NavItem[] = [
    { id: 'dashboard', label: tr('Dashboard', language), icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'map', label: tr('GIS Map', language), icon: <MapIcon className="w-4 h-4" /> },
    { id: 'complaints', label: tr('Incoming Complaints', language), icon: <Inbox className="w-4 h-4" />, badgeCount: complaints.length },
    { id: 'verification', label: tr('Verification', language), icon: <ShieldCheck className="w-4 h-4" />, badgeCount: pendingReview.length },
    { id: 'assign', label: tr('Contractor Assignment', language), icon: <UserPlus className="w-4 h-4" /> },
    { id: 'monitoring', label: tr('Work Monitoring', language), icon: <ClipboardCheck className="w-4 h-4" /> },
    { id: 'disputes', label: tr('Dispute Management', language), icon: <Scale className="w-4 h-4" />, badgeCount: disputed.length },
    { id: 'reports', label: tr('Reports', language), icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'settings', label: tr('Settings', language), icon: <Settings className="w-4 h-4" /> },
  ];

  const recentFeed = useMemo(() => {
    const items: { id: string; text: string; time: string; color: string }[] = [];
    complaints.forEach((c) => {
      const latest = c.updates[c.updates.length - 1];
      if (latest) {
        items.push({
          id: `${c.id}-${latest.id}`,
          text: `#${c.id}: ${latest.message}`,
          time: latest.timestamp,
          color:
            c.status === 'Disputed'
              ? 'bg-rose-500'
              : c.status === 'Resolved'
                ? 'bg-emerald-500'
                : 'bg-blue-500',
        });
      }
    });
    return items.slice(0, 5);
  }, [complaints]);

  return (
    <PortalLayout
      role="municipality"
      roleLabel={tr('Municipality Portal', language)}
      roleTagBg="bg-emerald-500/25 text-emerald-100"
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
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">{tr('Municipality Dashboard', language)}</h1>
            <p className="text-sm text-slate-600 mt-0.5">
              {tr('See all Waste, Drainage, Traffic, and Government Land complaints in one place', language)}
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: tr('Total Complaints', language), val: complaints.length, bg: 'bg-blue-50 border-blue-100', iconBg: 'bg-[#1D63ED] text-white', icon: <AlertCircle className="w-5 h-5" /> },
              { label: tr('Pending Review', language), val: pendingReview.length, bg: 'bg-amber-50 border-amber-100', iconBg: 'bg-amber-500 text-white', icon: <Clock className="w-5 h-5" /> },
              { label: tr('In Progress', language), val: inProgress.length, bg: 'bg-emerald-50 border-emerald-100', iconBg: 'bg-emerald-600 text-white', icon: <Activity className="w-5 h-5" /> },
              { label: tr('Resolved', language), val: resolved.length, bg: 'bg-violet-50 border-violet-100', iconBg: 'bg-violet-600 text-white', icon: <CheckCircle2 className="w-5 h-5" /> },
            ].map((k) => (
              <div key={k.label} className={`rounded-2xl border p-5 flex items-center gap-4 ${k.bg}`}>
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${k.iconBg}`}>
                  {k.icon}
                </div>
                <div>
                  <div className="font-mono font-bold text-2xl text-slate-900 tabular-nums leading-none">
                    {k.val}
                  </div>
                  <div className="text-xs font-medium text-slate-600 mt-1">{k.label}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Map + Recent Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900">{tr('City Map (Open Issues)', language)}</h2>
                <select
                  value={domainFilter}
                  onChange={(e) => setDomainFilter(e.target.value as IssueDomain | 'All')}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium"
                >
                  <option value="All">{tr('All Domains', language)}</option>
                  {DOMAIN_LIST.map((d) => (
                    <option key={d} value={d}>{trDomain(d, language)}</option>
                  ))}
                </select>
              </div>
              <InteractiveCityMap
                complaints={complaints}
                domainFilter={domainFilter}
                selectedId={selectedMapComplaint?.id}
                onSelectComplaint={(c) => {
                  setSelectedMapComplaint(c);
                  setModalComplaint(c);
                }}
                heightClass="h-[290px]"
                compact
              />
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="text-base font-bold text-slate-900">{tr('Recent Activities', language)}</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('complaints')}
                  className="text-xs font-semibold text-[#1D63ED] hover:underline"
                >
                  {tr('View All', language)} →
                </button>
              </div>
              <div className="space-y-3.5 flex-1">
                {recentFeed.map((item) => (
                  <div key={item.id} className="text-xs border-b border-slate-100 pb-3 last:border-b-0">
                    <p className="text-slate-800 font-medium line-clamp-2">{item.text}</p>
                    <div className="font-mono text-[11px] text-slate-400 mt-1">{item.time}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Department Load + Operations Banner */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 space-y-3.5">
              <h2 className="text-base font-bold text-slate-900">{tr('Department Workload', language)}</h2>
              {[
                { label: tr('Sanitation / Waste', language), domain: 'Waste' as IssueDomain, color: 'bg-emerald-600' },
                { label: trDomain('Drainage', language), domain: 'Drainage' as IssueDomain, color: 'bg-sky-600' },
                { label: trDomain('Traffic', language), domain: 'Traffic' as IssueDomain, color: 'bg-amber-500' },
                { label: trDomain('Government Land', language), domain: 'Government Land' as IssueDomain, color: 'bg-violet-600' },
              ].map((dept) => {
                const count = complaints.filter((c) => c.domain === dept.domain).length;
                const pct = complaints.length ? Math.round((count / complaints.length) * 100) : 0;
                return (
                  <div key={dept.domain} className="grid grid-cols-12 items-center gap-3 text-xs">
                    <span className="col-span-4 sm:col-span-3 font-medium text-slate-700 truncate">
                      {dept.label}
                    </span>
                    <div className="col-span-6 sm:col-span-7 h-2.5 rounded-full bg-slate-100 overflow-hidden">
                      <div className={`h-full rounded-full ${dept.color}`} style={{ width: `${Math.max(10, pct)}%` }} />
                    </div>
                    <span className="col-span-2 text-right font-mono font-semibold text-slate-700 tabular-nums">
                      {count} ({pct}%)
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-100 border border-emerald-200 p-6 flex flex-col justify-center">
              <div className="w-11 h-11 rounded-full bg-emerald-600 text-white flex items-center justify-center mb-3">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">{tr('All departments in one place', language)}</h3>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">
                {tr('Whenever a citizen complains, a contractor posts work, or an inspector checks a site, it shows up here right away.', language)}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 2. GIS Map */}
      {activeTab === 'map' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{tr('GIS Monitoring Map', language)}</h1>
              <p className="text-sm text-slate-600 mt-0.5">{tr('View and filter all urban department issues on one map', language)}</p>
            </div>
            <div className="flex flex-wrap items-center gap-1 bg-slate-200/70 p-1 rounded-lg">
              {(['All', ...DOMAIN_LIST] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setDomainFilter(tab)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                    domainFilter === tab ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab === 'All' ? tr('All', language) : tab === 'Government Land' ? tr('Land', language) : trDomain(tab, language)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-4 gap-5 items-start">
            <div className="xl:col-span-3">
              <InteractiveCityMap
                complaints={complaints}
                domainFilter={domainFilter}
                selectedId={selectedMapComplaint?.id}
                onSelectComplaint={setSelectedMapComplaint}
                showLayerPanel
                heightClass="h-[480px]"
              />
            </div>

            {selectedMapComplaint && (
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500">{tr('Selected Issue', language)}</span>
                  <span className="font-mono text-xs font-semibold text-slate-700">#{selectedMapComplaint.id}</span>
                </div>
                <DomainEvidencePreview
                  domain={selectedMapComplaint.domain}
                  imageUrl={selectedMapComplaint.evidenceDataUrls[0]}
                  caption={tr(selectedMapComplaint.subType, language)}
                  className="w-full h-36"
                />
                <div>
                  <h3 className="text-base font-bold text-slate-900">{selectedMapComplaint.title}</h3>
                  <div className="mt-2 flex items-center gap-2">
                    <StatusText status={selectedMapComplaint.status} />
                  </div>
                </div>
                <div className="text-xs text-slate-600 space-y-1.5 border-t border-slate-100 pt-3">
                  <div><span className="text-slate-400">{tr('Location', language)}:</span> {selectedMapComplaint.location.address}</div>
                  <div><span className="text-slate-400">{tr('Ward', language)}:</span> {selectedMapComplaint.location.ward}</div>
                  <div><span className="text-slate-400">{tr('Contractor', language)}:</span> {selectedMapComplaint.assignedContractorName || tr('Not assigned', language)}</div>
                  <div><span className="text-slate-400">{tr('Deadline', language)}:</span> <span className="font-mono">{selectedMapComplaint.deadline || '—'}</span></div>
                </div>
                <button
                  type="button"
                  onClick={() => setModalComplaint(selectedMapComplaint)}
                  className="w-full py-2.5 rounded-lg bg-[#1D63ED] text-white text-sm font-semibold hover:bg-blue-700"
                >
                  {tr('View Details', language)}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. Incoming Complaints */}
      {activeTab === 'complaints' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{tr('Incoming Complaints', language)}</h1>
              <p className="text-sm text-slate-600 mt-0.5">{tr('All new complaints from Waste, Drainage, Traffic, and Land', language)}</p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={tr('Search ID, street, or type...', language)}
                className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1 bg-slate-200/70 p-1 rounded-lg w-fit">
            {(['All', ...DOMAIN_LIST] as const).map((tab) => {
              const count = tab === 'All' ? complaints.length : complaints.filter((c) => c.domain === tab).length;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setDomainFilter(tab)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                    domainFilter === tab ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab === 'All' ? tr('All', language) : tab === 'Government Land' ? tr('Land', language) : trDomain(tab, language)} ({count})
                </button>
              );
            })}
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[780px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">{tr('ID', language)}</th>
                  <th className="px-4 py-3">{tr('Issue Type', language)}</th>
                  <th className="px-4 py-3">{tr('Location', language)}</th>
                  <th className="px-4 py-3">{tr('Reported On', language)}</th>
                  <th className="px-4 py-3">{tr('Priority', language)}</th>
                  <th className="px-4 py-3">{tr('Status', language)}</th>
                  <th className="px-4 py-3 text-right">{tr('Action', language)}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTable.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-800 whitespace-nowrap">
                      #{c.id}
                    </td>
                    <td className="px-4 py-3">
                      <DomainLabel domain={c.domain} />
                      <div className="text-xs text-slate-500 mt-0.5 line-clamp-1 max-w-[200px]">{tr(c.subType, language)}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700 max-w-[180px] truncate">{c.location.address}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500 whitespace-nowrap">{c.reportedAt}</td>
                    <td className="px-4 py-3"><PriorityText priority={c.priority} /></td>
                    <td className="px-4 py-3"><StatusText status={c.status} /></td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                      <button
                        type="button"
                        onClick={() => setModalComplaint(c)}
                        className="text-xs font-semibold text-[#1D63ED] hover:underline"
                      >
                        {tr('View', language)}
                      </button>
                      {(c.status === 'Pending' || c.status === 'Under Review') && (
                        <button
                          type="button"
                          onClick={() => updateComplaintStatus(c.id, 'Verified', 'municipality', 'Verified from incoming queue.')}
                          className="text-xs font-semibold text-emerald-700 hover:underline"
                        >
                          {tr('Verify', language)}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. Verification Queue */}
      {activeTab === 'verification' && (
        <div className="space-y-5">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{tr('Verification Queue', language)}</h1>
            <p className="text-sm text-slate-600 mt-0.5">{tr('Check new citizen complaints before giving them to a contractor', language)}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pendingReview.length === 0 ? (
              <div className="md:col-span-2 bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
                {tr('All incoming complaints are verified.', language)}
              </div>
            ) : (
              pendingReview.map((c) => (
                <div key={c.id} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-xs text-slate-500 flex items-center gap-2">
                      <span className="font-mono font-semibold text-slate-800">#{c.id}</span>
                      <span>·</span>
                      <DomainLabel domain={c.domain} />
                    </div>
                    <PriorityText priority={c.priority} />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{c.title}</h3>
                  <p className="text-sm text-slate-600 line-clamp-2">{c.description}</p>
                  <div className="text-xs text-slate-500">{c.location.address} · {c.location.ward}</div>
                  <div className="pt-2 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => updateComplaintStatus(c.id, 'Verified', 'municipality', 'Verified and approved for contractor allocation.')}
                      className="px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                    >
                      {tr('Verify Complaint', language)}
                    </button>
                    <button
                      type="button"
                      onClick={() => updateComplaintStatus(c.id, 'Under Review', 'municipality', 'Marked under field review.')}
                      className="px-3.5 py-2 rounded-lg bg-slate-100 text-slate-800 text-xs font-semibold hover:bg-slate-200"
                    >
                      {tr('Mark Under Review', language)}
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalComplaint(c)}
                      className="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50"
                    >
                      {tr('Inspect Details', language)}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 5. Contractor Assignment */}
      {activeTab === 'assign' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <form onSubmit={handleAssignSubmit} className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{tr('Assign Contractor', language)}</h1>
              <p className="text-sm text-slate-600 mt-0.5">{tr('Give checked complaints to a contractor with a deadline', language)}</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">{tr('Complaint Details', language)}</label>
              <select
                value={assignId}
                onChange={(e) => {
                  const id = e.target.value;
                  setAssignId(id);
                  const comp = complaints.find((x) => x.id === id);
                  if (comp) {
                    setAssignPriority(comp.priority);
                    setAssignScope(comp.workScope || `Resolve ${comp.subType.toLowerCase()} at ${comp.location.address}`);
                  }
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {complaints.map((c) => (
                  <option key={c.id} value={c.id}>
                    #{c.id} - {trDomain(c.domain, language)}: {c.title} ({trStatus(c.status, language)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">{tr('Work Scope', language)}</label>
              <input
                type="text"
                value={assignScope}
                onChange={(e) => setAssignScope(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">{tr('Select Contractor', language)}</label>
                <select
                  value={assignContractorId}
                  onChange={(e) => setAssignContractorId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {contractors.map((ctr) => (
                    <option key={ctr.id} value={ctr.id}>
                      {ctr.name} ({ctr.specialty.map((sp) => trDomain(sp, language)).join(', ')})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">{tr('Deadline', language)}</label>
                <input
                  type="date"
                  value={assignDeadline}
                  onChange={(e) => setAssignDeadline(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">{tr('Priority Override', language)}</label>
              <select
                value={assignPriority}
                onChange={(e) => setAssignPriority(e.target.value as PriorityLevel)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {PRIORITY_OPTIONS.map((p) => (
                  <option key={p} value={p}>{trPriority(p, language)}</option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-[#1D63ED] text-white text-sm font-semibold hover:bg-blue-700 transition-colors"
            >
              {tr('Assign Work', language)}
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900">{tr('Approved Contractors', language)}</h2>
            {assignSuccessId && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-center space-y-1">
                <CheckCircle2 className="w-7 h-7 text-emerald-600 mx-auto" />
                <div className="text-sm font-bold text-emerald-900">{tr('Work assignment successful!', language)}</div>
                <div className="text-xs text-emerald-700 font-mono">#{assignSuccessId} {tr('sent to Contractor Portal', language)}</div>
              </div>
            )}
            <div className="divide-y divide-slate-100">
              {contractors.map((ctr) => (
                <div key={ctr.id} className="py-3 text-xs space-y-0.5">
                  <div className="font-semibold text-slate-900 text-sm">{ctr.name}</div>
                  <div className="text-slate-500">{ctr.specialty.map((sp) => trDomain(sp, language)).join(' · ')}</div>
                  <div className="text-slate-500 font-mono">{tr('Rating', language)} {ctr.rating} · {ctr.contactPerson}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 6. Work Monitoring & Approval */}
      {activeTab === 'monitoring' && monitoredComplaint && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{tr('Work Monitoring', language)}</h1>
              <p className="text-sm text-slate-600 mt-0.5">{tr('Track contractor daily progress and approve completed work', language)}</p>
            </div>
            <select
              value={monitoredComplaint.id}
              onChange={(e) => setMonitorId(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium max-w-sm"
            >
              {complaints.map((c) => (
                <option key={c.id} value={c.id}>
                  #{c.id} - {c.title} ({c.progressPercent}%)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
              <div className="flex flex-wrap items-center gap-6">
                <CircularProgressRing percent={monitoredComplaint.progressPercent} size={132} strokeWidth={12} />
                <div className="space-y-1.5">
                  <div className="font-mono text-xs text-slate-500">#{monitoredComplaint.id}</div>
                  <h2 className="text-xl font-bold text-slate-900">{monitoredComplaint.title}</h2>
                  <div className="text-xs text-slate-600">
                    {tr('Contractor', language)}: <strong>{monitoredComplaint.assignedContractorName || tr('Not assigned', language)}</strong>
                  </div>
                  <div className="text-xs text-slate-600 font-mono">
                    {monitoredComplaint.completedValue} / {monitoredComplaint.targetValue} {tr(monitoredComplaint.unit, language)} · {tr('Deadline', language)}: {monitoredComplaint.deadline || '—'}
                  </div>
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => setModalComplaint(monitoredComplaint)}
                      className="px-3 py-1.5 rounded-lg bg-[#1D63ED] text-white text-xs font-semibold hover:bg-blue-700"
                    >
                      {tr('View Evidence & Details', language)}
                    </button>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-5">
                <AIProgressAuditorPanel complaint={monitoredComplaint} />
              </div>

              <div className="border-t border-slate-100 pt-5">
                <ProgressPhotoGallery
                  complaint={monitoredComplaint}
                  inspections={inspections}
                  title={tr('Daily Progress & Site Photo Gallery', language)}
                  showComparison
                />
              </div>

              <div className="border-t border-slate-100 pt-5">
                <h3 className="text-sm font-bold text-slate-900 mb-3">{tr('Daily Progress Log', language)}</h3>
                <div className="space-y-3">
                  {monitoredComplaint.updates.map((u) => {
                    const imgs =
                      u.photoUrls && u.photoUrls.length > 0
                        ? u.photoUrls
                        : u.photoDataUrl
                          ? [u.photoDataUrl]
                          : [];
                    return (
                      <div key={u.id} className="flex items-start gap-2.5 text-sm pb-2.5 border-b border-slate-100 last:border-b-0 last:pb-0">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <div className="flex-1 min-w-0 space-y-1">
                          <div>
                            <span className="font-medium text-slate-800">{u.authorName}:</span>{' '}
                            <span className="text-slate-600">{u.message}</span>
                            {typeof u.percentAfter === 'number' && (
                              <span className="ml-2 font-mono text-[11px] font-bold text-[#1D63ED] bg-blue-50 px-1.5 py-0.5 rounded">
                                {u.percentAfter}%
                              </span>
                            )}
                            <div className="text-[11px] font-mono text-slate-400">{u.timestamp}</div>
                          </div>
                          {imgs.length > 0 && (
                            <div className="flex flex-wrap gap-2 pt-1">
                              {imgs.map((url, idx) => (
                                <div key={idx} className="w-28">
                                  <DomainEvidencePreview
                                    domain={monitoredComplaint.domain}
                                    imageUrl={url}
                                    caption={u.photoLabels[idx] || `${tr('Live photo', language)} #${idx + 1}`}
                                    className="w-full h-18"
                                  />
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-emerald-200 p-5 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div className="font-bold text-slate-900">{tr('Approve Work', language)}</div>
                <p className="text-xs text-slate-500">{tr('Mark this complaint resolved and notify the citizen', language)}</p>
                <button
                  type="button"
                  onClick={() => approveWork(monitoredComplaint.id)}
                  className="w-full py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
                >
                  {tr('Approve & Close', language)}
                </button>
              </div>

              <div className="bg-white rounded-2xl border border-rose-200 p-5 space-y-3">
                <div className="flex items-center gap-2 text-rose-700 font-bold text-sm">
                  <AlertTriangle className="w-4 h-4" />
                  {tr('Request More Work', language)}
                </div>
                <textarea
                  rows={2}
                  value={reworkNote}
                  onChange={(e) => setReworkNote(e.target.value)}
                  placeholder={tr('Specify pending sections or quality fixes...', language)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!reworkNote.trim()) return;
                    requestMoreWork(monitoredComplaint.id, reworkNote.trim());
                    setReworkNote('');
                  }}
                  className="w-full py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm font-semibold hover:bg-rose-100"
                >
                  {tr('Send Back to Contractor', language)}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 7. Dispute Management */}
      {activeTab === 'disputes' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{tr('Dispute Management', language)}</h1>
              <p className="text-sm text-slate-600 mt-0.5">
                {tr('Send an inspector when citizen and contractor disagree on work progress, check their live photo report, and close or send back the work', language)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1 bg-slate-200/70 p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setDisputeSubTab('active')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                  disputeSubTab === 'active'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tr('Active Disputes', language)} ({disputed.length})
              </button>
              <button
                type="button"
                onClick={() => setDisputeSubTab('reports')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                  disputeSubTab === 'reports'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tr('Inspector Reports', language)} ({inspections.length})
              </button>
              <button
                type="button"
                onClick={() => setDisputeSubTab('inspect')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                  disputeSubTab === 'inspect'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tr('Inspect Any Work', language)} ({inspectableWorks.length})
              </button>
            </div>
          </div>

          {/* Sub-Tab 1: Active Disputes */}
          {disputeSubTab === 'active' && (
            <>
              {disputed.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-10 text-center space-y-4">
                  <div className="w-12 h-12 rounded-full bg-violet-100 text-violet-700 flex items-center justify-center mx-auto">
                    <Scale className="w-6 h-6" />
                  </div>
                  <div className="space-y-1 max-w-md mx-auto">
                    <h3 className="text-base font-bold text-slate-900">{tr('No Open Disputes Right Now', language)}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {tr('Older disputes might already be solved. You can pick any running work to send for inspection, or check the inspector reports already sent in.', language)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setDisputeSubTab('inspect')}
                      className="px-4 py-2 rounded-lg bg-violet-700 text-white text-xs font-semibold hover:bg-violet-800 transition-colors"
                    >
                      {tr('Inspect an Active Work', language)} →
                    </button>
                    <button
                      type="button"
                      onClick={() => setDisputeSubTab('reports')}
                      className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50"
                    >
                      {tr('View Inspector Reports', language)} ({inspections.length})
                    </button>
                    <button
                      type="button"
                      onClick={restoreSampleDispute}
                      className="px-4 py-2 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 text-xs font-semibold hover:bg-amber-100"
                    >
                      {tr('Restore Sample Dispute', language)} (#URB-1021)
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  {disputed.map((c) => {
                    const inspectorReportReady = Boolean(c.dispute?.inspectorReportSubmitted);
                    const inspectorAssigned = Boolean(c.assignedInspectorName);
                    const linkedReport = inspections.find((r) => r.complaintId === c.id);
                    return (
                      <div key={c.id} className="bg-white rounded-2xl border border-rose-200 p-6 space-y-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2 text-xs">
                              <span className="font-mono font-bold text-rose-700">#{c.id}</span>
                              <span>·</span>
                              <DomainLabel domain={c.domain} />
                            </div>
                            <h3 className="text-lg font-bold text-slate-900 mt-0.5">{c.title}</h3>
                            <div className="text-xs text-slate-500 mt-0.5">{c.location.address} · {c.location.ward}</div>
                          </div>
                          <StatusText status={c.status} />
                        </div>

                        {/* 3-Step Verification Workflow Strip */}
                        <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-semibold">
                          <div className="rounded-lg bg-rose-50 border border-rose-200 py-2 px-2 text-rose-800">
                            1. {tr('Dispute Flagged', language)} ✓
                          </div>
                          <div
                            className={`rounded-lg border py-2 px-2 ${
                              inspectorAssigned
                                ? 'bg-violet-50 border-violet-200 text-violet-800'
                                : 'bg-slate-50 border-slate-200 text-slate-500'
                            }`}
                          >
                            2. {inspectorAssigned ? `${tr('Inspector Assigned', language)} ✓` : tr('Assign Inspector', language)}
                          </div>
                          <div
                            className={`rounded-lg border py-2 px-2 ${
                              inspectorReportReady
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                : 'bg-amber-50 border-amber-200 text-amber-800'
                            }`}
                          >
                            3. {inspectorReportReady ? `${tr('Inspector Report Received', language)} ✓` : tr('Awaiting Inspector Report', language)}
                          </div>
                        </div>

                        {/* 3-Column Comparison: Contractor vs Citizen vs Inspector Report */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                          <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 space-y-2">
                            <div className="text-xs font-bold text-amber-800">{tr('Contractor Claim', language)}</div>
                            <div className="font-mono text-2xl font-bold text-slate-900">
                              {c.dispute?.contractorClaimPercent ?? c.progressPercent}% {tr('Complete', language)}
                            </div>
                            <div className="text-xs text-slate-600">{c.assignedContractorName || tr('Unassigned', language)}</div>
                            {c.evidenceDataUrls[0] && (
                              <img
                                src={c.evidenceDataUrls[0]}
                                alt={tr('Site baseline', language)}
                                className="w-full h-24 object-cover rounded-lg border border-amber-200"
                              />
                            )}
                          </div>

                          <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 space-y-2">
                            <div className="text-xs font-bold text-rose-800">{tr('Citizen Dispute Report', language)}</div>
                            {typeof c.dispute?.citizenEstimatedPercent === 'number' ? (
                              <div className="font-mono text-2xl font-bold text-rose-700">
                                {c.dispute.citizenEstimatedPercent}% {tr('Actual', language)}
                              </div>
                            ) : (
                              <div className="text-sm font-bold text-rose-700">{tr('Incomplete Flagged', language)}</div>
                            )}
                            <p className="text-xs text-slate-700 leading-relaxed">
                              {c.dispute?.citizenReportSummary}
                            </p>
                            {c.dispute?.citizenPhotoDataUrl && (
                              <img
                                src={c.dispute.citizenPhotoDataUrl}
                                alt={tr('Citizen live dispute evidence', language)}
                                className="w-full h-24 object-cover rounded-lg border border-rose-200"
                              />
                            )}
                          </div>

                          <div
                            className={`rounded-xl border p-4 space-y-2 ${
                              inspectorReportReady
                                ? 'bg-emerald-50 border-emerald-200'
                                : 'bg-slate-50 border-slate-200'
                            }`}
                          >
                            <div
                              className={`text-xs font-bold ${
                                inspectorReportReady ? 'text-emerald-800' : 'text-slate-600'
                              }`}
                            >
                              {tr('Inspector Verification Report', language)}
                            </div>
                            {inspectorReportReady ? (
                              <>
                                <div className="font-mono text-2xl font-bold text-emerald-700">
                                  {c.dispute?.verifiedPercent ?? linkedReport?.verifiedProgress ?? c.progressPercent}% {tr('Verified', language)}
                                </div>
                                <p className="text-xs text-slate-700 leading-relaxed">
                                  {c.dispute?.inspectorRecommendation || linkedReport?.remarks}
                                </p>
                                <div className="text-[11px] font-mono text-slate-500">
                                  {c.assignedInspectorName || linkedReport?.inspectorName} · {c.dispute?.inspectorVerifiedAt || linkedReport?.submittedAt}
                                </div>
                                {(c.dispute?.inspectorLiveLocation || linkedReport?.liveLocation) && (
                                  <div className="text-[11px] text-emerald-800">
                                    {c.dispute?.inspectorLiveLocation || linkedReport?.liveLocation}
                                  </div>
                                )}
                                {(c.dispute?.inspectorLivePhotoDataUrl || linkedReport?.livePhotoDataUrl) && (
                                  <img
                                    src={c.dispute?.inspectorLivePhotoDataUrl || linkedReport?.livePhotoDataUrl}
                                    alt={tr('Inspector live verification photo', language)}
                                    className="w-full h-24 object-cover rounded-lg border border-emerald-200"
                                  />
                                )}
                              </>
                            ) : (
                              <div className="text-xs text-slate-500 py-3 space-y-1">
                                <div className="font-semibold text-slate-700">{tr('Awaiting Inspector Report', language)}</div>
                                <p>{tr('Use the Inspect panel below to assign an inspector. Once submitted with live camera proof, the report appears here automatically.', language)}</p>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Assign / Dispatch Inspector Panel */}
                        <div className="rounded-xl bg-violet-50/70 border border-violet-200 p-4 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="text-xs font-bold text-violet-900 flex items-center gap-1.5">
                              <ShieldCheck className="w-4 h-4 text-violet-700" />
                              {tr('Inspect: Assign Inspector for Site Check', language)}
                            </div>
                            <span className="text-xs font-medium text-violet-800">
                              {tr('Assigned', language)}: <strong>{c.assignedInspectorName || tr('Unassigned', language)}</strong>
                              {c.inspectionDate ? ` · ${tr('Visit', language)} ${c.inspectionDate}` : ''}
                            </span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <select
                              value={disputeInspectorId}
                              onChange={(e) => setDisputeInspectorId(e.target.value)}
                              className="rounded-lg border border-violet-200 bg-white px-3 py-2 text-xs font-medium"
                            >
                              {inspectors.map((ins) => (
                                <option key={ins.id} value={ins.id}>
                                  {ins.name} ({ins.designation})
                                </option>
                              ))}
                            </select>
                            <input
                              type="date"
                              value={disputeVisitDate}
                              onChange={(e) => setDisputeVisitDate(e.target.value)}
                              className="rounded-lg border border-violet-200 bg-white px-3 py-2 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const visitFmt = new Date(disputeVisitDate).toLocaleDateString('en-GB', {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric',
                                });
                                assignInspector(c.id, disputeInspectorId, visitFmt, disputeAssignNote);
                              }}
                              className="px-4 py-2 rounded-lg bg-violet-700 text-white text-xs font-bold hover:bg-violet-800 transition-colors"
                            >
                              {tr('Inspect / Send to Inspector', language)}
                            </button>
                          </div>
                          <input
                            type="text"
                            value={disputeAssignNote}
                            onChange={(e) => setDisputeAssignNote(e.target.value)}
                            placeholder={tr('Instructions for site verification (live camera photo required)...', language)}
                            className="w-full rounded-lg border border-violet-200 bg-white px-3 py-1.5 text-xs"
                          />
                        </div>

                        {/* Photo Progress Check */}
                        <AIProgressAuditorPanel complaint={c} />

                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => approveWork(c.id, 'Dispute closed by Municipality after inspector report review.')}
                            className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                          >
                            {tr('Approve & Resolve', language)}
                          </button>
                          <button
                            type="button"
                            onClick={() => requestMoreWork(c.id, 'Rework ordered following inspector dispute review.')}
                            className="px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                          >
                            {tr('Order Contractor Rework', language)}
                          </button>
                          <button
                            type="button"
                            onClick={() => setModalComplaint(c)}
                            className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50"
                          >
                            {tr('Open Case File', language)}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* Sub-Tab 2: Inspector Reports Received */}
          {disputeSubTab === 'reports' && (
            <div className="space-y-4">
              {inspections.length === 0 && reportedDisputes.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
                  {tr('No inspector verification reports have been submitted yet.', language)}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {inspections.map((rep) => {
                    const comp = complaints.find((x) => x.id === rep.complaintId);
                    return (
                      <div key={rep.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <span className="font-mono text-xs font-bold text-[#1D63ED]">#{rep.complaintId}</span>
                            <h3 className="text-sm font-bold text-slate-900 mt-0.5">
                              {comp?.title || rep.complaintId}
                            </h3>
                            <div className="text-xs text-slate-500">
                              {tr('Inspector', language)}: <strong>{rep.inspectorName}</strong> · {rep.submittedAt}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="font-mono text-xl font-bold text-emerald-700">{rep.verifiedProgress}%</div>
                            <div className="text-[10px] font-semibold text-slate-500 uppercase">{tr('Verified', language)}</div>
                          </div>
                        </div>

                        <div className="text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-100 rounded-lg px-3 py-2">
                          {tr(rep.finalDecision, language)}
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">{rep.remarks}</p>

                        {rep.liveLocation && (
                          <div className="text-[11px] font-mono text-slate-500">
                            {tr('Location', language)}: {rep.liveLocation}
                          </div>
                        )}

                        {rep.livePhotoDataUrl && (
                          <img
                            src={rep.livePhotoDataUrl}
                            alt={`Live inspection photo for #${rep.complaintId}`}
                            className="w-full h-36 object-cover rounded-xl border border-slate-200"
                          />
                        )}

                        {comp && (
                          <div className="flex flex-wrap gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setModalComplaint(comp)}
                              className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50"
                            >
                              {tr('View Case File', language)}
                            </button>
                            {comp.status !== 'Resolved' && (
                              <button
                                type="button"
                                onClick={() => approveWork(comp.id, `Approved based on Inspector ${rep.inspectorName}'s report.`)}
                                className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                              >
                                {tr('Approve Work', language)}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Sub-Tab 3: Inspect Any Active Work (Dispatch directly from Dispute Management) */}
          {disputeSubTab === 'inspect' && (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">{tr('Send Any Work for Inspector Verification', language)}</h2>
                  <p className="text-xs text-slate-500">
                    {tr('Click Inspect to flag a case, assign an inspector, and receive their live camera report back here', language)}
                  </p>
                </div>
                <input
                  type="date"
                  value={disputeVisitDate}
                  onChange={(e) => setDisputeVisitDate(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>

              {inspectableWorks.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  {tr('All active works are either resolved or already in dispute inspection.', language)}
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {inspectableWorks.map((c) => {
                    const chosenInsp = inspectRowInspector[c.id] || inspectors[0]?.id || 'ins-p1';
                    return (
                      <div key={c.id} className="p-4 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-50/70">
                        <div className="min-w-[220px] flex-1 space-y-0.5">
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-mono font-bold text-slate-800">#{c.id}</span>
                            <DomainLabel domain={c.domain} />
                            <StatusText status={c.status} />
                          </div>
                          <div className="text-sm font-bold text-slate-900">{c.title}</div>
                          <div className="text-xs text-slate-500">
                            {c.location.address} · {tr('Progress', language)}: <strong className="font-mono">{c.progressPercent}%</strong>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={chosenInsp}
                            onChange={(e) =>
                              setInspectRowInspector((prev) => ({ ...prev, [c.id]: e.target.value }))
                            }
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium"
                          >
                            {inspectors.map((ins) => (
                              <option key={ins.id} value={ins.id}>
                                {ins.name}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => {
                              const visitFmt = new Date(disputeVisitDate).toLocaleDateString('en-GB', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              });
                              sendToDisputeInspection(
                                c.id,
                                chosenInsp,
                                visitFmt,
                                disputeAssignNote,
                                'Municipality ordered field inspection to verify reported progress with live photo.'
                              );
                              setDisputeSubTab('active');
                            }}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-violet-700 text-white text-xs font-bold hover:bg-violet-800 transition-colors"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            {tr('Inspect', language)}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 8. Reports */}
      {activeTab === 'reports' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{tr('Department Reports', language)}</h1>
              <p className="text-sm text-slate-600 mt-0.5">{tr('Simple summary of all complaints and work done, ready to download as CSV', language)}</p>
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1D63ED] text-white text-sm font-semibold hover:bg-blue-700"
            >
              <Download className="w-4 h-4" />
              {tr('Export CSV Report', language)}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h2 className="text-base font-bold text-slate-900">{tr('Complaints by Department', language)}</h2>
              {DOMAIN_LIST.map((d) => {
                const count = complaints.filter((c) => c.domain === d).length;
                const avg =
                  count > 0
                    ? Math.round(
                        complaints.filter((c) => c.domain === d).reduce((s, x) => s + x.progressPercent, 0) / count
                      )
                    : 0;
                return (
                  <div key={d} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-slate-800">{trDomain(d, language)}</span>
                      <span className="font-mono text-slate-500 tabular-nums">
                        {count} {tr('records', language)} · {avg}% {tr('avg progress', language)}
                      </span>
                    </div>
                    <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-[#1D63ED] rounded-full" style={{ width: `${Math.max(8, avg)}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h2 className="text-base font-bold text-slate-900">{tr('Resolution Snapshot', language)}</h2>
              <div className="grid grid-cols-2 gap-4 text-center">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                    {Math.round(
                      complaints.reduce((s, c) => s + c.progressPercent, 0) / Math.max(1, complaints.length)
                    )}
                    %
                  </div>
                  <div className="text-xs text-slate-500 mt-1">{tr('Average Progress', language)}</div>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="font-mono text-2xl font-bold text-emerald-700 tabular-nums">
                    {resolved.length}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">{tr('Fully Resolved', language)}</div>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="font-mono text-2xl font-bold text-amber-700 tabular-nums">
                    {inProgress.length}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">{tr('Active Field Works', language)}</div>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="font-mono text-2xl font-bold text-rose-700 tabular-nums">
                    {disputed.length}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">{tr('Open Disputes', language)}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 9. Settings */}
      {activeTab === 'settings' && (
        <div className="max-w-2xl space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{tr('Municipal Settings', language)}</h1>
            <p className="text-sm text-slate-600 mt-0.5">{tr('Set town name, time limits for each priority, and basic rules', language)}</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">{tr('Municipality Display Location', language)}</label>
              <input
                type="text"
                value={settings.cityLabel}
                onChange={(e) => updateSettings({ cityLabel: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{tr('High Priority Time Limit (hrs)', language)}</label>
                <input
                  type="number"
                  value={settings.slaHighPriorityHours}
                  onChange={(e) => updateSettings({ slaHighPriorityHours: Number(e.target.value) || 48 })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{tr('Medium Time Limit (hrs)', language)}</label>
                <input
                  type="number"
                  value={settings.slaMediumPriorityHours}
                  onChange={(e) => updateSettings({ slaMediumPriorityHours: Number(e.target.value) || 96 })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{tr('Low Time Limit (hrs)', language)}</label>
                <input
                  type="number"
                  value={settings.slaLowPriorityHours}
                  onChange={(e) => updateSettings({ slaLowPriorityHours: Number(e.target.value) || 168 })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                />
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-100">
              <label className="flex items-center justify-between text-sm text-slate-700 cursor-pointer">
                <span>{tr('Require Inspector verification before final close', language)}</span>
                <input
                  type="checkbox"
                  checked={settings.requireInspectorBeforeClose}
                  onChange={(e) => updateSettings({ requireInspectorBeforeClose: e.target.checked })}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
              </label>
              <label className="flex items-center justify-between text-sm text-slate-700 cursor-pointer">
                <span>{tr('Send complaints to the right department automatically', language)}</span>
                <input
                  type="checkbox"
                  checked={settings.autoAssignByDomain}
                  onChange={(e) => updateSettings({ autoAssignByDomain: e.target.checked })}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
              </label>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-500">{tr('Put back the original sample complaints', language)}</span>
              <button
                type="button"
                onClick={resetDemoData}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {tr('Reset Demo Data', language)}
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'notifications' && <NotificationsView role="municipality" />}

      <ComplaintDetailModal complaint={modalComplaint} onClose={() => setModalComplaint(null)} />
    </PortalLayout>
  );
};
