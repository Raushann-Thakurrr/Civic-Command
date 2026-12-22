import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  HardHat,
  KeyRound,
  Mail,
  ShieldCheck,
  Smartphone,
  Users,
  Volume2,
} from 'lucide-react';
import { PortalRole } from '../types/civic';
import { CivicBrandLogo } from './CivicBrandLogo';
import { LanguageSelector } from './LanguageSelector';
import { useCivic } from '../context/CivicContext';
import { getTranslations, speakPrompt } from '../data/translations';
import { tr, trRoleLabel } from '../data/i18n/translate';

const CitySkylineSvg: React.FC<{ dark?: boolean }> = ({ dark = false }) => (
  <svg
    viewBox="0 0 1200 180"
    preserveAspectRatio="xMidYMax slice"
    className="w-full h-full pointer-events-none select-none"
    aria-hidden="true"
  >
    <path
      d="M0 180 L0 120 L60 120 L60 95 L110 95 L110 130 L160 130 L160 65 L220 65 L220 110 L265 110 L265 80 L330 80 L330 125 L380 125 L380 42 L440 42 L440 100 L490 100 L490 74 L550 74 L550 118 L610 118 L610 56 L665 56 L665 104 L720 104 L720 82 L780 82 L780 128 L840 128 L840 50 L900 50 L900 96 L955 96 L955 120 L1020 120 L1020 70 L1085 70 L1085 112 L1145 112 L1145 92 L1200 92 L1200 180 Z"
      fill={dark ? '#1E3A5F' : '#CBD5E1'}
      fillOpacity={dark ? '0.65' : '0.45'}
    />
    <path
      d="M0 180 L0 142 Q180 118 360 148 T720 142 T1080 148 T1200 138 L1200 180 Z"
      fill={dark ? '#0F766E' : '#16A34A'}
      fillOpacity={dark ? '0.32' : '0.18'}
    />
    <path
      d="M0 180 L0 156 Q240 136 500 160 T1000 154 L1200 160 L1200 180 Z"
      fill={dark ? '#16A34A' : '#0D9468'}
      fillOpacity={dark ? '0.28' : '0.25'}
    />
  </svg>
);

