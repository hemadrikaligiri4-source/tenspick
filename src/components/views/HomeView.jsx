import React, { useState } from 'react';
import {
  Sparkles,
  CheckCircle2,
  ArrowRight,
  Lock,
  Mail,
  User,
  Building2,
  Globe,
  Smartphone,
  Database,
  Bot,
  Palette,
  Megaphone,
  AlertCircle,
} from 'lucide-react';
import { usePortal } from '../../context/PortalContext';

const TENSPICK_DIFFERENTIATORS = [
  '1. Built for clarity: every milestone, deliverable, and revision lives in one unified workspace.',
  '2. Real-time Google Sheets and Google Drive sync keeps your project records and files always up to date.',
  '3. Dedicated Project Manager assigned from initial discovery all the way through production handover.',
  '4. Interactive deliverable previews let you inspect work, leave exact feedback, and approve in one click.',
  '5. Structured change-request tracking eliminates scope confusion and keeps delivery dates predictable.',
  '6. Direct project messaging and scheduled review meetings stay organized alongside your project timeline.',
  '7. Tailored engineering checklists for Web, Mobile, SaaS, CRM, AI Automation, Branding, and Marketing.',
  '8. Transparent milestone invoicing with GST-ready receipts and instant payment verification.',
  '9. Complete handover checklist covering source repositories, hosting, SSL, and team training.',
  '10. Post-launch warranty and SLA support so your product continues to scale reliably after release.',
];

const SERVICES_CATALOG = [
  {
    name: 'Web Development and E-commerce',
    icon: Globe,
    summary: 'Custom websites, high-converting storefronts, responsive UI systems, and SEO-ready production deployments.',
  },
  {
    name: 'Mobile / Application Development and SaaS',
    icon: Smartphone,
    summary: 'Cross-platform iOS and Android apps, scalable SaaS architectures, APIs, and store publishing.',
  },
  {
    name: 'CRM, POS and Custom Software',
    icon: Database,
    summary: 'Tailored internal operations tools, billing software, role-based permissions, and data migration.',
  },
  {
    name: 'AI Automation',
    icon: Bot,
    summary: 'End-to-end workflow automation across WhatsApp, Google Sheets, CRMs, and intelligent assistants.',
  },
  {
    name: 'Creative and Branding (Logo, Video Editing, Thumbnails)',
    icon: Palette,
    summary: 'Distinctive brand identity suites, high-retention video edits, thumbnails, and social media assets.',
  },
  {
    name: 'Digital Marketing',
    icon: Megaphone,
    summary: 'Performance campaigns, ad creatives, content calendars, and transparent lead and CPL reporting.',
  },
];

