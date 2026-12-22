import React, { useState } from 'react';
import {
  Bell,
  ChevronDown,
  LogOut,
  MapPin,
  Menu,
  X,
} from 'lucide-react';
import { PortalRole } from '../types/civic';
import { useCivic } from '../context/CivicContext';
import { CivicBrandLogo } from './CivicBrandLogo';
import { LanguageSelector } from './LanguageSelector';
import { tr, trRoleLabel } from '../data/i18n/translate';

export interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  badgeCount?: number;
}

interface PortalLayoutProps {
  role: PortalRole;
  roleLabel: string;
  roleTagBg: string;
  navItems: NavItem[];
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  onSwitchPortal: (role: PortalRole) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

const PORTAL_META: Record<PortalRole, string> = {
  citizen: 'Citizen Portal',
  municipality: 'Municipality Portal',
  contractor: 'Contractor Portal',
  inspector: 'Inspector Portal',
};

export const PortalLayout: React.FC<PortalLayoutProps> = ({
  role,
  roleLabel,
  roleTagBg,
  navItems,
  activeTab,
  onSelectTab,
  onSwitchPortal,
  onLogout,
  children,
}) => {
  const { notifications, users, settings, language } = useCivic();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);

  const unreadCount = notifications.filter((n) => n.targetRoles.includes(role) && !n.read).length;
  const currentUser = users[role];

  const handleNav = (id: string) => {
    onSelectTab(id);
    setMobileOpen(false);
  };

  const initials = currentUser.name
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  return (
    <div className="min-h-screen flex bg-[#F4F7FB] text-slate-900">
      {/* Mobile Sidebar Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-slate-950/50 z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar Navigation */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-[252px] shrink-0 bg-[#0C2340] text-slate-100 flex flex-col transition-transform duration-200 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="px-5 pt-5 pb-4 flex items-center justify-between border-b border-white/10">
          <div>
            <CivicBrandLogo dark size="sm" />
            <div className={`mt-2.5 inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-md ${roleTagBg}`}>
              {trRoleLabel(role, language)}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 rounded-md text-slate-300 hover:bg-white/10"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#1D63ED] text-white shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-white/8'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="shrink-0 opacity-90">{item.icon}</span>
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                  <span
                    className={`font-mono text-[11px] px-1.5 py-0.5 rounded tabular-nums ${
                      active ? 'bg-white/20 text-white' : 'bg-white/10 text-slate-200'
                    }`}
                  >
                    {item.badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10">
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>{tr('Switch / Logout', language)}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Top Header */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200/90 px-4 lg:px-7 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-1.5 text-sm font-medium text-slate-700 truncate">
              <MapPin className="w-4 h-4 text-blue-600 shrink-0" />
              <span className="truncate">{settings.cityLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <LanguageSelector compact />
            <button
              type="button"
              onClick={() => onSelectTab('notifications')}
              className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white font-mono text-[10px] font-semibold flex items-center justify-center tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setRoleMenuOpen((o) => !o)}
                className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors"
              >
                <span className="w-7 h-7 rounded-full bg-[#0C2340] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                  {initials}
                </span>
                <span className="hidden sm:block text-sm font-medium text-slate-800 max-w-[150px] truncate whitespace-nowrap">
                  {currentUser.name}
                </span>
                <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
              </button>

              {roleMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setRoleMenuOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-50">
                    <div className="px-3 py-2 border-b border-slate-100">
                      <div className="text-xs font-semibold text-slate-900 truncate">{currentUser.name}</div>
                      <div className="text-[11px] text-slate-500 truncate">{currentUser.email}</div>
                    </div>
                    <div className="px-3 pt-2 pb-1 text-[11px] font-medium text-slate-400">
                      {tr('Switch Portal View', language)}
                    </div>
                    {(['citizen', 'municipality', 'contractor', 'inspector'] as PortalRole[]).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => {
                          setRoleMenuOpen(false);
                          onSwitchPortal(r);
                        }}
                        className={`w-full text-left px-3 py-1.5 text-sm flex items-center justify-between hover:bg-slate-50 ${
                          r === role ? 'text-blue-600 font-semibold' : 'text-slate-700'
                        }`}
                      >
                        <span>{trRoleLabel(r, language) || PORTAL_META[r]}</span>
                        {r === role && <span className="text-[11px] text-blue-600">{tr('Active', language)}</span>}
                      </button>
                    ))}
                    <div className="border-t border-slate-100 mt-1.5 pt-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setRoleMenuOpen(false);
                          onLogout();
                        }}
                        className="w-full text-left px-3 py-1.5 text-sm text-rose-600 hover:bg-rose-50"
                      >
                        {tr('Back to Portal Selection', language)}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Active View Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
