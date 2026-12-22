import React from 'react';
import { Globe } from 'lucide-react';
import { AppLanguage } from '../types/civic';
import { LANGUAGE_OPTIONS } from '../data/translations';
import { useCivic } from '../context/CivicContext';

export const LanguageSelector: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { language, setLanguage } = useCivic();

  return (
    <label className="inline-flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0">
      <Globe className="w-3.5 h-3.5 text-blue-600 shrink-0" />
      <select
        value={language}
        onChange={(e) => setLanguage(e.target.value as AppLanguage)}
        aria-label="Select display language"
        className="bg-transparent focus:outline-none cursor-pointer text-xs font-medium text-slate-800"
      >
        {LANGUAGE_OPTIONS.map((opt) => (
          <option key={opt.code} value={opt.code}>
            {compact ? opt.nativeLabel : `${opt.nativeLabel} (${opt.englishLabel})`}
          </option>
        ))}
      </select>
    </label>
  );
};
