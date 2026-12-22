import React, { useMemo, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Clock,
  Expand,
  MapPin,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Complaint, InspectionReport, PortalRole } from '../types/civic';
import { DomainEvidencePreview } from './DomainIllustration';
import { useCivic } from '../context/CivicContext';
import { tr } from '../data/i18n/translate';

export type MediaCategory = 'initial' | 'progress' | 'inspector' | 'dispute';

export interface UnifiedMediaItem {
  id: string;
  category: MediaCategory;
  categoryLabel: string;
  authorRole: PortalRole;
  authorName: string;
  caption: string;
  timestamp: string;
  location?: string;
  imageUrl?: string;
  capturedLive?: boolean;
  progressPercent?: number;
  progressDeltaLabel?: string;
}

const CATEGORY_STYLES: Record<MediaCategory, string> = {
  initial: 'bg-slate-900/80 text-white',
  progress: 'bg-[#1D63ED] text-white',
  inspector: 'bg-emerald-700 text-white',
  dispute: 'bg-rose-600 text-white',
};

/**
 * Single source of truth collecting every photo and site progress record
 * (initial report, daily contractor updates, citizen dispute proof,
 * and inspector verification reports) for a complaint.
 */
export function collectComplaintMedia(
  complaint: Complaint,
  inspections: InspectionReport[] = []
): UnifiedMediaItem[] {
  const items: UnifiedMediaItem[] = [];
  const seenUrls = new Set<string>();

  const pushUnique = (item: UnifiedMediaItem) => {
    if (item.imageUrl) {
      if (seenUrls.has(item.imageUrl)) return;
      seenUrls.add(item.imageUrl);
    }
    items.push(item);
  };

  // 1. Initial complaint photos / captions
  if (complaint.evidenceDataUrls.length > 0) {
    complaint.evidenceDataUrls.forEach((url, idx) => {
      pushUnique({
        id: `init-${idx}`,
        category: 'initial',
        categoryLabel: 'Initial Report',
        authorRole: complaint.reportedByRole,
        authorName: complaint.reportedBy,
        caption: complaint.evidenceCaptions[idx] || `Initial site photo #${idx + 1}`,
        timestamp: complaint.reportedAt,
        location: `${complaint.location.address} (${complaint.location.lat}, ${complaint.location.lng})`,
        imageUrl: url,
        capturedLive: true,
        progressPercent: 0,
      });
    });
  } else {
    const captions =
      complaint.evidenceCaptions.length > 0
        ? complaint.evidenceCaptions
        : ['Initial reported site condition'];
    captions.forEach((cap, idx) => {
      pushUnique({
        id: `init-cap-${idx}`,
        category: 'initial',
        categoryLabel: 'Initial Report',
        authorRole: complaint.reportedByRole,
        authorName: complaint.reportedBy,
        caption: cap,
        timestamp: complaint.reportedAt,
        location: complaint.location.address,
        progressPercent: 0,
      });
    });
  }

  // 2. Every activity update with photos (contractor daily progress, inspector, citizen dispute)
  complaint.updates.forEach((upd) => {
    const urls =
      upd.photoUrls && upd.photoUrls.length > 0
        ? upd.photoUrls
        : upd.photoDataUrl
          ? [upd.photoDataUrl]
          : [];

    const category: MediaCategory =
      upd.authorRole === 'inspector'
        ? 'inspector'
        : upd.authorRole === 'citizen' && upd.message.toLowerCase().includes('dispute')
          ? 'dispute'
          : upd.authorRole === 'contractor'
            ? 'progress'
            : 'initial';

    const categoryLabel =
      category === 'inspector'
        ? 'Inspector Check'
        : category === 'dispute'
          ? 'Dispute Proof'
          : category === 'progress'
            ? 'Daily Progress'
            : 'Status Update';

    const deltaLabel =
      typeof upd.progressAdded === 'number' && upd.progressAdded > 0
        ? `+${upd.progressAdded} ${complaint.unit}`
        : undefined;

    if (urls.length > 0) {
      urls.forEach((url, idx) => {
        pushUnique({
          id: `${upd.id}-img-${idx}`,
          category,
          categoryLabel,
          authorRole: upd.authorRole,
          authorName: upd.authorName,
          caption: upd.photoLabels[idx] || upd.message,
          timestamp: upd.timestamp,
          location: upd.photoLocations?.[idx] || complaint.location.address,
          imageUrl: url,
          capturedLive: upd.capturedLive ?? true,
          progressPercent: upd.percentAfter,
          progressDeltaLabel: deltaLabel,
        });
      });
    } else if (
      (upd.photoLabels && upd.photoLabels.length > 0) ||
      (upd.authorRole === 'contractor' && typeof upd.percentAfter === 'number')
    ) {
      // Surface contractor daily milestones even if older seeded data lacked raw image bytes
      const fallbackCaption = upd.photoLabels[0] || upd.message;
      pushUnique({
        id: `${upd.id}-meta`,
        category,
        categoryLabel,
        authorRole: upd.authorRole,
        authorName: upd.authorName,
        caption: fallbackCaption,
        timestamp: upd.timestamp,
        location: complaint.location.address,
        capturedLive: upd.capturedLive,
        progressPercent: upd.percentAfter,
        progressDeltaLabel: deltaLabel,
      });
    }
  });

  // 3. Explicit dispute proof photos (if not already added from updates)
  if (complaint.dispute?.citizenPhotoDataUrl) {
    pushUnique({
      id: `dispute-citizen-${complaint.id}`,
      category: 'dispute',
      categoryLabel: 'Dispute Proof',
      authorRole: 'citizen',
      authorName: complaint.dispute.raisedBy,
      caption: complaint.dispute.citizenReportSummary,
      timestamp: complaint.dispute.raisedAt,
      location: complaint.location.address,
      imageUrl: complaint.dispute.citizenPhotoDataUrl,
      capturedLive: true,
      progressPercent: complaint.dispute.citizenEstimatedPercent,
    });
  }

  if (complaint.dispute?.inspectorLivePhotoDataUrl) {
    pushUnique({
      id: `dispute-inspector-${complaint.id}`,
      category: 'inspector',
      categoryLabel: 'Inspector Check',
      authorRole: 'inspector',
      authorName: complaint.assignedInspectorName || 'Field Inspector',
      caption: complaint.dispute.inspectorRecommendation || 'Live dispute verification photo',
      timestamp: complaint.dispute.inspectorVerifiedAt || complaint.inspectionDate || '',
      location: complaint.dispute.inspectorLiveLocation || complaint.location.address,
      imageUrl: complaint.dispute.inspectorLivePhotoDataUrl,
      capturedLive: true,
      progressPercent: complaint.dispute.verifiedPercent,
    });
  }

  // 4. Formal Inspection Reports tied to this complaint
  inspections
    .filter((r) => r.complaintId === complaint.id)
    .forEach((rep) => {
      const urls =
        rep.livePhotoUrls && rep.livePhotoUrls.length > 0
          ? rep.livePhotoUrls
          : rep.livePhotoDataUrl
            ? [rep.livePhotoDataUrl]
            : [];
      urls.forEach((url, idx) => {
        pushUnique({
          id: `${rep.id}-img-${idx}`,
          category: 'inspector',
          categoryLabel: 'Inspector Check',
          authorRole: 'inspector',
          authorName: `${rep.inspectorName} (Inspector)`,
          caption: `${rep.finalDecision}: ${rep.remarks}`,
          timestamp: rep.submittedAt,
          location: rep.liveLocation || complaint.location.address,
          imageUrl: url,
          capturedLive: true,
          progressPercent: rep.verifiedProgress,
        });
      });
    });

  return items;
}

