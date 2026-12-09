import React, { useState } from 'react';
import { usePortal, PortalProvider } from './context/PortalContext';
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';
import { Footer } from './components/layout/Footer';
import { ToastContainer } from './components/layout/ToastContainer';

// Views
import { DashboardView } from './components/views/DashboardView';
import { ProjectsView } from './components/views/ProjectsView';
import { DeliverablesView } from './components/views/DeliverablesView';
import { FeedbackView } from './components/views/FeedbackView';
import { MessagesView } from './components/views/MessagesView';
import { FilesView } from './components/views/FilesView';
import { InvoicesView } from './components/views/InvoicesView';
import { SupportView } from './components/views/SupportView';
import { MeetingsView } from './components/views/MeetingsView';
import { ProfileSettingsView } from './components/views/ProfileSettingsView';
import { LegalPoliciesView } from './components/views/LegalPoliciesView';
import { AdminPanelView } from './components/views/AdminPanelView';

// Modals
import { OnboardingModal } from './components/modals/OnboardingModal';
import { AuthModal } from './components/modals/AuthModal';
import { DeliverablePreviewModal } from './components/modals/DeliverablePreviewModal';
import { ApprovalModal } from './components/modals/ApprovalModal';
import { ChangeRequestModal } from './components/modals/ChangeRequestModal';
import { MilestoneCheckinModal } from './components/modals/MilestoneCheckinModal';
import { FinalFeedbackModal } from './components/modals/FinalFeedbackModal';
import { PaymentModal } from './components/modals/PaymentModal';
import { InvoicePrintModal } from './components/modals/InvoicePrintModal';
import { BookMeetingModal } from './components/modals/BookMeetingModal';
import { RaiseTicketModal } from './components/modals/RaiseTicketModal';
import { PortalFeedbackModal } from './components/modals/PortalFeedbackModal';
import { UploadDeliverableModal } from './components/modals/UploadDeliverableModal';

const PortalApp = () => {
  const {
    activeTab,
    isAuthenticated,
    isAdminRoute,
    authenticateUser,
    navigateToPortal,
  } = usePortal();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const handleGateLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setIsLoggingIn(true);
    const res = await authenticateUser(loginEmail, loginPassword);
    setIsLoggingIn(false);
    if (!res.ok) {
      setLoginError(res.error);
    } else {
      setLoginPassword('');
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#090b13] text-slate-100 flex items-center justify-center p-4 font-sans">
        <div className="relative w-full max-w-md rounded-3xl border border-white/15 bg-[#0f121e] p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="text-center space-y-1.5">
            <span className="inline-block rounded-full bg-purple-500/20 border border-purple-500/30 px-3 py-1 text-[11px] font-bold text-purple-300 uppercase tracking-wider">
              {isAdminRoute ? 'Tenspick Admin Portal' : 'Tenspick Client Space'}
            </span>
            <h1 className="text-2xl font-extrabold text-white tracking-tight">
              {isAdminRoute ? 'Admin Sign In' : 'Sign In to Your Workspace'}
            </h1>
            <p className="text-xs text-slate-400">
              {isAdminRoute
                ? 'Authorized Tenspick administrators and project managers only.'
                : 'Enter your registered email and password to access your project.'}
            </p>
          </div>

          {loginError && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 p-3 text-xs text-rose-200">
              {loginError}
            </div>
          )}

          <form onSubmit={handleGateLogin} className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Email Address</label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="name@company.com"
                className="w-full rounded-xl bg-slate-950 border border-white/10 px-3.5 py-2.5 text-white focus:border-purple-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Password</label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-xl bg-slate-950 border border-white/10 px-3.5 py-2.5 text-white focus:border-purple-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full rounded-xl bg-gradient-to-r from-[#6C4CC4] to-[#825de0] py-2.5 font-bold text-white shadow-lg shadow-purple-600/30 hover:brightness-110 disabled:opacity-50 transition"
            >
              {isLoggingIn ? 'Verifying...' : isAdminRoute ? 'Sign In to Admin Panel' : 'Sign In to Client Portal'}
            </button>
          </form>

          <div className="pt-4 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400">
            <a href="mailto:contact@tenspick.com" className="text-purple-400 hover:underline">
              contact@tenspick.com
            </a>
            {isAdminRoute && (
              <button
                type="button"
                onClick={navigateToPortal}
                className="text-slate-300 hover:text-white underline"
              >
                Back to Client Portal
              </button>
            )}
          </div>
        </div>
        <ToastContainer />
      </div>
    );
  }

  // Render view corresponding to activeTab (matching 12 sections in PDF sitemap)
  const renderActiveView = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardView />;
      case 'projects':
        return <ProjectsView />;
      case 'deliverables':
        return <DeliverablesView />;
      case 'feedback':
        return <FeedbackView />;
      case 'messages':
        return <MessagesView />;
      case 'files':
        return <FilesView />;
      case 'invoices':
        return <InvoicesView />;
      case 'support':
        return <SupportView />;
      case 'meetings':
        return <MeetingsView />;
      case 'profile':
        return <ProfileSettingsView />;
      case 'legal':
        return <LegalPoliciesView />;
      case 'admin':
        return <AdminPanelView />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <div className="min-h-screen bg-[#090b13] text-slate-100 flex flex-col font-sans selection:bg-purple-600/30 selection:text-purple-200">
      {/* Navbar with Role Switcher, WhatsApp Direct, Notifications */}
      <Navbar onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} />

      {/* Main Layout Area */}
      <div className="flex flex-1 w-full">
        {/* Sidebar Navigation */}
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        {/* Content Pane */}
        <main className="flex-1 w-full max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 min-h-[calc(100vh-4rem)] overflow-x-hidden">
          {renderActiveView()}
        </main>
      </div>

      {/* Footer */}
      <Footer />

      {/* Toast Notifications */}
      <ToastContainer />

      {/* Global Modals */}
      <OnboardingModal />
      <AuthModal />
      <DeliverablePreviewModal />
      <ApprovalModal />
      <ChangeRequestModal />
      <MilestoneCheckinModal />
      <FinalFeedbackModal />
      <PaymentModal />
      <InvoicePrintModal />
      <BookMeetingModal />
      <RaiseTicketModal />
      <PortalFeedbackModal />
      <UploadDeliverableModal />
    </div>
  );
};

export default function App() {
  return (
    <PortalProvider>
      <PortalApp />
    </PortalProvider>
  );
}
