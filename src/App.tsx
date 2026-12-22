/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { CheckCircle2, Info, X } from 'lucide-react';
import { PortalRole } from './types/civic';
import { CivicProvider, useCivic } from './context/CivicContext';
import { LoginScreen, PortalSelectionScreen } from './components/PortalEntry';
import { CitizenPortal } from './components/portals/CitizenPortal';
import { MunicipalityPortal } from './components/portals/MunicipalityPortal';
import { ContractorPortal } from './components/portals/ContractorPortal';
import { InspectorPortal } from './components/portals/InspectorPortal';

const ToastBanner: React.FC = () => {
  const { toast, clearToast } = useCivic();
  if (!toast) return null;

  const tone =
    toast.type === 'success'
      ? 'bg-emerald-900 text-white border-emerald-700'
      : toast.type === 'error'
        ? 'bg-rose-900 text-white border-rose-700'
        : 'bg-[#0C2340] text-white border-slate-700';

  return (
    <div
      role="status"
      className={`fixed bottom-5 right-5 z-[100] flex items-center gap-3 px-4 py-3 rounded-xl border shadow-lg text-sm font-medium max-w-sm ${tone}`}
    >
      {toast.type === 'success' ? (
        <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
      ) : (
        <Info className="w-4 h-4 text-blue-300 shrink-0" />
      )}
      <span className="flex-1">{toast.message}</span>
      <button
        type="button"
        onClick={clearToast}
        className="p-0.5 rounded hover:bg-white/10"
        aria-label="Dismiss notification"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

const CivicAppShell: React.FC = () => {
  const { authReady, authUser, authProfile, signOutUser, firebasePermissionWarning } = useCivic();
  const [stage, setStage] = useState<'select' | 'login' | 'portal'>('select');
  const [activeRole, setActiveRole] = useState<PortalRole>('citizen');

  React.useEffect(() => {
    if (authReady && authUser && authProfile) {
      setActiveRole(authProfile.role);
      setStage('portal');
    }
  }, [authReady, authUser, authProfile]);

  const handlePickRole = (role: PortalRole) => {
    setActiveRole(role);
    setStage(authUser ? 'portal' : 'login');
  };

  const handleAuthenticated = (role: PortalRole) => {
    setActiveRole(role);
    setStage('portal');
  };

  const handleSwitchPortal = (role: PortalRole) => {
    setActiveRole(role);
    setStage('portal');
  };

  const handleLogout = async () => {
    await signOutUser();
    setStage('select');
  };

  return (
    <>
      {firebasePermissionWarning && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-amber-900 text-center font-medium">
          {firebasePermissionWarning}
        </div>
      )}

      {stage === 'select' && <PortalSelectionScreen onPickRole={handlePickRole} />}

      {stage === 'login' && (
        <LoginScreen
          selectedRole={activeRole}
          onChangeRole={setActiveRole}
          onBack={() => setStage('select')}
          onAuthenticated={handleAuthenticated}
        />
      )}

      {stage === 'portal' && activeRole === 'citizen' && (
        <CitizenPortal onSwitchPortal={handleSwitchPortal} onLogout={handleLogout} />
      )}
      {stage === 'portal' && activeRole === 'municipality' && (
        <MunicipalityPortal onSwitchPortal={handleSwitchPortal} onLogout={handleLogout} />
      )}
      {stage === 'portal' && activeRole === 'contractor' && (
        <ContractorPortal onSwitchPortal={handleSwitchPortal} onLogout={handleLogout} />
      )}
      {stage === 'portal' && activeRole === 'inspector' && (
        <InspectorPortal onSwitchPortal={handleSwitchPortal} onLogout={handleLogout} />
      )}

      <ToastBanner />
    </>
  );
};

export default function App() {
  return (
    <CivicProvider>
      <CivicAppShell />
    </CivicProvider>
  );
}