export const PhotoLightboxModal: React.FC<{
  items: UnifiedMediaItem[];
  index: number;
  domain: Complaint['domain'];
  onClose: () => void;
  onChangeIndex: (next: number) => void;
}> = ({ items, index, domain, onClose, onChangeIndex }) => {
  const { language } = useCivic();
  const item = items[index];
  if (!item) return null;

  const hasPrev = index > 0;
  const hasNext = index < items.length - 1;

  return (
    <div
      className="fixed inset-0 z-[90] bg-slate-950/90 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl border border-slate-700/40"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3 bg-[#0C2340] text-white flex items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className={`px-2 py-0.5 rounded font-semibold ${CATEGORY_STYLES[item.category]}`}>
              {tr(item.categoryLabel, language)}
            </span>
            {typeof item.progressPercent === 'number' && (
              <span className="font-mono font-bold text-yellow-300">
                {item.progressPercent}% {tr('Completed', language)}
              </span>
            )}
            <span className="text-slate-300 font-mono">
              {index + 1} / {items.length}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10"
            aria-label="Close photo preview"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="relative bg-slate-900 flex items-center justify-center min-h-[280px] max-h-[60vh] overflow-hidden">
          {item.imageUrl ? (
            <img
              src={item.imageUrl}
              alt={item.caption}
              className="w-full max-h-[60vh] object-contain"
            />
          ) : (
            <DomainEvidencePreview
              domain={domain}
              caption={item.caption}
              className="w-full h-72 rounded-none border-0"
            />
          )}

          {hasPrev && (
            <button
              type="button"
              onClick={() => onChangeIndex(index - 1)}
              className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-slate-950/75 text-white hover:bg-slate-950"
              aria-label="Previous photo"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}
          {hasNext && (
            <button
              type="button"
              onClick={() => onChangeIndex(index + 1)}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-slate-950/75 text-white hover:bg-slate-950"
              aria-label="Next photo"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="p-5 space-y-2 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-slate-900">{item.authorName}</span>
            <span className="inline-flex items-center gap-1 font-mono text-xs text-slate-500">
              <Clock className="w-3.5 h-3.5" />
              {item.timestamp}
            </span>
          </div>
          <p className="text-slate-700 leading-relaxed">{item.caption}</p>
          <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-slate-500">
            {item.location && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#1D63ED]" />
                {item.location}
              </span>
            )}
            {item.capturedLive && (
              <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                {tr('Live Camera Verified', language)}
              </span>
            )}
            {item.progressDeltaLabel && (
              <span className="font-mono font-semibold text-[#1D63ED]">
                Logged {item.progressDeltaLabel}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Full unified photo gallery displaying EVERY site photo chronologically
 * (Initial Report + Daily Contractor Progress + Inspector Checks + Citizen Disputes)
 * with category filter pills, live GPS/timestamp metadata, and lightbox zoom.
 */
export const ProgressPhotoGallery: React.FC<{
  complaint: Complaint;
  inspections?: InspectionReport[];
  title?: string;
  compact?: boolean;
  showComparison?: boolean;
}> = ({
  complaint,
  inspections = [],
  title,
  compact = false,
  showComparison = false,
}) => {
  const { language } = useCivic();
  const displayTitle = title ? tr(title, language) : tr('Daily Progress & Site Photo Gallery', language);
  const allItems = useMemo(
    () => collectComplaintMedia(complaint, inspections),
    [complaint, inspections]
  );
  const [filter, setFilter] = useState<'all' | MediaCategory>('all');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const counts = useMemo(() => {
    return {
      all: allItems.length,
      initial: allItems.filter((i) => i.category === 'initial').length,
      progress: allItems.filter((i) => i.category === 'progress').length,
      inspector: allItems.filter((i) => i.category === 'inspector').length,
      dispute: allItems.filter((i) => i.category === 'dispute').length,
    };
  }, [allItems]);

  const livePhotoCount = allItems.filter((i) => Boolean(i.imageUrl)).length;

  const filtered = filter === 'all' ? allItems : allItems.filter((i) => i.category === filter);

  const beforeItem = allItems.find((i) => i.category === 'initial');
  const latestWorkItem = [...allItems]
    .reverse()
    .find((i) => i.category === 'progress' || i.category === 'inspector');

  const allTabs: { id: 'all' | MediaCategory; label: string; count: number }[] = [
    { id: 'all', label: tr('All Updates', language), count: counts.all },
    { id: 'initial', label: tr('Initial', language), count: counts.initial },
    { id: 'progress', label: tr('Daily Progress', language), count: counts.progress },
    { id: 'inspector', label: tr('Inspector', language), count: counts.inspector },
    { id: 'dispute', label: tr('Dispute', language), count: counts.dispute },
  ];
  const tabs = allTabs.filter((t) => t.id === 'all' || t.count > 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Camera className="w-4 h-4 text-[#1D63ED]" />
            {displayTitle}
          </h3>
          <span className="text-[11px] font-mono font-semibold text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-full">
            {allItems.length} {tr('record(s)', language)}
            {livePhotoCount > 0 ? ` · ${livePhotoCount} ${tr('live photo(s)', language)}` : ''}
          </span>
        </div>

        {tabs.length > 2 && (
          <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-lg">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  filter === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Before → Latest Progress side-by-side comparison */}
      {showComparison && beforeItem && latestWorkItem && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-blue-50/50 border border-blue-100 rounded-xl p-3">
          <button
            type="button"
            onClick={() => setLightboxIdx(allItems.indexOf(beforeItem))}
            className="text-left group space-y-1.5"
          >
            <div className="text-[11px] font-bold text-slate-600 uppercase tracking-wide flex items-center justify-between">
              <span>{tr('Before', language)} ({tr('Initial Report', language)} · 0%)</span>
              <span className="font-mono font-normal text-slate-400">{beforeItem.timestamp.split(',')[0]}</span>
            </div>
            <DomainEvidencePreview
              domain={complaint.domain}
              imageUrl={beforeItem.imageUrl}
              caption={beforeItem.caption}
              className="w-full h-32 group-hover:ring-2 ring-blue-400 transition-all"
            />
          </button>

          <button
            type="button"
            onClick={() => setLightboxIdx(allItems.indexOf(latestWorkItem))}
            className="text-left group space-y-1.5"
          >
            <div className="text-[11px] font-bold text-emerald-700 uppercase tracking-wide flex items-center justify-between">
              <span>{tr('Latest Update', language)} ({latestWorkItem.progressPercent ?? complaint.progressPercent}%)</span>
              <span className="font-mono font-normal text-slate-400">{latestWorkItem.timestamp.split(',')[0]}</span>
            </div>
            <DomainEvidencePreview
              domain={complaint.domain}
              imageUrl={latestWorkItem.imageUrl}
              caption={latestWorkItem.caption}
              className="w-full h-32 group-hover:ring-2 ring-emerald-400 transition-all"
            />
          </button>
        </div>
      )}

      {/* Full Responsive Photo Grid */}
      <div
        className={`grid gap-3 ${
          compact ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
        }`}
      >
        {filtered.map((item) => {
          const globalIndex = allItems.indexOf(item);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setLightboxIdx(globalIndex)}
              className="group text-left rounded-xl overflow-hidden border border-slate-200 bg-white hover:border-blue-400 hover:shadow-md transition-all flex flex-col"
            >
              <div className="relative w-full">
                <DomainEvidencePreview
                  domain={complaint.domain}
                  imageUrl={item.imageUrl}
                  caption=""
                  className={`w-full rounded-none border-0 ${compact ? 'h-24' : 'h-32'}`}
                />
                <span
                  className={`absolute top-2 left-2 px-2 py-0.5 rounded text-[10px] font-bold shadow-sm ${CATEGORY_STYLES[item.category]}`}
                >
                  {tr(item.categoryLabel, language)}
                </span>
                {typeof item.progressPercent === 'number' && (
                  <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-slate-950/80 text-yellow-300 font-mono text-[10px] font-bold">
                    {item.progressPercent}%
                  </span>
                )}
                {item.capturedLive && item.imageUrl && (
                  <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-600/90 text-white text-[9px] font-bold">
                    <span className="w-1.5 h-1.5 rounded-full bg-white" />
                    {tr('LIVE', language)}
                  </span>
                )}
                <span className="absolute bottom-2 right-2 p-1 rounded bg-slate-950/60 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                  <Expand className="w-3 h-3" />
                </span>
              </div>

              <div className="p-2.5 flex-1 flex flex-col justify-between gap-1.5">
                <p className="text-xs font-medium text-slate-800 line-clamp-2 leading-snug">
                  {item.caption}
                </p>
                <div className="space-y-0.5 text-[10px] text-slate-500">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-semibold text-slate-700">
                      {item.authorName.split('(')[0].trim()}
                    </span>
                    {item.progressDeltaLabel && (
                      <span className="font-mono font-bold text-[#1D63ED] shrink-0">
                        {item.progressDeltaLabel}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2 font-mono">
                    <span className="truncate">{item.timestamp}</span>
                  </div>
                  {!compact && item.location && (
                    <div className="flex items-center gap-1 truncate text-slate-400">
                      <MapPin className="w-2.5 h-2.5 shrink-0" />
                      <span className="truncate">{item.location}</span>
                    </div>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {lightboxIdx !== null && (
        <PhotoLightboxModal
          items={allItems}
          index={lightboxIdx}
          domain={complaint.domain}
          onClose={() => setLightboxIdx(null)}
          onChangeIndex={setLightboxIdx}
        />
      )}
    </div>
  );
};
