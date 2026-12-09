import React, { useState } from 'react';
import {
  Star,
  Download,
  AlertTriangle,
  RefreshCw,
  Database,
  Link2,
  Unlink,
  Plus,
  CheckCircle2,
  Receipt,
  Trash2,
} from 'lucide-react';
import { usePortal } from '../../context/PortalContext';

export const AdminPanelView = () => {
  const {
    adminMetrics,
    projects,
    users,
    ROLES,
    feedbackItems,
    portalFeedbacks,
    testimonials,
    togglePublishTestimonial,
    finalFeedbacks,
    serviceTemplates,
    invoices,
    addToast,
    adminSubTab,
    setAdminSubTab,
    sheetsUrl,
    sheetsSyncStatus,
    lastSyncedAt,
    sheetsError,
    connectGoogleSheets,
    disconnectGoogleSheets,
    seedGoogleSheets,
    syncNow,
    createProject,
    updateProjectStatus,
    deleteProject,
    updateChangeRequestStatus,
    verifyAndMarkInvoicePaid,
    createInvoice,
    adminCreateUser,
    toggleUserApproval,
    deleteUser,
  } = usePortal();

  const [urlInput, setUrlInput] = useState(sheetsUrl || '');
  const adminTab = adminSubTab || 'analytics';
  const setAdminTab = setAdminSubTab;

  // New Project form state
  const [showNewProject, setShowNewProject] = useState(false);
  const [newProjName, setNewProjName] = useState('');
  const [newProjClientEmail, setNewProjClientEmail] = useState('');
  const [newProjService, setNewProjService] = useState('Web Development and E-commerce');
  const [newProjDate, setNewProjDate] = useState('2027-01-15');
  const [newProjSummary, setNewProjSummary] = useState('');

  // New Invoice form state
  const [invProjectId, setInvProjectId] = useState('');
  const activeInvProjectId = projects.some((p) => p.id === invProjectId)
    ? invProjectId
    : projects[0]?.id || '';
  const [invType, setInvType] = useState('Milestone Payment');
  const [invAmount, setInvAmount] = useState('50000');

  // New User form state
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserRole, setNewUserRole] = useState(ROLES.CLIENT);
  const [newUserCompany, setNewUserCompany] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserCanApprove, setNewUserCanApprove] = useState(true);

  // Filter feedback items with rating <= 3 stars for urgent personal follow-up (Section 8.3)
  const lowRatingAlerts = finalFeedbacks.filter(
    (f) => Object.values(f.ratings).some((r) => Number(r) <= 3) || f.alertTriggered
  );

  // Real CSV Export for Audit Logs
  const handleExportCSV = () => {
    const rows = [['Project ID', 'Project Name', 'User', 'Action', 'Timestamp', 'Type']];
    projects.forEach((p) => {
      (p.activityLog || []).forEach((log) => {
        rows.push([
          p.id,
          `"${(p.name || '').replace(/"/g, '""')}"`,
          `"${(log.user || '').replace(/"/g, '""')}"`,
          `"${(log.action || '').replace(/"/g, '""')}"`,
          `"${(log.timestamp || '').replace(/"/g, '""')}"`,
          log.type || 'update',
        ]);
      });
    });

    const csvContent = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `tenspick_audit_log_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    addToast('Audit Log Exported', 'Downloaded real CSV file with complete project activity logs.', 'success');
  };

  const handleCreateProject = (e) => {
    e.preventDefault();
    if (!newProjName.trim()) return;
    createProject({
      name: newProjName.trim(),
      clientEmail: newProjClientEmail.trim(),
      serviceType: newProjService,
      expectedDate: newProjDate,
      summary: newProjSummary.trim(),
    });
    setNewProjName('');
    setNewProjClientEmail('');
    setNewProjSummary('');
    setShowNewProject(false);
  };

  const handleCreateInvoice = (e) => {
    e.preventDefault();
    if (!activeInvProjectId) {
      addToast('No Project Selected', 'Create a project first before issuing an invoice.', 'warning');
      return;
    }
    if (!invType.trim() || !invAmount) return;
    createInvoice({
      projectId: activeInvProjectId,
      type: invType.trim(),
      amount: Number(invAmount),
    });
    setInvType('Milestone Payment');
    setInvAmount('50000');
  };

  return (
    <div className="space-y-6 pb-12 w-full min-w-0 max-w-full overflow-x-hidden animate-in fade-in duration-300">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-purple-500/20 border border-purple-500/30 px-3 py-0.5 text-xs font-bold text-purple-300">
              Section 10: Tenspick Agency Admin
            </span>
            <span className="text-xs text-slate-400">Operations & Executive Oversight</span>
          </div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight mt-1">
            Agency Operations & Client Intelligence
          </h1>
          <p className="text-xs text-slate-300">
            Create projects, verify UTR invoice settlements, triage feedback, and sync with Google Sheets.
          </p>
        </div>

        <button
          onClick={handleExportCSV}
          className="flex items-center gap-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 px-4 py-2 text-xs font-semibold text-slate-200 transition"
        >
          <Download className="h-4 w-4" />
          <span>Export Audit Log (CSV)</span>
        </button>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-4 shadow-xl">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
            Avg Client Rating
          </span>
          <div className="flex items-center gap-1.5 mt-1">
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
            <span className="text-xl font-bold font-mono text-white">
              {adminMetrics.averageRating} / 5.0
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-4 shadow-xl">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
            Net Promoter Score
          </span>
          <div className="mt-1">
            <span className="text-xl font-bold font-mono text-emerald-400">
              +{adminMetrics.nps} NPS
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-4 shadow-xl">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
            On-Time Delivery
          </span>
          <div className="mt-1">
            <span className="text-xl font-bold font-mono text-purple-300">
              {adminMetrics.onTimeDeliveryRate}%
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-4 shadow-xl">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
            Pending Approvals
          </span>
          <div className="mt-1">
            <span className="text-xl font-bold font-mono text-amber-400">
              {adminMetrics.pendingApprovalsCount} Items
            </span>
          </div>
        </div>

        <div className="col-span-2 sm:col-span-1 rounded-2xl border border-white/10 bg-slate-900/60 p-4 shadow-xl">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
            Active Revisions
          </span>
          <div className="mt-1">
            <span className="text-xl font-bold font-mono text-blue-400">
              {adminMetrics.activeRevisionsCount} Cycles
            </span>
          </div>
        </div>
      </div>

      {/* Admin Subtabs */}
      <div className="flex items-center gap-2 border-b border-white/10 pb-2 text-xs overflow-x-auto max-w-full">
        {[
          { id: 'analytics', label: `Projects (${projects.length})` },
          { id: 'users', label: `Users & Logins (${users.length})` },
          { id: 'inbox', label: `Feedback Inbox (${feedbackItems.length + portalFeedbacks.length})` },
          { id: 'billing', label: `Invoices & UTR (${invoices.length})` },
          { id: 'testimonials', label: `Testimonials (${testimonials.length})` },
          { id: 'templates', label: 'Service Templates' },
          { id: 'sheets', label: sheetsSyncStatus === 'synced' ? 'Google Sheets Live' : 'Google Sheets Sync' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setAdminTab(tab.id)}
            className={`shrink-0 rounded-xl px-3.5 sm:px-4 py-2 font-semibold transition whitespace-nowrap ${
              adminTab === tab.id
                ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Projects Overview + Creation & Live Status Editing */}
      {adminTab === 'analytics' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => setShowNewProject(!showNewProject)}
              className="flex items-center gap-2 rounded-xl bg-purple-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-purple-600/30 hover:bg-purple-500 transition"
            >
              <Plus className="h-4 w-4" />
              <span>Create New Client Project</span>
            </button>
          </div>

          {showNewProject && (
            <form
              onSubmit={handleCreateProject}
              className="rounded-3xl border border-purple-500/30 bg-purple-950/20 p-5 shadow-xl text-xs space-y-3"
            >
              <h3 className="font-bold text-white">Launch New Project Engagement</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input
                  type="text"
                  required
                  value={newProjName}
                  onChange={(e) => setNewProjName(e.target.value)}
                  placeholder="Project Name (e.g. Company Web Platform)"
                  className="rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white focus:border-purple-500 focus:outline-none"
                />
                <input
                  type="email"
                  value={newProjClientEmail}
                  onChange={(e) => setNewProjClientEmail(e.target.value)}
                  placeholder="Client Email (for scoped access)"
                  className="rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white focus:border-purple-500 focus:outline-none"
                />
                <select
                  value={newProjService}
                  onChange={(e) => setNewProjService(e.target.value)}
                  className="rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white focus:border-purple-500 focus:outline-none"
                >
                  {Object.keys(serviceTemplates).map((svc) => (
                    <option key={svc} value={svc}>
                      {svc}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={newProjDate}
                  onChange={(e) => setNewProjDate(e.target.value)}
                  className="rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white focus:border-purple-500 focus:outline-none"
                />
              </div>
              <textarea
                rows={2}
                value={newProjSummary}
                onChange={(e) => setNewProjSummary(e.target.value)}
                placeholder="Agreed scope summary..."
                className="w-full rounded-xl bg-slate-950 border border-white/10 p-2.5 text-white focus:border-purple-500 focus:outline-none resize-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewProject(false)}
                  className="px-4 py-2 text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-purple-600 px-5 py-2 font-bold text-white hover:bg-purple-500"
                >
                  Create & Sync Project
                </button>
              </div>
            </form>
          )}

          <div className="rounded-3xl border border-white/10 bg-slate-900/60 p-6 shadow-xl backdrop-blur-md">
            <h3 className="text-sm font-bold text-white mb-4">
              All Client Engagements & Live Progress Controls
            </h3>

            <div className="divide-y divide-white/5">
              {projects.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">
                  No projects created yet. Click "Create New Client Project" above to add your first project.
                </p>
              ) : (
              projects.map((proj) => (
                <div
                  key={proj.id}
                  className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-purple-300">
                        {proj.id}
                      </span>
                      <span className="font-bold text-white text-xs">{proj.name}</span>
                      <span className="rounded bg-white/5 px-2 py-0.5 text-[10px] text-slate-400">
                        {proj.serviceType}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      PM: {proj.pm?.name} • Start: {proj.startDate} • Expected: {proj.expectedDate}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-slate-400 text-[11px]">Progress:</span>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={proj.progress}
                        onChange={(e) =>
                          updateProjectStatus(proj.id, { progress: Number(e.target.value) })
                        }
                        className="w-24 accent-purple-500 cursor-pointer"
                      />
                      <span className="font-mono text-purple-300 font-bold w-9 text-right">
                        {proj.progress}%
                      </span>
                    </div>

                    <select
                      value={proj.status}
                      onChange={(e) =>
                        updateProjectStatus(proj.id, { status: e.target.value })
                      }
                      className="rounded-xl bg-slate-950 border border-white/10 px-2.5 py-1 text-[11px] font-bold text-white focus:border-purple-500 focus:outline-none"
                    >
                      <option value="Not Started">Not Started</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Waiting for Client">Waiting for Client</option>
                      <option value="In Review">In Review</option>
                      <option value="Completed">Completed</option>
                      <option value="On Hold">On Hold</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => deleteProject(proj.id)}
                      className="rounded-xl bg-rose-950/40 hover:bg-rose-900/60 p-1.5 text-rose-300 transition"
                      title="Delete project from Google Sheets"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Users & Logins Management */}
      {adminTab === 'users' && (
        <div className="space-y-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newUserName.trim() || !newUserEmail.trim()) return;
              const ok = adminCreateUser({
                name: newUserName,
                email: newUserEmail,
                role: newUserRole,
                company: newUserCompany,
                password: newUserPassword,
                canApprove: newUserCanApprove,
              });
              if (ok) {
                setNewUserName('');
                setNewUserEmail('');
                setNewUserCompany('');
                setNewUserPassword('');
              }
            }}
            className="rounded-3xl border border-purple-500/30 bg-purple-950/20 p-5 shadow-xl text-xs space-y-3"
          >
            <h3 className="font-bold text-white">Create New User / Client Login (Synced to Google Sheets)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={newUserName}
                onChange={(e) => setNewUserName(e.target.value)}
                placeholder="Full Name"
                className="rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white"
              />
              <input
                type="email"
                required
                value={newUserEmail}
                onChange={(e) => setNewUserEmail(e.target.value)}
                placeholder="Email Address"
                className="rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white"
              />
              <input
                type="text"
                value={newUserCompany}
                onChange={(e) => setNewUserCompany(e.target.value)}
                placeholder="Company Name"
                className="rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white"
              />
              <select
                value={newUserRole}
                onChange={(e) => setNewUserRole(e.target.value)}
                className="rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white"
              >
                <option value={ROLES.CLIENT}>Client (Main User)</option>
                <option value={ROLES.CLIENT_TEAM}>Client Team Member</option>
                <option value={ROLES.PROJECT_MANAGER}>Tenspick Project Manager</option>
                <option value={ROLES.TEAM_MEMBER}>Tenspick Team Specialist</option>
                <option value={ROLES.ADMIN}>Tenspick Admin</option>
              </select>
              <input
                type="password"
                required
                minLength={6}
                value={newUserPassword}
                onChange={(e) => setNewUserPassword(e.target.value)}
                placeholder="Set password (min 6 chars)"
                className="rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white font-mono"
              />
              <label className="flex items-center gap-2 text-slate-200 px-2">
                <input
                  type="checkbox"
                  checked={newUserCanApprove}
                  onChange={(e) => setNewUserCanApprove(e.target.checked)}
                  className="rounded border-white/20 bg-slate-950 text-purple-600"
                />
                <span>Can Approve Deliverables</span>
              </label>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="rounded-xl bg-purple-600 px-5 py-2 font-bold text-white hover:bg-purple-500"
              >
                Add User Account
              </button>
            </div>
          </form>

          <div className="rounded-3xl border border-white/10 bg-slate-900/60 p-6 shadow-xl space-y-3">
            <h3 className="text-sm font-bold text-white">All Registered Portal Logins ({users.length})</h3>
            <div className="divide-y divide-white/5">
              {users.map((u) => (
                <div
                  key={u.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-3">
                    {u.avatar ? (
                      <img
                        src={u.avatar}
                        alt={u.name}
                        className="h-9 w-9 rounded-full object-cover ring-1 ring-purple-500/30"
                      />
                    ) : (
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-purple-600/30 text-xs font-bold text-purple-200 ring-1 ring-purple-500/30 uppercase">
                        {u.name.slice(0, 2)}
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white">{u.name}</span>
                        <span className="rounded bg-purple-500/20 px-2 py-0.5 text-[10px] font-mono font-bold text-purple-300 uppercase">
                          {u.role}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        {u.email} • {u.company}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleUserApproval(u.id)}
                      className={`rounded-xl px-3 py-1.5 text-[11px] font-bold border transition ${
                        u.canApprove
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                          : 'bg-slate-800 text-slate-400 border-white/10'
                      }`}
                    >
                      {u.canApprove ? 'Can Approve' : 'No Approval Rights'}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteUser(u.id)}
                      className="rounded-xl bg-rose-950/40 hover:bg-rose-900/60 p-1.5 text-rose-300 transition"
                      title="Delete user from Google Sheets"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Unified Feedback Inbox */}
      {adminTab === 'inbox' && (
        <div className="space-y-4">
          {lowRatingAlerts.length > 0 && (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-950/30 p-4 text-xs text-rose-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-rose-400" />
                <span>
                  <strong>Client Follow-up Alert:</strong> {lowRatingAlerts.length} client submission requires personal outreach (Section 8.3 rule).
                </span>
              </div>
              <button
                onClick={() => addToast('Follow-up Dispatched', 'Alex Rivera assigned for personal client sync.', 'info')}
                className="rounded-lg bg-rose-600 px-3 py-1 font-bold text-white hover:bg-rose-500"
              >
                Assign Follow-Up
              </button>
            </div>
          )}

          <div className="rounded-3xl border border-white/10 bg-slate-900/60 p-6 shadow-xl space-y-4">
            <h3 className="text-sm font-bold text-white">Change Requests Triage</h3>

            <div className="space-y-3">
              {feedbackItems.map((fb) => (
                <div
                  key={fb.id}
                  className="rounded-2xl border border-white/5 bg-slate-950/60 p-4 text-xs space-y-2.5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-purple-300 font-bold">#{fb.id}</span>
                      <span className="font-semibold text-white">{fb.clientName}</span>
                      <span className="text-slate-400">on {fb.deliverableName}</span>
                    </div>
                    <select
                      value={fb.status}
                      onChange={(e) => updateChangeRequestStatus(fb.id, e.target.value)}
                      className="rounded-xl bg-slate-900 border border-white/10 px-2.5 py-1 text-[11px] font-bold text-white focus:border-purple-500 focus:outline-none"
                    >
                      <option value="Received">Received</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Done">Done</option>
                    </select>
                  </div>
                  <p className="text-slate-300 bg-white/[0.02] p-2.5 rounded-lg">
                    "{fb.comments}"
                  </p>
                </div>
              ))}
            </div>
          </div>

          {portalFeedbacks.length > 0 && (
            <div className="rounded-3xl border border-white/10 bg-slate-900/60 p-6 shadow-xl space-y-3">
              <h3 className="text-sm font-bold text-white">Portal Suggestions & Bug Reports (Section 8.4)</h3>
              {portalFeedbacks.map((pf) => (
                <div
                  key={pf.id}
                  className="rounded-2xl border border-white/5 bg-slate-950/60 p-3.5 text-xs space-y-1"
                >
                  <div className="flex justify-between">
                    <span className="font-bold text-purple-300">
                      [{pf.type}] {pf.submittedBy}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">{pf.createdAt}</span>
                  </div>
                  <p className="text-slate-200">{pf.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Invoices & UTR Payment Verification */}
      {adminTab === 'billing' && (
        <div className="space-y-5">
          <form
            onSubmit={handleCreateInvoice}
            className="rounded-3xl border border-purple-500/30 bg-purple-950/20 p-5 shadow-xl text-xs space-y-3"
          >
            <h3 className="font-bold text-white flex items-center gap-2">
              <Receipt className="h-4 w-4 text-purple-300" />
              <span>Issue New GST Invoice (Synced to Google Sheets)</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <select
                value={activeInvProjectId}
                onChange={(e) => setInvProjectId(e.target.value)}
                className="rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white"
              >
                {projects.length === 0 ? (
                  <option value="">No projects yet</option>
                ) : (
                  projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.id} — {p.name}
                    </option>
                  ))
                )}
              </select>
              <input
                type="text"
                required
                value={invType}
                onChange={(e) => setInvType(e.target.value)}
                placeholder="Milestone Description"
                className="rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white sm:col-span-2"
              />
              <input
                type="number"
                required
                min={100}
                value={invAmount}
                onChange={(e) => setInvAmount(e.target.value)}
                placeholder="Subtotal (INR)"
                className="rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white font-mono"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="rounded-xl bg-purple-600 px-5 py-2 font-bold text-white hover:bg-purple-500"
              >
                Issue GST Invoice (+18%)
              </button>
            </div>
          </form>

          <div className="rounded-3xl border border-white/10 bg-slate-900/60 p-6 shadow-xl space-y-3">
            <h3 className="text-sm font-bold text-white">All Invoices & UTR Payment Verifications</h3>
            {invoices.map((inv) => (
              <div
                key={inv.id}
                className="rounded-2xl border border-white/5 bg-slate-950/60 p-4 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-bold text-purple-300">{inv.invoiceNumber}</span>
                    <span className="font-semibold text-white">{inv.projectName}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        inv.status === 'Paid'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : inv.status === 'Verification Pending'
                          ? 'bg-blue-500/20 text-blue-300'
                          : 'bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      {inv.status}
                    </span>
                  </div>
                  <p className="text-slate-400 mt-1">
                    {inv.type} • Total: <strong className="text-emerald-400 font-mono">₹{inv.totalAmount.toLocaleString()}</strong>
                    {inv.transactionRef && <span className="ml-2 text-blue-300 font-mono">UTR: {inv.transactionRef}</span>}
                  </p>
                </div>

                {inv.status !== 'Paid' && (
                  <button
                    onClick={() => verifyAndMarkInvoicePaid(inv.id)}
                    className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 font-bold text-white hover:bg-emerald-500 transition shrink-0"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Verify & Mark Paid</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: Testimonials Manager */}
      {adminTab === 'testimonials' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-purple-950/20 border border-purple-500/30 p-4 text-xs text-purple-200">
            <strong>Website Testimonial Publishing Engine:</strong> Toggle approved client reviews for <strong>tenspick.com</strong> display.
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {testimonials.map((test) => (
              <div
                key={test.id}
                className="rounded-3xl border border-white/10 bg-slate-900/60 p-6 shadow-xl backdrop-blur-md flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star key={s} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase border ${
                        test.published
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                          : 'bg-slate-800 text-slate-400 border-white/5'
                      }`}
                    >
                      {test.published ? 'Live on tenspick.com' : 'Draft / Unpublished'}
                    </span>
                  </div>

                  <p className="text-xs text-slate-200 italic leading-relaxed">
                    "{test.quote}"
                  </p>
                </div>

                <div className="pt-3 border-t border-white/10 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={test.avatar}
                      alt={test.clientName}
                      className="h-8 w-8 rounded-full object-cover ring-1 ring-purple-500/30"
                    />
                    <div>
                      <h4 className="text-xs font-bold text-white">{test.clientName}</h4>
                      <p className="text-[10px] text-slate-400">{test.role} • {test.company}</p>
                    </div>
                  </div>

                  <button
                    onClick={() => togglePublishTestimonial(test.id)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                      test.published
                        ? 'bg-rose-950 text-rose-300 hover:bg-rose-900'
                        : 'bg-purple-600 text-white hover:bg-purple-500'
                    }`}
                  >
                    {test.published ? 'Unpublish' : 'Publish to Website'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: Deliverable Checklist Templates */}
      {adminTab === 'templates' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-slate-900/40 border border-white/10 p-4 text-xs text-slate-300">
            <strong>Standard Service Checklists:</strong> Ensures every new project kick-off starts with the exact agreed deliverable templates.
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Object.entries(serviceTemplates).map(([name, list]) => (
              <div
                key={name}
                className="rounded-3xl border border-white/10 bg-slate-900/60 p-5 shadow-xl space-y-3"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <h4 className="text-xs font-bold text-white">{name}</h4>
                  <span className="text-[10px] text-purple-300 font-mono">
                    {list.length} Items Template
                  </span>
                </div>
                <div className="space-y-1.5">
                  {list.slice(0, 4).map((it, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-xs text-slate-300">
                      <div className="h-1.5 w-1.5 rounded-full bg-purple-400" />
                      <span>{it.title}</span>
                    </div>
                  ))}
                  {list.length > 4 && (
                    <span className="text-[10px] text-slate-500 block pl-3.5">
                      + {list.length - 4} more standard deliverables...
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: Google Sheets Real-Time Database Sync */}
      {adminTab === 'sheets' && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-purple-500/30 bg-slate-900/60 p-6 shadow-xl backdrop-blur-md space-y-5 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  <Database className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    Google Sheets + Google Drive Live Sync
                  </h3>
                  <p className="text-xs text-slate-400">
                    Connect your Google Sheet via Apps Script to sync all 13 portal tables & Drive file uploads live.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase border ${
                    sheetsSyncStatus === 'synced'
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                      : sheetsSyncStatus === 'error'
                      ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                      : sheetsSyncStatus === 'syncing' || sheetsSyncStatus === 'connecting'
                      ? 'bg-purple-500/20 text-purple-300 border-purple-500/30'
                      : 'bg-slate-800 text-slate-300 border-white/10'
                  }`}
                >
                  {sheetsSyncStatus === 'synced'
                    ? `Live Synced${lastSyncedAt ? ` (${lastSyncedAt})` : ''}`
                    : sheetsSyncStatus === 'syncing'
                    ? 'Syncing...'
                    : sheetsSyncStatus === 'connecting'
                    ? 'Connecting...'
                    : sheetsSyncStatus === 'error'
                    ? 'Sync Error'
                    : 'Local Mode (Not Connected)'}
                </span>
              </div>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await connectGoogleSheets(urlInput);
              }}
              className="space-y-3"
            >
              <label className="block font-semibold text-slate-200">
                Deployed Google Apps Script Web App URL:
              </label>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://script.google.com/macros/s/AKfycbx.../exec"
                  className="flex-1 rounded-xl bg-slate-950 border border-white/10 px-4 py-2.5 text-xs text-white font-mono placeholder-slate-500 focus:border-purple-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sheetsSyncStatus === 'connecting' || sheetsSyncStatus === 'syncing'}
                  className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6C4CC4] to-[#825de0] px-5 py-2.5 font-bold text-white shadow-lg shadow-purple-600/30 hover:brightness-110 disabled:opacity-50 transition"
                >
                  <Link2 className="h-4 w-4" />
                  <span>{sheetsUrl ? 'Reconnect & Pull' : 'Connect & Sync'}</span>
                </button>
              </div>
            </form>

            {sheetsError && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-950/30 p-3 text-rose-200 flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{sheetsError}</span>
              </div>
            )}

            {sheetsUrl && (
              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => syncNow()}
                  className="flex items-center gap-1.5 rounded-xl bg-emerald-600/20 border border-emerald-500/30 px-3.5 py-2 font-semibold text-emerald-300 hover:bg-emerald-600/30 transition"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Sync Now</span>
                </button>
                <button
                  type="button"
                  onClick={() => seedGoogleSheets()}
                  className="flex items-center gap-1.5 rounded-xl bg-purple-600/20 border border-purple-500/30 px-3.5 py-2 font-semibold text-purple-200 hover:bg-purple-600/30 transition"
                >
                  <Database className="h-3.5 w-3.5" />
                  <span>Push All Local Data to Sheet</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    disconnectGoogleSheets();
                    setUrlInput('');
                  }}
                  className="flex items-center gap-1.5 rounded-xl bg-rose-950/40 border border-rose-500/30 px-3.5 py-2 font-semibold text-rose-300 hover:bg-rose-900/50 transition"
                >
                  <Unlink className="h-3.5 w-3.5" />
                  <span>Disconnect</span>
                </button>
              </div>
            )}

            <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4 space-y-2.5">
              <h4 className="font-bold text-purple-300 uppercase tracking-wider text-[11px]">
                How to Connect Your Google Sheet & Drive (2-Minute Setup)
              </h4>
              <ol className="list-decimal list-inside space-y-1.5 text-slate-300 leading-relaxed">
                <li>
                  Open <strong className="text-white">sheets.new</strong> to create a Google Sheet, then click{' '}
                  <strong className="text-white">Extensions → Apps Script</strong>.
                </li>
                <li>
                  Paste the latest script from <code className="text-purple-300">google-apps-script/Code.gs</code> and save.
                </li>
                <li>
                  Click <strong className="text-white">Deploy → New deployment → Web app</strong>, set{' '}
                  <em>Execute as: Me</em> and <em>Who has access: Anyone</em>, then click <strong className="text-white">Deploy</strong> and authorize Sheets + Drive permissions.
                </li>
                <li>
                  Copy the generated <code className="text-emerald-300">.../exec</code> URL and paste it above (or put it in <code className="text-purple-300">.env</code> as <code className="text-purple-300">VITE_GOOGLE_SHEETS_URL</code> for all users).
                </li>
              </ol>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
