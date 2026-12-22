import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { AIProgressAssessment, Complaint } from '../types/civic';
import { useCivic } from '../context/CivicContext';
import { tr } from '../data/i18n/translate';

interface AIProgressAuditorPanelProps {
  complaint: Complaint;
  contractorClaimPercent?: number;
  afterImageDataUrl?: string;
  inspectorNotes?: string;
  compact?: boolean;
  onApplyAssessment?: (assessment: AIProgressAssessment) => void;
}

export const AIProgressAuditorPanel: React.FC<AIProgressAuditorPanelProps> = ({
  complaint,
  contractorClaimPercent,
  afterImageDataUrl,
  inspectorNotes,
  compact = false,
  onApplyAssessment,
}) => {
  const { language, saveAIAssessment, showToast } = useCivic();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const assessment = complaint.aiAssessment;

  const runAudit = async () => {
    setLoading(true);
    setError(null);
    try {
      const latestContractorUpdate = [...complaint.updates]
        .reverse()
        .find((u) => u.authorRole === 'contractor');

      const res = await fetch('/api/ai/analyze-progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          complaintId: complaint.id,
          domain: complaint.domain,
          subType: complaint.customIssueType || complaint.subType,
          title: complaint.title,
          description: complaint.description,
          targetValue: complaint.targetValue,
          unit: complaint.unit,
          contractorClaimPercent:
            contractorClaimPercent ??
            complaint.contractorClaimPercent ??
            complaint.dispute?.contractorClaimPercent ??
            complaint.progressPercent,
          contractorNotes: latestContractorUpdate?.message || '',
          citizenDisputeNote: complaint.dispute?.citizenReportSummary || '',
          inspectorNotes: inspectorNotes || complaint.dispute?.inspectorRecommendation || '',
          beforeImageDataUrl: complaint.evidenceDataUrls[0],
          afterImageDataUrl:
            afterImageDataUrl ||
            complaint.dispute?.citizenPhotoDataUrl ||
            latestContractorUpdate?.photoDataUrl,
          evidenceImages: complaint.evidenceDataUrls,
          language: language === 'en' ? 'English' : language.toUpperCase(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not check progress right now.');
      }

      saveAIAssessment(complaint.id, data as AIProgressAssessment);
      onApplyAssessment?.(data as AIProgressAssessment);
      showToast(
        `Checked #${complaint.id}: ${data.estimatedProgressPercent}% done, score ${data.performanceScore}/100.`
      );
    } catch (err: unknown) {
      const e = err as { message?: string };
      setError(e?.message || 'Could not connect to progress check service.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`rounded-2xl border border-indigo-200 bg-indigo-50/40 ${compact ? 'p-4' : 'p-5'} space-y-4`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">{tr('Photo Progress Check', language)}</h3>
            <p className="text-[11px] text-slate-600">
              {tr('Compares live photos with contractor claim and citizen notes', language)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={runAudit}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-60 transition-colors"
        >
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
          {loading
            ? tr('Checking...', language)
            : assessment
              ? tr('Check Again', language)
              : tr('Check Progress', language)}
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {assessment && (
        <div className="space-y-3 bg-white rounded-xl border border-indigo-100 p-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="p-2.5 rounded-lg bg-indigo-50">
              <div className="font-mono text-2xl font-bold text-indigo-700 tabular-nums">
                {assessment.estimatedProgressPercent}%
              </div>
              <div className="text-[11px] text-slate-600">{tr('Estimated Work', language)}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-emerald-50">
              <div className="font-mono text-2xl font-bold text-emerald-700 tabular-nums">
                {assessment.performanceScore}%
              </div>
              <div className="text-[11px] text-slate-600">{tr('Work Score', language)}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50">
              <div className="text-sm font-bold text-slate-900 mt-1">{tr(assessment.confidence, language)}</div>
              <div className="text-[11px] text-slate-500">{tr('Confidence', language)}</div>
            </div>
            <div
              className={`p-2.5 rounded-lg ${
                assessment.discrepancyDetected ? 'bg-rose-50' : 'bg-emerald-50'
              }`}
            >
              <div
                className={`text-xs font-bold mt-1 ${
                  assessment.discrepancyDetected ? 'text-rose-700' : 'text-emerald-700'
                }`}
              >
                {assessment.discrepancyDetected ? tr('Mismatch Found', language) : tr('Looks Good', language)}
              </div>
              <div className="text-[11px] text-slate-500">{tr('Claim Check', language)}</div>
            </div>
          </div>

          <div className="text-xs space-y-1">
            <div className="font-bold text-slate-900 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-indigo-600" />
              {assessment.verdict}
              <span className="text-slate-400 font-mono font-normal">· {assessment.analyzedAt}</span>
            </div>
            <p className="text-slate-700 leading-relaxed">{assessment.summary}</p>
            <p className="text-indigo-700 font-medium">
              {tr('Next Step:', language)} {assessment.recommendedAction}
            </p>
          </div>

          {assessment.checks.length > 0 && (
            <div className="border-t border-slate-100 pt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {assessment.checks.map((chk, idx) => (
                <div key={idx} className="flex items-start gap-2 text-xs">
                  {chk.passed ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <span className="font-semibold text-slate-800">{chk.label}:</span>{' '}
                    <span className="text-slate-600">{chk.detail}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
