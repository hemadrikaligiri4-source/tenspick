import React, { useState } from 'react';
import {
  Sparkles,
  Bell,
  MessageCircle,
  HelpCircle,
  ChevronDown,
  Shield,
  User,
  LogOut,
  ExternalLink,
  CheckCircle2,
  Clock,
  Layers,
  Search,
} from 'lucide-react';
import { usePortal } from '../../context/PortalContext';

export const Navbar = ({ onToggleSidebar }) => {
  const {
    currentPersona,
    ROLES,
    isAdminRoute,
    navigateToPortal,
    projects,
    selectedProjectId,
    setSelectedProjectId,
    setOnboardingOpen,
    setActiveTab,
    setAdminSubTab,
    setAuthModalOpen,
    signOut,
    sheetsSyncStatus,
    lastSyncedAt,
    invoices,
    deliverables,
    tickets,
  } = usePortal();

  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const isStaffAdmin =
    isAdminRoute &&
    (currentPersona.role === ROLES.ADMIN || currentPersona.role === ROLES.PROJECT_MANAGER);

  // Compute pending actionable items
  const pendingDeliverables = deliverables.filter(
    (d) => d.status === 'Delivered' || d.status === 'Under Review'
  ).length;
  const pendingInvoices = invoices.filter((i) => i.status === 'Pending').length;
  const openTickets = tickets.filter((t) => t.status === 'Open').length;
  const totalNotifications = pendingDeliverables + pendingInvoices + openTickets;

  return (
    <header className="sticky top-0 z-40 w-full max-w-full overflow-x-clip border-b border-white/10 bg-[#0d0f17]/90 backdrop-blur-md">
      <div className="flex h-16 items-center justify-between gap-2 px-3 sm:px-6">
        {/* Left: Brand & Project Switcher */}
        <div className="flex items-center gap-2 sm:gap-4 min-w-0">
          <button
            onClick={onToggleSidebar}
            className="rounded-lg p-1.5 sm:p-2 text-slate-300 hover:bg-white/5 hover:text-white lg:hidden shrink-0"
            title="Toggle Menu"
          >
            <Layers className="h-5 w-5" />
          </button>

          {/* Logo */}
          <div
            onClick={() => setActiveTab('dashboard')}
            className="flex cursor-pointer items-center gap-2 sm:gap-3 group min-w-0"
          >
            <div className="relative flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-[#6C4CC4] via-[#8B5CF6] to-[#c084fc] shadow-lg shadow-purple-500/20 ring-1 ring-white/20 transition-transform group-hover:scale-105">
              <Sparkles className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-extrabold tracking-tight text-white text-base sm:text-lg truncate">
                  Tenspick
                </span>
                <span className="hidden sm:inline-block rounded-full bg-purple-500/20 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-purple-300 uppercase border border-purple-500/30">
                  Client Portal
                </span>
              </div>
              <p className="hidden sm:block text-[11px] text-slate-400 tracking-wide font-medium">
                From Spark to Scale
              </p>
            </div>
          </div>

          {/* Project Quick Switcher */}
          <div className="hidden md:flex items-center ml-4 pl-4 border-l border-white/10">
            <div className="flex items-center gap-2 bg-slate-900/80 border border-white/10 rounded-lg px-3 py-1.5 text-xs">
              <span className="text-slate-400 font-medium">Active Project:</span>
              <select
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="bg-transparent text-white font-semibold focus:outline-none cursor-pointer pr-2"
              >
                {projects.length === 0 ? (
                  <option value="" className="bg-slate-900 text-slate-300">
                    No active projects yet
                  </option>
                ) : (
                  projects.map((proj) => (
                    <option key={proj.id} value={proj.id} className="bg-slate-900 text-slate-100">
                      {proj.id} — {proj.name} ({proj.progress}%)
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>
        </div>

        {/* Right Actions: Sync Status, Account Badge, Contact, Notifications, Profile */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          {/* Google Sheets Live Sync Status Pill */}
          <button
            type="button"
            onClick={() => {
              if (isStaffAdmin) {
                setAdminSubTab('sheets');
                setActiveTab('admin');
              }
            }}
            className={`flex items-center gap-1.5 rounded-xl border px-2 sm:px-2.5 py-1.5 text-[10px] sm:text-[11px] font-semibold transition ${
              sheetsSyncStatus === 'synced'
                ? 'bg-emerald-950/50 border-emerald-500/30 text-emerald-300'
                : sheetsSyncStatus === 'syncing' || sheetsSyncStatus === 'connecting'
                ? 'bg-purple-950/50 border-purple-500/30 text-purple-300'
                : sheetsSyncStatus === 'error'
                ? 'bg-rose-950/50 border-rose-500/30 text-rose-300'
                : 'bg-slate-900/70 border-white/10 text-slate-300'
            } ${isStaffAdmin ? 'cursor-pointer hover:brightness-110' : 'cursor-default'}`}
            title={
              sheetsSyncStatus === 'synced'
                ? `Synced with Google Sheets (${lastSyncedAt || 'Live'})`
                : 'Sync status'
            }
          >
            <span
              className={`h-2 w-2 rounded-full shrink-0 ${
                sheetsSyncStatus === 'synced'
                  ? 'bg-emerald-400 animate-pulse'
                  : sheetsSyncStatus === 'syncing' || sheetsSyncStatus === 'connecting'
                  ? 'bg-purple-400 animate-ping'
                  : sheetsSyncStatus === 'error'
                  ? 'bg-rose-400'
                  : 'bg-amber-400'
              }`}
            />
            <span className="hidden sm:inline">
              {sheetsSyncStatus === 'synced'
                ? 'Sheets Live'
                : sheetsSyncStatus === 'syncing' || sheetsSyncStatus === 'connecting'
                ? 'Syncing...'
                : sheetsSyncStatus === 'error'
                ? 'Sync Error'
                : 'Local Mode'}
            </span>
            <span className="sm:hidden">
              {sheetsSyncStatus === 'synced' ? 'Live' : sheetsSyncStatus === 'error' ? 'Err' : 'Sync'}
            </span>
          </button>

          {/* Back to Client Portal shortcut when on /admin */}
          {isAdminRoute && (
            <button
              type="button"
              onClick={navigateToPortal}
              className="hidden sm:flex items-center gap-1 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 transition"
            >
              <span>Client View</span>
            </button>
          )}

          {/* Signed-in User Pill (No public role-switching into Admin) */}
          <div className="hidden sm:flex items-center gap-2 rounded-xl bg-purple-950/40 border border-purple-500/30 px-2.5 py-1.5 text-xs text-purple-200">
            <span className="font-semibold text-slate-200 text-[11px]">{currentPersona.name}</span>
            <span className="rounded bg-purple-500/30 px-1.5 py-0.5 text-[9px] font-bold text-purple-300 uppercase">
              {currentPersona.role.replace('_', ' ')}
            </span>
          </div>

          {/* Quick WhatsApp Support Direct CTA */}
          <a
            href="https://wa.me/919876543210?text=Hi%20Tenspick%20Team%2C%20I%20have%20an%20inquiry%20regarding%20my%20client%20portal%20project."
            target="_blank"
            rel="noopener noreferrer"
            className="hidden xl:flex items-center gap-1.5 rounded-xl bg-emerald-950/50 border border-emerald-500/30 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-900/60 transition"
            title="Chat directly with Tenspick PM on WhatsApp"
          >
            <MessageCircle className="h-3.5 w-3.5 text-emerald-400" />
            <span>WhatsApp PM</span>
          </a>

          {/* Notifications Bell */}
          <div className="relative">
            <button
              onClick={() => {
                setNotifDropdownOpen(!notifDropdownOpen);
                setProfileDropdownOpen(false);
              }}
              className="relative rounded-xl border border-white/10 bg-slate-900/60 p-2 text-slate-300 hover:bg-white/5 hover:text-white transition"
              title="Notifications & Action Required"
            >
              <Bell className="h-4 w-4" />
              {totalNotifications > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-purple-600 text-[10px] font-bold text-white shadow-lg shadow-purple-500/50">
                  {totalNotifications}
                </span>
              )}
            </button>

            {notifDropdownOpen && (
              <div className="absolute right-0 mt-2 w-[calc(100vw-1.5rem)] sm:w-80 max-w-sm rounded-2xl border border-white/15 bg-[#121522] p-3 shadow-2xl backdrop-blur-xl z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                    Notifications & Alerts
                  </h4>
                  <span className="rounded-full bg-purple-500/20 px-2 py-0.5 text-[10px] text-purple-300 font-semibold">
                    {totalNotifications} Pending
                  </span>
                </div>
                <div className="mt-2 space-y-2 max-h-72 overflow-y-auto">
                  {pendingDeliverables > 0 && (
                    <div
                      onClick={() => {
                        setActiveTab('deliverables');
                        setNotifDropdownOpen(false);
                      }}
                      className="cursor-pointer rounded-xl bg-purple-950/30 border border-purple-500/20 p-2.5 hover:bg-purple-900/40 transition"
                    >
                      <div className="flex items-center gap-2 text-purple-300 text-xs font-semibold">
                        <Clock className="h-3.5 w-3.5" />
                        <span>{pendingDeliverables} Deliverables Under Review</span>
                      </div>
                      <p className="text-[11px] text-slate-300 mt-1">
                        Client action needed: approve or request changes to advance milestone.
                      </p>
                    </div>
                  )}

                  {pendingInvoices > 0 && (
                    <div
                      onClick={() => {
                        setActiveTab('invoices');
                        setNotifDropdownOpen(false);
                      }}
                      className="cursor-pointer rounded-xl bg-amber-950/30 border border-amber-500/20 p-2.5 hover:bg-amber-900/40 transition"
                    >
                      <div className="flex items-center gap-2 text-amber-300 text-xs font-semibold">
                        <Shield className="h-3.5 w-3.5" />
                        <span>{pendingInvoices} Pending Invoices</span>
                      </div>
                      <p className="text-[11px] text-slate-300 mt-1">
                        Milestone invoice pending clearance. Instant UPI & card payment available.
                      </p>
                    </div>
                  )}

                  {openTickets > 0 && (
                    <div
                      onClick={() => {
                        setActiveTab('support');
                        setNotifDropdownOpen(false);
                      }}
                      className="cursor-pointer rounded-xl bg-blue-950/30 border border-blue-500/20 p-2.5 hover:bg-blue-900/40 transition"
                    >
                      <div className="flex items-center gap-2 text-blue-300 text-xs font-semibold">
                        <HelpCircle className="h-3.5 w-3.5" />
                        <span>{openTickets} Open Support Ticket</span>
                      </div>
                      <p className="text-[11px] text-slate-300 mt-1">
                        Assigned under active 24-hr SLA guarantee.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Onboarding Tour Trigger */}
          <button
            onClick={() => setOnboardingOpen(true)}
            className="rounded-xl border border-white/10 bg-slate-900/60 p-2 text-slate-300 hover:bg-white/5 hover:text-white transition"
            title="Launch 3-step Onboarding Guide"
          >
            <HelpCircle className="h-4 w-4" />
          </button>

          {/* User Profile Avatar & Menu */}
          <div className="relative">
            <button
              onClick={() => {
                setProfileDropdownOpen(!profileDropdownOpen);
                setNotifDropdownOpen(false);
              }}
              className="flex items-center gap-1.5 sm:gap-2 rounded-xl border border-white/10 bg-slate-900/60 p-1 pr-2 hover:border-purple-500/40 transition max-w-[140px] sm:max-w-none"
            >
              {currentPersona.avatar ? (
                <img
                  src={currentPersona.avatar}
                  alt={currentPersona.name}
                  className="h-7 w-7 shrink-0 rounded-lg object-cover ring-1 ring-purple-500/40"
                />
              ) : (
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-purple-600/40 text-[11px] font-bold text-white uppercase">
                  {currentPersona.name.slice(0, 2)}
                </div>
              )}
              <span className="text-[11px] font-semibold text-slate-200 truncate sm:hidden">
                {currentPersona.name}
              </span>
              <ChevronDown className="h-3 w-3 text-slate-400 shrink-0 hidden sm:block" />
            </button>

            {profileDropdownOpen && (
              <div className="absolute right-0 mt-2 w-[calc(100vw-1.5rem)] sm:w-64 max-w-xs rounded-2xl border border-white/15 bg-[#121522] p-2 shadow-2xl backdrop-blur-xl z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="px-3 py-2 border-b border-white/10">
                  <p className="font-semibold text-slate-100 text-xs">{currentPersona.name}</p>
                  <p className="text-[11px] text-slate-400 truncate">{currentPersona.email}</p>
                  <span className="inline-block mt-1 rounded bg-purple-500/20 px-1.5 py-0.5 text-[9px] font-semibold text-purple-300 uppercase">
                    {currentPersona.role}
                  </span>
                </div>
                <div className="mt-1 space-y-1">
                  <button
                    onClick={() => {
                      setActiveTab('profile');
                      setProfileDropdownOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 hover:bg-white/5"
                  >
                    <User className="h-3.5 w-3.5 text-slate-400" />
                    <span>Company & Profile Settings</span>
                  </button>
                  <button
                    onClick={() => {
                      setOnboardingOpen(true);
                      setProfileDropdownOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 hover:bg-white/5"
                  >
                    <HelpCircle className="h-3.5 w-3.5 text-slate-400" />
                    <span>Review 3-Step Guide</span>
                  </button>
                  <button
                    onClick={() => {
                      setActiveTab('legal');
                      setProfileDropdownOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 hover:bg-white/5"
                  >
                    <Shield className="h-3.5 w-3.5 text-slate-400" />
                    <span>Terms, Privacy & Policies</span>
                  </button>
                  <div className="border-t border-white/10 pt-1 space-y-1">
                    <button
                      onClick={() => {
                        setAuthModalOpen(true);
                        setProfileDropdownOpen(false);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-purple-300 hover:bg-purple-500/10"
                    >
                      <User className="h-3.5 w-3.5" />
                      <span>Sign In / Switch Account</span>
                    </button>
                    <button
                      onClick={() => {
                        signOut();
                        setProfileDropdownOpen(false);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-rose-400 hover:bg-rose-500/10"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