export const HomeView = () => {
  const { authenticateUser, registerUser, serviceTemplates, sheetsUrl } = usePortal();

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  const [regName, setRegName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regCompany, setRegCompany] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const res = await authenticateUser(identifier, password);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error);
    } else {
      setPassword('');
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (regPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!/^[a-zA-Z0-9_.-]{3,30}$/.test(regUsername.trim())) {
      setError('Username must be 3-30 characters (letters, numbers, dots, underscores, or hyphens).');
      return;
    }

    setSubmitting(true);
    const res = await registerUser({
      name: regName,
      username: regUsername,
      email: regEmail,
      company: regCompany,
      password: regPassword,
    });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error);
    } else {
      setRegPassword('');
      setRegConfirmPassword('');
    }
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-[#090b13] text-slate-100 font-sans selection:bg-purple-500/30">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#090b13]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-[#6C4CC4] via-[#8B5CF6] to-[#c084fc] shadow-lg shadow-purple-500/25 ring-1 ring-white/20">
              <Sparkles className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
            </div>
            <div className="min-w-0">
              <span className="text-base sm:text-lg font-extrabold tracking-tight text-white block truncate">Tenspick</span>
              <p className="text-[10px] sm:text-[11px] font-medium text-purple-300 -mt-0.5 truncate">From Spark to Scale</p>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-300">
            <a href="#why-tenspick" className="hover:text-white transition">
              Why Tenspick
            </a>
            <a href="#services" className="hover:text-white transition">
              Services
            </a>
            <a href="#client-access" className="hover:text-white transition">
              Client Access
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
                document.getElementById('client-access')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 transition"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
                document.getElementById('client-access')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="rounded-xl bg-gradient-to-r from-[#6C4CC4] to-[#825de0] px-3 py-1.5 sm:px-4 sm:py-2 text-xs font-bold text-white shadow-lg shadow-purple-600/25 hover:brightness-110 transition"
            >
              Register
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-16">
        {/* Hero + Auth Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left: Brand Story & 10 Clear Lines */}
          <div id="why-tenspick" className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-purple-500/30 bg-purple-500/10 px-3.5 py-1 text-xs font-semibold text-purple-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Tenspick Client Delivery Platform</span>
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-tight">
                Think Different. Build With{' '}
                <span className="bg-gradient-to-r from-[#a78bfa] to-[#c084fc] bg-clip-text text-transparent">
                  Complete Clarity.
                </span>
              </h1>
              <p className="text-sm sm:text-base text-slate-400 max-w-2xl leading-relaxed">
                Tenspick brings engineering, automation, design, and client collaboration into one
                transparent workspace — from your first kickoff call to final production scale.
              </p>
            </div>

            {/* 10 Clear Lines */}
            <div className="rounded-3xl border border-white/10 bg-[#0f121e]/90 p-5 sm:p-6 shadow-xl space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-purple-300">
                10 Reasons Teams Choose Tenspick
              </h2>
              <ul className="space-y-2.5 text-xs sm:text-sm text-slate-300">
                {TENSPICK_DIFFERENTIATORS.map((line) => (
                  <li key={line} className="flex items-start gap-2.5 leading-relaxed">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right: Register & Login Panel */}
          <div
            id="client-access"
            className="lg:col-span-5 rounded-3xl border border-white/15 bg-[#0f121e] p-6 sm:p-7 shadow-2xl space-y-5 lg:sticky lg:top-24"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-extrabold text-white">
                  {mode === 'login' ? 'Client Sign In' : 'Create Client Account'}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  {mode === 'login'
                    ? 'Sign in with your registered email or username.'
                    : 'Register to access your Tenspick client workspace.'}
                </p>
              </div>
              <span
                className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${
                  sheetsUrl
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'bg-slate-800 text-slate-400 border border-white/10'
                }`}
              >
                {sheetsUrl ? 'Sheets Live' : 'Local Mode'}
              </span>
            </div>

            {/* Mode Switcher */}
            <div className="grid grid-cols-2 rounded-2xl bg-slate-950 p-1 border border-white/10 text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`rounded-xl py-2 transition ${
                  mode === 'login'
                    ? 'bg-purple-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`rounded-xl py-2 transition ${
                  mode === 'register'
                    ? 'bg-purple-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Register
              </button>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 p-3 text-xs text-rose-200 flex items-start gap-2">
                <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {mode === 'login' ? (
              <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Email or Username
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="name@company.com or username"
                      className="w-full rounded-xl bg-slate-950 border border-white/10 px-3.5 py-2.5 pl-9 text-white focus:border-purple-500 focus:outline-none"
                    />
                    <Mail className="h-4 w-4 text-slate-500 absolute left-3 top-2.5" />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Password</label>
                  <div className="relative">
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-xl bg-slate-950 border border-white/10 px-3.5 py-2.5 pl-9 text-white focus:border-purple-500 focus:outline-none"
                    />
                    <Lock className="h-4 w-4 text-slate-500 absolute left-3 top-2.5" />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6C4CC4] to-[#825de0] py-2.5 font-bold text-white shadow-lg shadow-purple-600/30 hover:brightness-110 disabled:opacity-50 transition"
                >
                  <span>{submitting ? 'Signing In...' : 'Sign In to Client Portal'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Full Name</label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        placeholder="Your full name"
                        className="w-full rounded-xl bg-slate-950 border border-white/10 px-3 py-2 pl-8 text-white focus:border-purple-500 focus:outline-none"
                      />
                      <User className="h-3.5 w-3.5 text-slate-500 absolute left-2.5 top-2.5" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Username</label>
                    <input
                      type="text"
                      required
                      value={regUsername}
                      onChange={(e) => setRegUsername(e.target.value.replace(/\s+/g, '').toLowerCase())}
                      placeholder="e.g. john_doe"
                      className="w-full rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Work Email</label>
                  <div className="relative">
                    <input
                      type="email"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="w-full rounded-xl bg-slate-950 border border-white/10 px-3 py-2 pl-8 text-white focus:border-purple-500 focus:outline-none"
                    />
                    <Mail className="h-3.5 w-3.5 text-slate-500 absolute left-2.5 top-2.5" />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Company / Brand Name
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={regCompany}
                      onChange={(e) => setRegCompany(e.target.value)}
                      placeholder="Optional"
                      className="w-full rounded-xl bg-slate-950 border border-white/10 px-3 py-2 pl-8 text-white focus:border-purple-500 focus:outline-none"
                    />
                    <Building2 className="h-3.5 w-3.5 text-slate-500 absolute left-2.5 top-2.5" />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Password</label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Min 6 characters"
                      className="w-full rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">
                      Confirm Password
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={regConfirmPassword}
                      onChange={(e) => setRegConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6C4CC4] to-[#825de0] py-2.5 font-bold text-white shadow-lg shadow-purple-600/30 hover:brightness-110 disabled:opacity-50 transition"
                >
                  <span>{submitting ? 'Creating Account...' : 'Register & Enter Workspace'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            )}

            <div className="pt-3 border-t border-white/10 text-[11px] text-slate-400 flex items-center justify-between">
              <span>Account data stored securely in Google Sheets</span>
              <a href="mailto:contact@tenspick.com" className="text-purple-400 hover:underline">
                Support
              </a>
            </div>
          </div>
        </section>

        {/* Services List */}
        <section id="services" className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2 className="text-2xl font-extrabold text-white tracking-tight">
                Our Core Services
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                Every service includes structured milestones, deliverable approvals, and transparent handover.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {SERVICES_CATALOG.map((svc) => {
              const Icon = svc.icon;
              const checklistCount = (serviceTemplates?.[svc.name] || []).length;
              return (
                <div
                  key={svc.name}
                  className="rounded-3xl border border-white/10 bg-[#0f121e]/80 p-5 hover:border-purple-500/40 transition space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/15 border border-purple-500/25 text-purple-300">
                      <Icon className="h-5 w-5" />
                    </div>
                    {checklistCount > 0 && (
                      <span className="rounded-full bg-white/5 border border-white/10 px-2.5 py-0.5 text-[10px] font-semibold text-slate-300">
                        {checklistCount} Standard Deliverables
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-bold text-white">{svc.name}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{svc.summary}</p>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10 mt-12 py-6 px-4 text-center text-xs text-slate-500">
        Tenspick • From Spark to Scale • contact@tenspick.com
      </footer>
    </div>
  );
};