export const PortalSelectionScreen: React.FC<{ onPickRole: (role: PortalRole) => void }> = ({
  onPickRole,
}) => {
  const { complaints, language } = useCivic();
  const t = getTranslations(language);

  const cards: {
    role: PortalRole;
    title: string;
    subtitle: string;
    cardClass: string;
    iconBg: string;
    textClass: string;
    icon: React.ReactNode;
    stat: string;
  }[] = [
    {
      role: 'citizen',
      title: t.portalCitizen,
      subtitle: tr('Report city issues with a live photo and track work status', language),
      cardClass: 'bg-[#1D63ED] hover:bg-[#1854CB] text-white border-[#1D63ED]',
      iconBg: 'bg-white/15 text-white',
      textClass: 'text-blue-100',
      icon: <Users className="w-7 h-7" />,
      stat: `${complaints.length} ${tr('Total Complaints', language)}`,
    },
    {
      role: 'municipality',
      title: t.portalMunicipality,
      subtitle: tr('View map, check complaints, assign contractors and inspectors', language),
      cardClass: 'bg-[#0D9468] hover:bg-[#0A7B56] text-white border-[#0D9468]',
      iconBg: 'bg-white/15 text-white',
      textClass: 'text-emerald-100',
      icon: <Building2 className="w-7 h-7" />,
      stat: `${complaints.filter((c) => c.status === 'Pending' || c.status === 'Under Review').length} ${tr('Pending Review', language)}`,
    },
    {
      role: 'contractor',
      title: t.portalContractor,
      subtitle: tr('See assigned work, add daily photos, and update progress', language),
      cardClass: 'bg-[#FEF3C7] hover:bg-[#FDE68A] text-slate-900 border-amber-200',
      iconBg: 'bg-amber-500/15 text-amber-700',
      textClass: 'text-slate-700',
      icon: <HardHat className="w-7 h-7" />,
      stat: `${complaints.filter((c) => Boolean(c.assignedContractorId)).length} ${tr('Assigned Works', language)}`,
    },
    {
      role: 'inspector',
      title: t.portalInspector,
      subtitle: tr('Visit sites, check disputed work, and upload inspection reports', language),
      cardClass: 'bg-[#EDE9FE] hover:bg-[#DDD6FE] text-slate-900 border-violet-200',
      iconBg: 'bg-violet-600/15 text-violet-700',
      textClass: 'text-slate-700',
      icon: <ShieldCheck className="w-7 h-7" />,
      stat: `${complaints.filter((c) => c.status === 'Disputed').length} ${tr('Open Disputes', language)}`,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex flex-col justify-between relative overflow-hidden">
      <div className="relative z-20 flex items-center justify-end gap-2 px-5 pt-4">
        <button
          type="button"
          onClick={() => speakPrompt(`${t.choosePortal}. ${t.unifiedSubtitle}`, language)}
          className="inline-flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <Volume2 className="w-3.5 h-3.5 text-blue-600" />
          {t.listenAudio}
        </button>
        <LanguageSelector />
      </div>

      <main className="flex-1 flex flex-col items-center justify-center px-5 py-8 relative z-10">
        <div className="max-w-3xl w-full text-center">
          <div className="flex justify-center mb-3">
            <CivicBrandLogo size="lg" />
          </div>
          <p className="text-sm sm:text-base text-slate-600 font-medium">
            {t.tagline}
          </p>

          <h1 className="mt-9 text-xl sm:text-2xl font-bold text-slate-900">
            {t.choosePortal}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {t.unifiedSubtitle}
          </p>

          <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
            {cards.map((c) => (
              <button
                key={c.role}
                type="button"
                onClick={() => onPickRole(c.role)}
                className={`group rounded-2xl border p-6 transition-all duration-150 shadow-sm hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${c.cardClass}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${c.iconBg}`}>
                    {c.icon}
                  </div>
                  <ArrowRight className="w-5 h-5 opacity-70 group-hover:translate-x-1 transition-transform shrink-0 mt-1" />
                </div>
                <div className="mt-4">
                  <div className="font-display font-bold text-lg">{c.title}</div>
                  <p className={`text-sm mt-1 leading-snug ${c.textClass}`}>{c.subtitle}</p>
                  <div className={`text-xs font-mono mt-3 opacity-85 tabular-nums ${c.textClass}`}>
                    {c.stat}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </main>

      <div className="h-28 sm:h-36 w-full shrink-0 -mt-6">
        <CitySkylineSvg />
      </div>
    </div>
  );
};

export const LoginScreen: React.FC<{
  selectedRole: PortalRole;
  onChangeRole: (role: PortalRole) => void;
  onBack: () => void;
  onAuthenticated: (role: PortalRole) => void;
}> = ({ selectedRole, onChangeRole, onBack, onAuthenticated }) => {
  const {
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    sendPasswordReset,
    showToast,
    language,
  } = useCivic();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [remember, setRemember] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSubmitting(true);
    try {
      const targetRole =
        mode === 'signup'
          ? await signUpWithEmail(fullName, email, password, selectedRole)
          : await signInWithEmail(email, password, selectedRole);
      showToast(
        mode === 'signup'
          ? `Account created! Welcome to ${trRoleLabel(targetRole, language)}`
          : `${tr('Sign In', language)} - ${trRoleLabel(targetRole, language)}`
      );
      onAuthenticated(targetRole);
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err);
      if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password')) {
        setAuthError('Incorrect email or password. Please check and try again.');
      } else if (raw.includes('auth/user-not-found')) {
        setAuthError('No account found with this email. Switch to Sign Up to create one.');
      } else if (raw.includes('auth/email-already-in-use')) {
        setAuthError('This email already has an account. Switch to Login to sign in.');
      } else if (raw.includes('auth/weak-password')) {
        setAuthError('Password must be at least 6 characters.');
      } else if (raw.includes('auth/invalid-email')) {
        setAuthError('Please enter a valid email address.');
      } else if (raw.includes('auth/operation-not-allowed')) {
        setAuthError(
          'Enable Email/Password in Firebase Console → Authentication → Sign-in method.'
        );
      } else if (raw.includes('auth/unauthorized-domain')) {
        setAuthError(
          'Add this app URL to Firebase Console → Authentication → Settings → Authorized domains.'
        );
      } else {
        setAuthError(raw.replace(/^Firebase:\s*/i, ''));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setSubmitting(true);
    try {
      const targetRole = await signInWithGoogle(selectedRole);
      showToast(`${tr('Sign In', language)} - ${trRoleLabel(targetRole, language)}`);
      onAuthenticated(targetRole);
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err);
      if (raw.includes('auth/operation-not-allowed')) {
        setAuthError('Enable Google Sign-In in Firebase Console → Authentication → Sign-in method.');
      } else if (raw.includes('auth/unauthorized-domain')) {
        setAuthError(
          'Add this app URL to Firebase Console → Authentication → Settings → Authorized domains.'
        );
      } else if (raw.includes('auth/popup-closed-by-user')) {
        setAuthError('Google sign-in window was closed.');
      } else {
        setAuthError(raw.replace(/^Firebase:\s*/i, ''));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      setAuthError('Enter your email address above first, then click Forgot Password.');
      return;
    }
    setAuthError(null);
    try {
      await sendPasswordReset(email);
      showToast('Password reset link sent to your email.', 'info');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message.replace(/^Firebase:\s*/i, '') : 'Could not send reset email.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F4F7FB]">
      {/* Left Brand Panel */}
      <div className="lg:w-[44%] bg-[#0C2340] text-white flex flex-col justify-between relative overflow-hidden p-8 lg:p-12 min-h-[260px]">
        <div className="relative z-10">
          <div className="flex items-center justify-between gap-3 mb-8">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-sm text-slate-300 hover:text-white"
            >
              <ArrowLeft className="w-4 h-4" />
              {tr('All Portals', language)}
            </button>
            <LanguageSelector compact />
          </div>
          <CivicBrandLogo dark size="lg" />
          <h2 className="mt-8 text-2xl sm:text-3xl font-bold leading-tight text-balance max-w-md">
            {tr('Keep our city clean, safe, and easy to manage', language)}
          </h2>
          <p className="mt-3 text-sm text-slate-300 max-w-md leading-relaxed">
            {tr('Waste, drainage, traffic, and government land complaints stay connected in one website so everyone can see the latest update.', language)}
          </p>
        </div>

        <div className="mt-8 -mx-8 -mb-8 lg:-mx-12 lg:-mb-12 h-36 lg:h-44">
          <CitySkylineSvg dark />
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-7 sm:p-8 shadow-sm">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-slate-900">
              {mode === 'login' ? tr('Welcome Back!', language) : tr('Create Account', language)}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              {tr('Sign in to access your', language)}{' '}
              <strong className="text-slate-800">{trRoleLabel(selectedRole, language)}</strong>
            </p>
          </div>

          {/* Role dropdown */}
          <div className="mt-5">
            <label className="block text-xs font-medium text-slate-600 mb-1.5">{tr('Portal Access', language)}</label>
            <select
              value={selectedRole}
              onChange={(e) => {
                onChangeRole(e.target.value as PortalRole);
                setAuthError(null);
              }}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="citizen">{trRoleLabel('citizen', language)}</option>
              <option value="municipality">{trRoleLabel('municipality', language)}</option>
              <option value="contractor">{trRoleLabel('contractor', language)}</option>
              <option value="inspector">{trRoleLabel('inspector', language)}</option>
            </select>
          </div>

          {/* Tabs */}
          <div className="mt-5 grid grid-cols-2 border-b border-slate-200">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setAuthError(null);
              }}
              className={`pb-2.5 text-sm font-semibold border-b-2 transition-colors ${
                mode === 'login'
                  ? 'border-[#1D63ED] text-[#1D63ED]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {tr('Login', language)}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setAuthError(null);
              }}
              className={`pb-2.5 text-sm font-semibold border-b-2 transition-colors ${
                mode === 'signup'
                  ? 'border-[#1D63ED] text-[#1D63ED]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {tr('Sign Up', language)}
            </button>
          </div>

          {authError && (
            <div className="mt-4 rounded-lg bg-rose-50 border border-rose-200 px-3 py-2.5 text-xs text-rose-800 leading-relaxed">
              {authError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{tr('Full Name', language)}</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={tr('Enter your full name', language)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {tr('Mobile Number / Email', language)}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">{tr('Password', language)}</label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showPwd ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={tr('Enter password', language)}
                  minLength={6}
                  className="w-full rounded-lg border border-slate-300 pl-9 pr-10 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  aria-label="Toggle password visibility"
                >
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                {tr('Remember Me', language)}
              </label>
              <button
                type="button"
                onClick={handleForgotPassword}
                className="text-[#1D63ED] font-medium hover:underline"
              >
                {tr('Forgot Password?', language)}
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-lg bg-[#1D63ED] text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-60 transition-colors"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                  ? tr('Sign In', language)
                  : tr('Create Account & Continue', language)}
            </button>
          </form>

          <div className="relative my-5 text-center">
            <div className="border-t border-slate-200" />
            <span className="bg-white px-3 text-xs text-slate-400 absolute left-1/2 -translate-x-1/2 -top-2">
              {tr('or continue with', language)}
            </span>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={handleGoogleLogin}
            className="w-full py-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2"
          >
            <Smartphone className="w-4 h-4 text-[#1D63ED]" />
            Continue with Google
          </button>

          <p className="mt-5 text-center text-[11px] text-slate-400">
            {tr('Student project prototype for Tekkali town services', language)}
          </p>
        </div>
      </div>
    </div>
  );
};
