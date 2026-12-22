import { AppLanguage, ComplaintStatus, IssueDomain, PortalRole, PriorityLevel } from '../../types/civic';
import { HELP_FAQS } from '../civicOptions';
import { HI_FAQS, HI_MAP } from './hi';
import { TE_FAQS, TE_MAP } from './te';
import { TA_FAQS, TA_MAP } from './ta';
import { MR_FAQS, MR_MAP } from './mr';
import { BN_FAQS, BN_MAP } from './bn';
import { KN_FAQS, KN_MAP } from './kn';
import { UI_EXTRAS_HI, UI_EXTRAS_TE, UI_EXTRAS_TA } from './uiExtras';
import { UI_EXTRAS_MR, UI_EXTRAS_BN, UI_EXTRAS_KN } from './uiExtras2';

const MAPS: Record<Exclude<AppLanguage, 'en'>, Record<string, string>> = {
  hi: { ...HI_MAP, ...UI_EXTRAS_HI },
  te: { ...TE_MAP, ...UI_EXTRAS_TE },
  ta: { ...TA_MAP, ...UI_EXTRAS_TA },
  mr: { ...MR_MAP, ...UI_EXTRAS_MR },
  bn: { ...BN_MAP, ...UI_EXTRAS_BN },
  kn: { ...KN_MAP, ...UI_EXTRAS_KN },
};

const FAQS_BY_LANG: Record<Exclude<AppLanguage, 'en'>, { q: string; a: string }[]> = {
  hi: HI_FAQS,
  te: TE_FAQS,
  ta: TA_FAQS,
  mr: MR_FAQS,
  bn: BN_FAQS,
  kn: KN_FAQS,
};

/**
 * Translates any English UI string, form label, dropdown option, checkbox,
 * status, priority, or helper text into the currently selected language.
 */
export function tr(text: string, lang: AppLanguage): string {
  if (!text || lang === 'en') return text;
  const dict = MAPS[lang];
  if (!dict) return text;
  if (dict[text]) return dict[text];
  const trimmed = text.trim();
  if (dict[trimmed]) return dict[trimmed];
  return text;
}

export function trDomain(domain: IssueDomain, lang: AppLanguage): string {
  return tr(domain, lang);
}

export function trStatus(status: ComplaintStatus, lang: AppLanguage): string {
  return tr(status, lang);
}

export function trPriority(priority: PriorityLevel, lang: AppLanguage): string {
  return tr(priority, lang);
}

export function trRoleLabel(role: PortalRole, lang: AppLanguage): string {
  const key =
    role === 'citizen'
      ? 'Citizen Portal'
      : role === 'municipality'
        ? 'Municipality Portal'
        : role === 'contractor'
          ? 'Contractor Portal'
          : 'Inspector Portal';
  // Fall back to existing getTranslations keys when defined there
  const portalMap: Record<AppLanguage, Record<PortalRole, string>> = {
    en: {
      citizen: 'Citizen Portal',
      municipality: 'Municipality Portal',
      contractor: 'Contractor Portal',
      inspector: 'Inspector Portal',
    },
    hi: {
      citizen: 'नागरिक पोर्टल',
      municipality: 'नगर पालिका पोर्टल',
      contractor: 'ठेकेदार पोर्टल',
      inspector: 'निरीक्षक पोर्टल',
    },
    te: {
      citizen: 'పౌర పోర్టల్',
      municipality: 'మునిసిపాలిటీ పోర్టల్',
      contractor: 'కాంట్రాక్టర్ పోర్టల్',
      inspector: 'ఇన్‌స్పెక్టర్ పోర్టల్',
    },
    ta: {
      citizen: 'குடிமக்கள் போர்ட்டல்',
      municipality: 'நகராட்சி போர்ட்டல்',
      contractor: 'ஒப்பந்ததாரர் போர்ட்டல்',
      inspector: 'ஆய்வாளர் போர்ட்டல்',
    },
    mr: {
      citizen: 'नागरिक पोर्टल',
      municipality: 'नगरपालिका पोर्टल',
      contractor: 'कंत्राटदार पोर्टल',
      inspector: 'निरीक्षक पोर्टल',
    },
    bn: {
      citizen: 'নাগরিক পোর্টাল',
      municipality: 'পৌরসভা পোর্টাল',
      contractor: 'ঠিকাদার পোর্টাল',
      inspector: 'পরিদর্শক পোর্টাল',
    },
    kn: {
      citizen: 'ನಾಗರಿಕ ಪೋರ್ಟಲ್',
      municipality: 'ಪುರಸಭೆ ಪೋರ್ಟಲ್',
      contractor: 'ಗುತ್ತಿಗೆದಾರ ಪೋರ್ಟಲ್',
      inspector: 'ನಿರೀಕ್ಷಕ ಪೋರ್ಟಲ್',
    },
  };
  return portalMap[lang]?.[role] || key;
}

export function trFaqs(lang: AppLanguage): { q: string; a: string }[] {
  if (lang === 'en') return HELP_FAQS;
  return FAQS_BY_LANG[lang] || HELP_FAQS;
}
