import { AppLanguage, IssueDomain, PortalRole } from '../types/civic';

export interface LanguageOption {
  code: AppLanguage;
  nativeLabel: string;
  englishLabel: string;
  speechLang: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'en', nativeLabel: 'English', englishLabel: 'English', speechLang: 'en-IN' },
  { code: 'hi', nativeLabel: 'हिन्दी', englishLabel: 'Hindi', speechLang: 'hi-IN' },
  { code: 'te', nativeLabel: 'తెలుగు', englishLabel: 'Telugu', speechLang: 'te-IN' },
  { code: 'ta', nativeLabel: 'தமிழ்', englishLabel: 'Tamil', speechLang: 'ta-IN' },
  { code: 'mr', nativeLabel: 'मराठी', englishLabel: 'Marathi', speechLang: 'mr-IN' },
  { code: 'bn', nativeLabel: 'বাংলা', englishLabel: 'Bengali', speechLang: 'bn-IN' },
  { code: 'kn', nativeLabel: 'ಕನ್ನಡ', englishLabel: 'Kannada', speechLang: 'kn-IN' },
];

type TranslationDict = {
  tagline: string;
  choosePortal: string;
  unifiedSubtitle: string;
  welcomeBack: string;
  signIn: string;
  signUp: string;
  rememberMe: string;
  forgotPassword: string;
  language: string;
  listenAudio: string;
  portalCitizen: string;
  portalMunicipality: string;
  portalContractor: string;
  portalInspector: string;
  reportProblem: string;
  whatIsProblem: string;
  stepProblem: string;
  stepLocation: string;
  stepEvidence: string;
  back: string;
  next: string;
  cancel: string;
  submitComplaint: string;
  evidenceReview: string;
  openLiveCamera: string;
  liveCameraOnlyNote: string;
  dashboard: string;
  myComplaints: string;
  trackProgress: string;
  feedback: string;
  notifications: string;
  helpSupport: string;
  myProfile: string;
  logout: string;
  disputes: string;
  assignedWork: string;
  dailyProgress: string;
  workHistory: string;
  performance: string;
  waste: string;
  drainage: string;
  traffic: string;
  govLand: string;
  otherIssuePlaceholder: string;
  aiAuditButton: string;
  assignInspector: string;
};

const EN: TranslationDict = {
  tagline: 'One website to report, track, and solve city problems together',
  choosePortal: 'Select Your Portal',
  unifiedSubtitle: 'Waste, Drainage, Traffic, and Government Land records all in one place',
  welcomeBack: 'Welcome Back',
  signIn: 'Sign In',
  signUp: 'Sign Up',
  rememberMe: 'Remember Me',
  forgotPassword: 'Forgot Password?',
  language: 'Language',
  listenAudio: 'Listen',
  portalCitizen: 'Citizen Portal',
  portalMunicipality: 'Municipality Portal',
  portalContractor: 'Contractor Portal',
  portalInspector: 'Inspector Portal',
  reportProblem: 'Report a Problem',
  whatIsProblem: 'What is the problem?',
  stepProblem: 'Problem',
  stepLocation: 'Location',
  stepEvidence: 'Photo & Review',
  back: 'Back',
  next: 'Next',
  cancel: 'Cancel',
  submitComplaint: 'Submit Complaint',
  evidenceReview: 'Photo & Review',
  openLiveCamera: 'Take Live Photo',
  liveCameraOnlyNote: 'Use live camera only. Gallery upload is turned off so old or fake photos cannot be used.',
  dashboard: 'Dashboard',
  myComplaints: 'My Complaints',
  trackProgress: 'Track Progress',
  feedback: 'Feedback',
  notifications: 'Notifications',
  helpSupport: 'Help & Support',
  myProfile: 'My Profile',
  logout: 'Switch / Logout',
  disputes: 'Dispute Management',
  assignedWork: 'Assigned Work',
  dailyProgress: 'Daily Progress',
  workHistory: 'Work History',
  performance: 'Performance',
  waste: 'Waste',
  drainage: 'Drainage',
  traffic: 'Traffic',
  govLand: 'Government Land',
  otherIssuePlaceholder: 'Write your problem here in simple words...',
  aiAuditButton: 'Check Progress from Photos',
  assignInspector: 'Assign Inspector',
};

