import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  Crosshair,
  MapPin,
  Volume2,
} from 'lucide-react';
import { IssueDomain, PriorityLevel } from '../../types/civic';
import {
  DOMAIN_CONFIGS,
  DOMAIN_LIST,
  OTHER_ISSUE_OPTION,
  PRIORITY_OPTIONS,
  UNITS,
  WARDS,
} from '../../data/civicOptions';
import { getDomainDisplay, getTranslations, speakPrompt } from '../../data/translations';
import { tr } from '../../data/i18n/translate';
import { useCivic } from '../../context/CivicContext';
import { DomainIcon } from '../StatusText';
import { InteractiveCityMap } from '../InteractiveCityMap';
import { CapturedLivePhoto, LiveCameraCapture } from '../LiveCameraCapture';

export const CitizenReportWizard: React.FC<{
  onSubmitted: (complaintId: string) => void;
  onCancel: () => void;
}> = ({ onSubmitted, onCancel }) => {
  const { addComplaint, complaints, settings, language } = useCivic();
  const t = getTranslations(language);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedDomain, setSelectedDomain] = useState<IssueDomain>('Waste');
  const domainCfg = DOMAIN_CONFIGS[selectedDomain];

  // Step 1 state
  const [subType, setSubType] = useState<string>(DOMAIN_CONFIGS.Waste.subTypes[0]);
  const [customIssueType, setCustomIssueType] = useState<string>('');
  const [fieldValues, setFieldValues] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    DOMAIN_CONFIGS.Waste.fields.forEach((f) => {
      init[f.key] = f.type === 'select' ? f.options?.[0] || '' : '';
    });
    return init;
  });
  const [selectedConditions, setSelectedConditions] = useState<string[]>([
    'Foul Odor Present',
  ]);
  const [priority, setPriority] = useState<PriorityLevel>('Medium');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  // Step 2 state
  const [ward, setWard] = useState(WARDS[4]);
  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [coords, setCoords] = useState({ x: 50, y: 48 });

  // Step 3 state (REAL-TIME CAMERA ONLY)
  const [targetValue, setTargetValue] = useState(DOMAIN_CONFIGS.Waste.defaultTarget);
  const [unit, setUnit] = useState(DOMAIN_CONFIGS.Waste.defaultUnit);
  const [livePhotos, setLivePhotos] = useState<CapturedLivePhoto[]>([]);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  // Only show fields relevant to the currently selected subType!
  const visibleFields = useMemo(() => {
    return domainCfg.fields.filter((f) => {
      if (f.showForSubTypes && !f.showForSubTypes.includes(subType)) return false;
      if (f.hideForSubTypes && f.hideForSubTypes.includes(subType)) return false;
      return true;
    });
  }, [domainCfg, subType]);

  const handleDomainSwitch = (domain: IssueDomain) => {
    const cfg = DOMAIN_CONFIGS[domain];
    setSelectedDomain(domain);
    setSubType(cfg.subTypes[0]);
    setCustomIssueType('');
    setTargetValue(cfg.defaultTarget);
    setUnit(cfg.defaultUnit);
    setSelectedConditions([]);
    const nextFields: Record<string, string> = {};
    cfg.fields.forEach((f) => {
      nextFields[f.key] = f.type === 'select' ? f.options?.[0] || '' : '';
    });
    setFieldValues(nextFields);
  };

  const toggleCondition = (cond: string) => {
    setSelectedConditions((prev) =>
      prev.includes(cond) ? prev.filter((x) => x !== cond) : [...prev, cond]
    );
  };

  const handleLocateDemo = () => {
    setCoords({ x: 52, y: 45 });
    setWard(WARDS[4]);
    setAddress('Main Market Road, Near Municipal Clock Tower');
    setLandmark('Opposite Central Bus Stop Lane');
  };

  const isOtherSelected = subType === OTHER_ISSUE_OPTION;
  const canProceedStep1 = Boolean(
    subType &&
      (!isOtherSelected || customIssueType.trim().length >= 3) &&
      description.trim().length >= 8
  );
  const canProceedStep2 = Boolean(ward && address.trim().length >= 4);

  const handleSubmit = () => {
    const details: Record<string, string> = {};
    visibleFields.forEach((f) => {
      if (fieldValues[f.key]?.trim()) {
        details[f.key] = fieldValues[f.key].trim();
      }
    });
    if (selectedConditions.length > 0) {
      details.conditions = selectedConditions.join(', ');
    }
    const effectiveSubType = isOtherSelected ? customIssueType.trim() : subType;
    const created = addComplaint(
      {
        title: title.trim() || `${effectiveSubType} - ${ward.split(' - ')[1] || ward}`,
        domain: selectedDomain,
        subType,
        customIssueType: isOtherSelected ? customIssueType.trim() : undefined,
        description: description.trim(),
        domainDetails: details,
        address: address.trim(),
        ward,
        landmark: landmark.trim() || 'Near pinned map marker',
        x: coords.x,
        y: coords.y,
        priority,
        targetValue,
        unit,
        evidenceDataUrls: livePhotos.map((p) => p.dataUrl),
        evidenceCaptions:
          livePhotos.length > 0
            ? livePhotos.map((p, i) => `Live capture #${i + 1} (${p.timestamp})`)
            : [`Reported ${selectedDomain.toLowerCase()} issue`],
      },
      'citizen'
    );
    setSubmittedId(created.id);
  };

  const handleSpeakCurrentStep = () => {
    if (step === 1) {
      speakPrompt(
        `${t.whatIsProblem} Choose ${t.waste}, ${t.drainage}, ${t.traffic}, or ${t.govLand}. If your problem is not listed, select Other Issue.`,
        language
      );
    } else if (step === 2) {
      speakPrompt(`${t.stepLocation}. Click on the map to mark the place and enter your street address.`, language);
    } else {
      speakPrompt(`${t.evidenceReview}. ${t.liveCameraOnlyNote}. Click ${t.openLiveCamera} and then ${t.submitComplaint}.`, language);
    }
  };

  if (submittedId) {
    return (
      <div className="max-w-xl mx-auto bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-9 h-9" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900">{tr('Complaint Submitted', language)}</h2>
        <p className="text-sm text-slate-600">
          {tr('Live Photos Captured:', language)} <strong>{livePhotos.length}</strong>
        </p>
        <div className="inline-block font-mono font-bold text-xl text-[#1D63ED] bg-blue-50 border border-blue-200 rounded-lg px-4 py-2">
          #{submittedId}
        </div>
        <div className="text-xs text-slate-500">
          {tr('Department:', language)}{' '}
          <strong className="text-slate-800">{getDomainDisplay(selectedDomain, language)}</strong> ·{' '}
          {isOtherSelected ? customIssueType : tr(subType, language)} · {ward}
        </div>
        <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onSubmitted(submittedId)}
            className="px-5 py-2.5 rounded-lg bg-[#1D63ED] text-white text-sm font-semibold hover:bg-blue-700"
          >
            {t.trackProgress}
          </button>
          <button
            type="button"
            onClick={() => {
              setSubmittedId(null);
              setStep(1);
              setTitle('');
              setCustomIssueType('');
              setDescription('');
              setAddress('');
              setLandmark('');
              setLivePhotos([]);
            }}
            className="px-5 py-2.5 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50"
          >
            {tr('Report Another Problem', language)}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t.reportProblem}</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            {tr('Change language from the top bar or press Listen if you want it read out loud', language)}
          </p>
        </div>
        <button
          type="button"
          onClick={handleSpeakCurrentStep}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-blue-50 border border-blue-200 text-[#1D63ED] text-xs font-semibold hover:bg-blue-100"
        >
          <Volume2 className="w-4 h-4" />
          {t.listenAudio} ({tr('Voice Guide', language)})
        </button>
      </div>

      {/* Stepper Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
        <div className="flex items-center justify-between max-w-lg mx-auto">
          {[
            { num: 1, label: t.stepProblem },
            { num: 2, label: t.stepLocation },
            { num: 3, label: t.stepEvidence },
          ].map((s, idx) => {
            const active = step === s.num;
            const done = step > s.num;
            return (
              <React.Fragment key={s.num}>
                <button
                  type="button"
                  onClick={() => {
                    if (s.num < step) setStep(s.num as 1 | 2 | 3);
                  }}
                  className="flex flex-col items-center gap-1.5 focus:outline-none"
                >
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center font-mono text-sm font-bold transition-colors ${
                      done
                        ? 'bg-emerald-600 text-white'
                        : active
                          ? 'bg-[#1D63ED] text-white shadow-sm'
                          : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {done ? <Check className="w-4 h-4" /> : s.num}
                  </div>
                  <span
                    className={`text-xs font-semibold whitespace-nowrap ${
                      active ? 'text-[#1D63ED]' : done ? 'text-emerald-700' : 'text-slate-500'
                    }`}
                  >
                    {s.label}
                  </span>
                </button>
                {idx < 2 && (
                  <div
                    className={`flex-1 h-0.5 mx-3 mb-5 ${
                      step > s.num ? 'bg-emerald-500' : 'bg-slate-200'
                    }`}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Main Step Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 space-y-6">
        {step === 1 && (
          <>
            <div>
              <h2 className="text-lg font-bold text-slate-900">{t.whatIsProblem}</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {tr('Pick a category to see only the questions related to that problem', language)}
              </p>

              {/* 4 Domain Category Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mt-4">
                {DOMAIN_LIST.map((domain) => {
                  const cfg = DOMAIN_CONFIGS[domain];
                  const isActive = selectedDomain === domain;
                  const cardBg: Record<IssueDomain, string> = {
                    Waste: isActive
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                      : 'bg-emerald-50/70 text-emerald-950 border-emerald-200 hover:bg-emerald-100/80',
                    Drainage: isActive
                      ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                      : 'bg-sky-50/70 text-sky-950 border-sky-200 hover:bg-sky-100/80',
                    Traffic: isActive
                      ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                      : 'bg-amber-50/70 text-amber-950 border-amber-200 hover:bg-amber-100/80',
                    'Government Land': isActive
                      ? 'bg-violet-600 text-white border-violet-600 shadow-sm'
                      : 'bg-violet-50/70 text-violet-950 border-violet-200 hover:bg-violet-100/80',
                  };
                  return (
                    <button
                      key={domain}
                      type="button"
                      onClick={() => handleDomainSwitch(domain)}
                      className={`rounded-xl border-2 p-4 text-left transition-all flex flex-col items-center text-center gap-2.5 ${cardBg[domain]}`}
                    >
                      <div
                        className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                          isActive ? 'bg-white/20 text-white' : 'bg-white shadow-sm'
                        }`}
                        style={!isActive ? { color: cfg.color } : undefined}
                      >
                        <DomainIcon domain={domain} className="w-6 h-6" />
                      </div>
                      <div>
                        <div className="font-display font-bold text-sm">{getDomainDisplay(domain, language)}</div>
                        <div
                          className={`text-[11px] mt-0.5 leading-snug ${
                            isActive ? 'text-white/90' : 'text-slate-600'
                          }`}
                        >
                          {domain === 'Waste'
                            ? tr('Bins, garbage, debris', language)
                            : domain === 'Drainage'
                              ? tr('Blockage, overflow', language)
                              : domain === 'Traffic'
                                ? tr('Signals, potholes', language)
                                : tr('Encroachment, plots', language)}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dynamic Domain-Specific Form Panel */}
            <div className="border-t border-slate-200 pt-6 space-y-5">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {getDomainDisplay(selectedDomain, language)} {tr('Issue Details', language)}
                </h3>
                <p className="text-xs text-slate-500">
                  {tr('Sent to:', language)}{' '}
                  <span className="font-medium text-slate-700">{tr(domainCfg.department, language)}</span>
                </p>
              </div>

              {/* Sub-type & Priority */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {language === 'en'
                      ? `Specific ${domainCfg.label} Issue Type *`
                      : `${getDomainDisplay(selectedDomain, language)} - ${tr('Issue Type', language)} *`}
                  </label>
                  <select
                    value={subType}
                    onChange={(e) => {
                      setSubType(e.target.value);
                      if (e.target.value !== OTHER_ISSUE_OPTION) {
                        setCustomIssueType('');
                      }
                    }}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {domainCfg.subTypes.map((st) => (
                      <option key={st} value={st}>
                        {tr(st, language)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {tr('Suggested Priority Level', language)} *
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {PRIORITY_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        {tr(`${p} Priority`, language)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Custom Issue Type Input when "Other Issue (Specify Below)" is chosen */}
              {isOtherSelected && (
                <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-4">
                  <label className="block text-xs font-bold text-amber-900 mb-1.5">
                    {tr('Specify Your Other', language)} ({getDomainDisplay(selectedDomain, language)}) *
                  </label>
                  <input
                    type="text"
                    value={customIssueType}
                    onChange={(e) => setCustomIssueType(e.target.value)}
                    placeholder={t.otherIssuePlaceholder}
                    className="w-full rounded-lg border border-amber-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                    required
                  />
                </div>
              )}

              {/* Quick Sub-type Selection Buttons */}
              <div>
                <div className="text-xs font-medium text-slate-500 mb-2">
                  {tr('Quick Select', language)} ({getDomainDisplay(selectedDomain, language)}):
                </div>
                <div className="flex flex-wrap gap-2">
                  {[...domainCfg.subTypes.slice(0, 5), OTHER_ISSUE_OPTION].map((st) => {
                    const active = subType === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => {
                          setSubType(st);
                          if (st !== OTHER_ISSUE_OPTION) setCustomIssueType('');
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                          active
                            ? 'bg-[#0C2340] text-white border-[#0C2340]'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {st === OTHER_ISSUE_OPTION ? tr('Other Issue', language) : tr(st, language)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Context-Sensitive Domain Fields (Usual Collection Status only shows for relevant waste types!) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {visibleFields.map((field) => (
                  <div key={field.key}>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {tr(field.label, language)}
                      {field.required ? ' *' : ''}
                    </label>
                    {field.type === 'select' ? (
                      <select
                        value={fieldValues[field.key] || ''}
                        onChange={(e) =>
                          setFieldValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        {field.options?.map((opt) => (
                          <option key={opt} value={opt}>
                            {tr(opt, language)}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={fieldValues[field.key] || ''}
                        onChange={(e) =>
                          setFieldValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                        }
                        placeholder={field.placeholder ? tr(field.placeholder, language) : undefined}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    )}
                    {field.helperText && (
                      <p className="text-[11px] text-slate-500 mt-1">{tr(field.helperText, language)}</p>
                    )}
                  </div>
                ))}
              </div>

              {/* Observed Conditions Checklist */}
              <div>
                <div className="text-xs font-semibold text-slate-700 mb-2">
                  {tr('Observed Conditions & Hazards (Select all that apply)', language)}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {domainCfg.checklistOptions.map((cond) => {
                    const checked = selectedConditions.includes(cond);
                    return (
                      <label
                        key={cond}
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                          checked
                            ? 'bg-blue-50 border-blue-300 text-blue-900'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleCondition(cond)}
                          className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span>{tr(cond, language)}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Short Title & Description */}
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {tr('Complaint Headline (Optional)', language)}
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={
                      language === 'en'
                        ? `e.g., ${isOtherSelected && customIssueType ? customIssueType : subType} near Main Market Gate`
                        : tr(isOtherSelected && customIssueType ? customIssueType : subType, language)
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {tr('Describe the Problem', language)} *
                  </label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder={tr(
                      'Write what happened, where exactly it is, and how it is troubling people (at least 8 letters)...',
                      language
                    )}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>
          </>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">{tr('Pin Exact Location', language)}</h2>
                <p className="text-xs text-slate-500">
                  {tr('Click the map to mark the location in', language)} {settings.cityLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLocateDemo}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-blue-200 bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100"
              >
                <Crosshair className="w-3.5 h-3.5" />
                {tr('Auto-Fill Market Location', language)}
              </button>
            </div>

            <InteractiveCityMap
              complaints={complaints}
              pickMode
              pickedCoords={coords}
              onPickCoords={(x, y) => setCoords({ x, y })}
              heightClass="h-[310px]"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {tr('Ward', language)} *
                </label>
                <select
                  value={ward}
                  onChange={(e) => setWard(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {WARDS.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {tr('Nearest Landmark (Optional)', language)}
                </label>
                <input
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder={tr('e.g., Opposite State Bank Branch', language)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {tr('Street Address / Lane Details', language)} *
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={tr('Enter road name, colony, or shopfront reference', language)}
                  className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900">{t.evidenceReview}</h2>
              <p className="text-xs text-slate-500 mt-0.5">{t.liveCameraOnlyNote}</p>
            </div>

            {/* Real-Time In-App Camera ONLY (Gallery Picker Removed!) */}
            <LiveCameraCapture
              contextLabel={`${getDomainDisplay(selectedDomain, language)}`}
              locationLabel={`${ward.split(' - ')[0]} · ${address || settings.cityLabel}`}
              maxPhotos={3}
              photos={livePhotos}
              onAddPhoto={(photo) => setLivePhotos((prev) => [...prev, photo].slice(0, 3))}
              onRemovePhoto={(idx) => setLivePhotos((prev) => prev.filter((_, i) => i !== idx))}
              buttonText={t.openLiveCamera}
              noteText={t.liveCameraOnlyNote}
            />

            {/* Estimated Work Measurement */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {tr('Approx. Work Needed', language)}
                </label>
                <input
                  type="number"
                  min={1}
                  value={targetValue}
                  onChange={(e) => setTargetValue(Number(e.target.value) || 1)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">{tr('Unit', language)}</label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {UNITS.map((u) => (
                    <option key={u} value={u}>
                      {tr(u, language)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Review Summary */}
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-5 space-y-2.5 text-sm">
              <div className="flex items-center gap-2 font-bold text-slate-900">
                <Camera className="w-4 h-4 text-blue-600" />
                {tr('Submission Summary', language)}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs">
                <div>
                  <span className="text-slate-500">{tr('Department:', language)}</span>{' '}
                  <strong className="text-slate-800">{getDomainDisplay(selectedDomain, language)}</strong>
                </div>
                <div>
                  <span className="text-slate-500">{tr('Issue Type:', language)}</span>{' '}
                  <strong className="text-slate-800">
                    {isOtherSelected
                      ? `${tr('Other Issue', language)}: ${customIssueType}`
                      : tr(subType, language)}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500">{tr('Priority', language)}:</span>{' '}
                  <strong className="text-slate-800">{tr(priority, language)}</strong>
                </div>
                <div>
                  <span className="text-slate-500">{tr('Live Photos Captured:', language)}</span>{' '}
                  <strong className="font-mono text-emerald-700">{livePhotos.length}</strong>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-slate-500">{tr('Address:', language)}</span>{' '}
                  <strong className="text-slate-800">
                    {address} ({ward})
                  </strong>
                </div>
              </div>
              <p className="text-xs text-slate-600 pt-2 border-t border-slate-200">{description}</p>
            </div>
          </div>
        )}

        {/* Footer Navigation Buttons */}
        <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              if (step === 1) onCancel();
              else setStep((s) => (s - 1) as 1 | 2 | 3);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="w-4 h-4" />
            {step === 1 ? t.cancel : t.back}
          </button>

          {step < 3 ? (
            <button
              type="button"
              disabled={step === 1 ? !canProceedStep1 : !canProceedStep2}
              onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3)}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#1D63ED] text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
            >
              {t.next}
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors"
            >
              <CheckCircle2 className="w-4 h-4" />
              {t.submitComplaint}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