const TRANSLATIONS: Record<AppLanguage, TranslationDict> = {
  en: EN,
  hi: {
    ...EN,
    tagline: 'स्मार्ट सिटी · पारदर्शी शासन · सभी विभागों का एक एकीकृत रिकॉर्ड',
    choosePortal: 'अपना पोर्टल चुनें',
    unifiedSubtitle: 'कचरा, नाली, ट्रैफ़िक और सरकारी ज़मीन — सभी एक ही जगह पर',
    welcomeBack: 'फिर से स्वागत है!',
    signIn: 'लॉग इन करें',
    signUp: 'नया खाता बनाएं',
    rememberMe: 'मुझे याद रखें',
    forgotPassword: 'पासवर्ड भूल गए?',
    language: 'भाषा',
    listenAudio: 'सुनें',
    portalCitizen: 'नागरिक पोर्टल',
    portalMunicipality: 'नगर पालिका पोर्टल',
    portalContractor: 'ठेकेदार पोर्टल',
    portalInspector: 'निरीक्षक पोर्टल',
    reportProblem: 'समस्या दर्ज करें',
    whatIsProblem: 'समस्या क्या है?',
    stepProblem: 'समस्या',
    stepLocation: 'स्थान',
    stepEvidence: 'सबूत व समीक्षा',
    back: 'पीछे',
    next: 'आगे',
    cancel: 'रद्द करें',
    submitComplaint: 'शिकायत जमा करें',
    evidenceReview: 'लाइव सबूत और समीक्षा',
    openLiveCamera: 'लाइव कैमरा से फ़ोटो लें',
    liveCameraOnlyNote: 'नकली या AI फ़ोटो रोकने के लिए केवल लाइव कैमरा फ़ोटो मान्य है (गैलरी बंद है)',
    dashboard: 'डैशबोर्ड',
    myComplaints: 'मेरी शिकायतें',
    trackProgress: 'प्रगति देखें',
    feedback: 'प्रतिक्रिया',
    notifications: 'सूचनाएं',
    helpSupport: 'सहायता केंद्र',
    myProfile: 'मेरी प्रोफ़ाइल',
    logout: 'पोर्टल बदलें / लॉग आउट',
    disputes: 'विवाद प्रबंधन',
    assignedWork: 'सौंपा गया कार्य',
    dailyProgress: 'दैनिक प्रगति',
    workHistory: 'कार्य इतिहास',
    performance: 'प्रदर्शन',
    waste: 'कचरा',
    drainage: 'नाली / ड्रेनेज',
    traffic: 'ट्रैफ़िक / सड़क',
    govLand: 'सरकारी ज़मीन',
    otherIssuePlaceholder: 'अपनी समस्या को अपने शब्दों में लिखें...',
    aiAuditButton: 'फोटो प्रगति जांच चलाएं',
    assignInspector: 'निरीक्षक नियुक्त करें',
  },
  te: {
    ...EN,
    tagline: 'స్మార్ట్ సిటీ · పారదర్శక పాలన · అన్ని శాఖల ఒకే ఏకీకృత రికార్డు',
    choosePortal: 'మీ పోర్టల్‌ను ఎంచుకోండి',
    unifiedSubtitle: 'చెత్త, డ్రైనేజీ, ట్రాఫిక్ మరియు ప్రభుత్వ భూమి — అన్నీ ఒకే వేదికపై',
    welcomeBack: 'తిరిగి స్వాగతం!',
    signIn: 'లాగిన్ చేయండి',
    signUp: 'ఖాతా తెరవండి',
    rememberMe: 'నన్ను గుర్తుంచుకోండి',
    forgotPassword: 'పాస్‌వర్డ్ మర్చిపోయారా?',
    language: 'భాష',
    listenAudio: 'వినండి',
    portalCitizen: 'పౌర పోర్టల్',
    portalMunicipality: 'మునిసిపాలిటీ పోర్టల్',
    portalContractor: 'కాంట్రాక్టర్ పోర్టల్',
    portalInspector: 'ఇన్‌స్పెక్టర్ పోర్టల్',
    reportProblem: 'సమస్యను నివేదించండి',
    whatIsProblem: 'సమస్య ఏమిటి?',
    stepProblem: 'సమస్య',
    stepLocation: 'ప్రాంతం',
    stepEvidence: 'సాక్ష్యం & సమీక్ష',
    back: 'వెనుకకు',
    next: 'తరువాత',
    cancel: 'రద్దు చేయండి',
    submitComplaint: 'ఫిర్యాదు సమర్పించండి',
    evidenceReview: 'లైవ్ సాక్ష్యం మరియు సమీక్ష',
    openLiveCamera: 'లైవ్ కెమెరాతో ఫోటో తీయండి',
    liveCameraOnlyNote: 'నకిలీ లేదా AI ఫోటోలను నివారించడానికి రియల్ టైమ్ కెమెరా మాత్రమే అనుమతించబడుతుంది',
    dashboard: 'డ్యాష్‌బోర్డ్',
    myComplaints: 'నా ఫిర్యాదులు',
    trackProgress: 'పురోగతిని ట్రాక్ చేయండి',
    feedback: 'అభిప్రాయం',
    notifications: 'నోటిఫికేషన్లు',
    helpSupport: 'సహాయం',
    myProfile: 'నా ప్రొఫైల్',
    logout: 'పోర్టల్ మార్చండి / లాగౌట్',
    disputes: 'వివాదాల నిర్వహణ',
    assignedWork: 'కేటాయించిన పని',
    dailyProgress: 'రోజువారీ పురోగతి',
    workHistory: 'పని చరిత్ర',
    performance: 'పనితీరు',
    waste: 'చెత్త / వ్యర్థాలు',
    drainage: 'డ్రైనేజీ',
    traffic: 'ట్రాఫిక్ / రోడ్డు',
    govLand: 'ప్రభుత్వ భూమి',
    otherIssuePlaceholder: 'మీ సమస్యను వివరంగా రాయండి...',
    aiAuditButton: 'ఫోటో పురోగతి తనిఖీ',
    assignInspector: 'ఇన్‌స్పెక్టర్‌ను నియమించండి',
  },
  ta: {
    ...EN,
    tagline: 'ஸ்மார்ட் சிட்டி · வெளிப்படையான நிர்வாகம் · அனைத்து துறைகளும் ஒரே இடத்தில்',
    choosePortal: 'உங்கள் போர்ட்டலைத் தேர்ந்தெடுக்கவும்',
    unifiedSubtitle: 'குப்பை, வடிகால், போக்குவரத்து, அரசு நிலம் — ஒரே தளத்தில்',
    welcomeBack: 'மீண்டும் வருக!',
    signIn: 'உள்நுழைக',
    signUp: 'பதிவு செய்க',
    language: 'மொழி',
    listenAudio: 'கேட்க',
    portalCitizen: 'குடிமக்கள் போர்ட்டல்',
    portalMunicipality: 'நகராட்சி போர்ட்டல்',
    portalContractor: 'ஒப்பந்ததாரர் போர்ட்டல்',
    portalInspector: 'ஆய்வாளர் போர்ட்டல்',
    reportProblem: 'புகார் அளிக்கவும்',
    whatIsProblem: 'என்ன பிரச்சனை?',
    stepProblem: 'பிரச்சனை',
    stepLocation: 'இடம்',
    stepEvidence: 'ஆதாரம் & மதிப்பாய்வு',
    back: 'பின்',
    next: 'அடுத்து',
    cancel: 'ரத்து',
    submitComplaint: 'புகாரைச் சமர்ப்பிக்கவும்',
    evidenceReview: 'நேரடி ஆதாரம் & மதிப்பாய்வு',
    openLiveCamera: 'நேரடி கேமரா புகைப்படம் எடுக்கவும்',
    liveCameraOnlyNote: 'போலி படங்களைத் தடுக்க நேரடி கேமரா மட்டுமே அனுமதிக்கப்படுகிறது',
    dashboard: 'முகப்பு',
    myComplaints: 'என் புகார்கள்',
    trackProgress: 'முன்னேற்றத்தைக் காண்க',
    feedback: 'கருத்து',
    notifications: 'அறிவிப்புகள்',
    helpSupport: 'உதவி',
    myProfile: 'சுயவிவரம்',
    logout: 'வெளியேறு',
    waste: 'குப்பை',
    drainage: 'வடிகால்',
    traffic: 'போக்குவரத்து',
    govLand: 'அரசு நிலம்',
    otherIssuePlaceholder: 'உங்கள் பிரச்சனையை விவரிக்கவும்...',
    aiAuditButton: 'புகைப்பட முன்னேற்ற சரிபார்ப்பு',
    assignInspector: 'ஆய்வாளரை நியமிக்கவும்',
  },
  mr: {
    ...EN,
    tagline: 'स्मार्ट सिटी · पारदर्शक प्रशासन · सर्व विभागांची एकच नोंद',
    choosePortal: 'तुमचा पोर्टल निवडा',
    unifiedSubtitle: 'कचरा, ड्रेनेज, वाहतूक आणि सरकारी जमीन — सर्व एकाच ठिकाणी',
    welcomeBack: 'पुन्हा स्वागत आहे!',
    signIn: 'साइन इन करा',
    signUp: 'नोंदणी करा',
    language: 'भाषा',
    listenAudio: 'ऐका',
    portalCitizen: 'नागरिक पोर्टल',
    portalMunicipality: 'नगरपालिका पोर्टल',
    portalContractor: 'कंत्राटदार पोर्टल',
    portalInspector: 'निरीक्षक पोर्टल',
    reportProblem: 'तक्रार नोंदवा',
    whatIsProblem: 'समस्या काय आहे?',
    stepProblem: 'समस्या',
    stepLocation: 'ठिकाण',
    stepEvidence: 'पुरावा व आढावा',
    back: 'मागे',
    next: 'पुढे',
    cancel: 'रद्द करा',
    submitComplaint: 'तक्रार सबमिट करा',
    evidenceReview: 'थेट पुरावा व आढावा',
    openLiveCamera: 'थेट कॅमेरा फोटो घ्या',
    liveCameraOnlyNote: 'खोट्या किंवा AI फोटोंना आळा घालण्यासाठी फक्त लाईव्ह कॅमेरा फोटो चालू आहे',
    dashboard: 'डॅशबोर्ड',
    myComplaints: 'माझ्या तक्रारी',
    trackProgress: 'प्रगती पहा',
    feedback: 'अभिप्राय',
    notifications: 'सूचना',
    helpSupport: 'मदत व आधार',
    myProfile: 'माझे प्रोफाईल',
    logout: 'पोर्टल बदला / लॉग आउट',
    waste: 'कचरा',
    drainage: 'ड्रेनेज',
    traffic: 'वाहतूक',
    govLand: 'सरकारी जमीन',
    otherIssuePlaceholder: 'तुमची समस्या तुमच्या शब्दात लिहा...',
    aiAuditButton: 'फोटो प्रगती तपासणी',
    assignInspector: 'निरीक्षक नेमा',
  },
  bn: {
    ...EN,
    tagline: 'স্মার্ট সিটি · স্বচ্ছ প্রশাসন · সব বিভাগের একক রেকর্ড',
    choosePortal: 'আপনার পোর্টাল বেছে নিন',
    unifiedSubtitle: 'বর্জ্য, ড্রেনেজ, ট্র্যাফিক এবং সরকারি জমি — সব এক জায়গায়',
    welcomeBack: 'আবার স্বাগতম!',
    signIn: 'সাইন ইন',
    signUp: 'নিবন্ধন করুন',
    language: 'ভাষা',
    listenAudio: 'শুনুন',
    portalCitizen: 'নাগরিক পোর্টাল',
    portalMunicipality: 'পৌরসভা পোর্টাল',
    portalContractor: 'ঠিকাদার পোর্টাল',
    portalInspector: 'পরিদর্শক পোর্টাল',
    reportProblem: 'সমস্যা জানান',
    whatIsProblem: 'সমস্যা কী?',
    stepProblem: 'সমস্যা',
    stepLocation: 'অবস্থান',
    stepEvidence: 'প্রমাণ ও পর্যালোচনা',
    back: 'পিছনে',
    next: 'পরবর্তী',
    cancel: 'বাতিল',
    submitComplaint: 'অভিযোগ জমা দিন',
    evidenceReview: 'লাইভ প্রমাণ ও পর্যালোচনা',
    openLiveCamera: 'লাইভ ক্যামেরায় ছবি তুলুন',
    liveCameraOnlyNote: 'ভুয়া বা AI ছবি রোধে শুধুমাত্র লাইভ ক্যামেরা ছবি অনুমোদিত',
    dashboard: 'ড্যাশবোর্ড',
    myComplaints: 'আমার অভিযোগ',
    trackProgress: 'অগ্রগতি দেখুন',
    feedback: 'মতামত',
    notifications: 'বিজ্ঞপ্তি',
    helpSupport: 'সহায়তা',
    myProfile: 'আমার প্রোফাইল',
    logout: 'লগ আউট',
    waste: 'বর্জ্য',
    drainage: 'ড্রেনেজ',
    traffic: 'ট্র্যাফিক',
    govLand: 'সরকারি জমি',
    otherIssuePlaceholder: 'আপনার সমস্যা নিজের ভাষায় লিখুন...',
    aiAuditButton: 'ছবি অগ্রগতি যাচাই',
    assignInspector: 'পরিদর্শক নিয়োগ করুন',
  },
  kn: {
    ...EN,
    tagline: 'ಸ್ಮಾರ್ಟ್ ಸಿಟಿ · ಪಾರದರ್ಶಕ ಆಡಳಿತ · ಎಲ್ಲಾ ಇಲಾಖೆಗಳ ಒಂದೇ ದಾಖಲೆ',
    choosePortal: 'ನಿಮ್ಮ ಪೋರ್ಟಲ್ ಆಯ್ಕೆಮಾಡಿ',
    unifiedSubtitle: 'ಕಸ, ಒಳಚರಂಡಿ, ಸಂಚಾರ ಮತ್ತು ಸರ್ಕಾರಿ ಭೂಮಿ — ಒಂದೇ ವೇದಿಕೆಯಲ್ಲಿ',
    welcomeBack: 'ಮತ್ತೆ ಸ್ವಾಗತ!',
    signIn: 'ಸೈನ್ ಇನ್',
    signUp: 'ನೋಂದಣಿ',
    language: 'ಭಾಷೆ',
    listenAudio: 'ಆಲಿಸಿ',
    portalCitizen: 'ನಾಗರಿಕ ಪೋರ್ಟಲ್',
    portalMunicipality: 'ಪುರಸಭೆ ಪೋರ್ಟಲ್',
    portalContractor: 'ಗುತ್ತಿಗೆದಾರ ಪೋರ್ಟಲ್',
    portalInspector: 'ನಿರೀಕ್ಷಕ ಪೋರ್ಟಲ್',
    reportProblem: 'ಸಮಸ್ಯೆ ವರದಿ ಮಾಡಿ',
    whatIsProblem: 'ಸಮಸ್ಯೆ ಏನು?',
    stepProblem: 'ಸಮಸ್ಯೆ',
    stepLocation: 'ಸ್ಥಳ',
    stepEvidence: 'ಸಾಕ್ಷ್ಯ ಮತ್ತು ಪರಿಶೀಲನೆ',
    back: 'ಹಿಂದೆ',
    next: 'ಮುಂದೆ',
    cancel: 'ರದ್ದುಮಾಡಿ',
    submitComplaint: 'ದೂರು ಸಲ್ಲಿಸಿ',
    evidenceReview: 'ಲೈವ್ ಸಾಕ್ಷ್ಯ ಮತ್ತು ಪರಿಶೀಲನೆ',
    openLiveCamera: 'ಲೈವ್ ಕ್ಯಾಮೆರಾ ಫೋಟೋ ತೆಗೆಯಿರಿ',
    liveCameraOnlyNote: 'ನಕಲಿ ಚಿತ್ರಗಳನ್ನು ತಡೆಯಲು ಲೈವ್ ಕ್ಯಾಮೆರಾ ಮಾತ್ರ ಅನುಮತಿಸಲಾಗಿದೆ',
    dashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    myComplaints: 'ನನ್ನ ದೂರುಗಳು',
    trackProgress: 'ಪ್ರಗತಿ ನೋಡಿ',
    feedback: 'ಪ್ರತಿಕ್ರಿಯೆ',
    notifications: 'ಸೂಚನೆಗಳು',
    helpSupport: 'ಸಹಾಯ',
    myProfile: 'ನನ್ನ ಪ್ರೊಫೈಲ್',
    logout: 'ಲಾಗ್ ಔಟ್',
    waste: 'ಕಸ / ತ್ಯಾಜ್ಯ',
    drainage: 'ಒಳಚರಂಡಿ',
    traffic: 'ಸಂಚಾರ',
    govLand: 'ಸರ್ಕಾರಿ ಭೂಮಿ',
    otherIssuePlaceholder: 'ನಿಮ್ಮ ಸಮಸ್ಯೆಯನ್ನು ವಿವರವಾಗಿ ಬರೆಯಿರಿ...',
    aiAuditButton: 'ಫೋಟೋ ಪ್ರಗತಿ ಪರಿಶೀಲನೆ',
    assignInspector: 'ನಿರೀಕ್ಷಕರನ್ನು ನೇಮಿಸಿ',
  },
};

export function getTranslations(lang: AppLanguage): TranslationDict {
  return TRANSLATIONS[lang] || EN;
}

export function getDomainDisplay(domain: IssueDomain, lang: AppLanguage): string {
  const t = getTranslations(lang);
  if (domain === 'Waste') return t.waste;
  if (domain === 'Drainage') return t.drainage;
  if (domain === 'Traffic') return t.traffic;
  return t.govLand;
}

export function getPortalDisplay(role: PortalRole, lang: AppLanguage): string {
  const t = getTranslations(lang);
  if (role === 'citizen') return t.portalCitizen;
  if (role === 'municipality') return t.portalMunicipality;
  if (role === 'contractor') return t.portalContractor;
  return t.portalInspector;
}

export function speakPrompt(text: string, lang: AppLanguage) {
  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const opt = LANGUAGE_OPTIONS.find((l) => l.code === lang);
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = opt?.speechLang || 'en-IN';
    utter.rate = 0.95;
    window.speechSynthesis.speak(utter);
  } catch {
    // Gracefully skip if browser blocks speech synthesis
  }
}
