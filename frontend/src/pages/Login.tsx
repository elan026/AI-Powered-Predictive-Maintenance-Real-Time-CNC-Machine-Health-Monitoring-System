import { useState } from 'react';
import {
  Activity,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
  UserCheck,
} from 'lucide-react';
import type { DashboardSettings, UserSession } from '@/types';
import { cn } from '@/lib/utils';

interface LoginProps {
  theme: DashboardSettings['theme'];
  onToggleTheme: () => void;
  onLogin: (user: UserSession) => void;
}

const DEMO_ACCOUNTS: Array<Omit<UserSession, 'shift'>> = [
  {
    employeeId: 'EMP-1042',
    name: 'Operator Lead',
    email: 'operator@machinepulse.ai',
    role: 'Operator Lead',
    initials: 'OP',
  },
  {
    employeeId: 'EMP-2018',
    name: 'Dr. Elena Vance',
    email: 'elena.vance@machinepulse.ai',
    role: 'Reliability Engineer',
    initials: 'EV',
  },
  {
    employeeId: 'EMP-3005',
    name: 'Marcus Chen',
    email: 'supervisor@machinepulse.ai',
    role: 'Floor Supervisor',
    initials: 'MC',
  },
];

function deriveInitials(input: string): string {
  const clean = input.split('@')[0].replace(/[^a-zA-Z0-9 ]/g, ' ').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase() || 'OP';
}

export function Login({ theme, onToggleTheme, onLogin }: LoginProps) {
  const [email, setEmail] = useState('operator@machinepulse.ai');
  const [password, setPassword] = useState('demo1234');
  const [shift, setShift] = useState<'Day' | 'Night'>('Day');
  const [role, setRole] = useState<UserSession['role']>('Operator Lead');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('Please enter your operator email or employee ID.');
      return;
    }
    if (password.trim().length < 4) {
      setError('Password must be at least 4 characters.');
      return;
    }

    setError('');
    const matchedDemo = DEMO_ACCOUNTS.find(
      (a) =>
        a.email.toLowerCase() === trimmedEmail.toLowerCase() ||
        a.employeeId.toLowerCase() === trimmedEmail.toLowerCase()
    );

    if (matchedDemo) {
      onLogin({ ...matchedDemo, shift });
      return;
    }

    const displayName = trimmedEmail.includes('@')
      ? trimmedEmail
          .split('@')[0]
          .split(/[._-]/)
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(' ')
      : trimmedEmail;

    onLogin({
      employeeId: `EMP-${Math.floor(1000 + Math.random() * 9000)}`,
      name: displayName,
      email: trimmedEmail.includes('@')
        ? trimmedEmail
        : `${trimmedEmail.toLowerCase()}@machinepulse.ai`,
      role,
      initials: deriveInitials(displayName),
      shift,
    });
  };

  const handleDemoQuickLogin = (account: Omit<UserSession, 'shift'>) => {
    onLogin({ ...account, shift });
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-canvas text-slate-900">
      {/* Left Brand & Plant Telemetry Panel */}
      <div
        className="lg:w-[44%] xl:w-[42%] p-8 sm:p-12 flex flex-col justify-between text-white relative overflow-hidden"
        style={{ backgroundColor: 'var(--sidebar-bg)' }}
      >
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0D7A78] text-white shadow-md">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">
                MachinePulse
              </h1>
              <p className="text-xs font-medium text-[#2DD4BF]">
                Predictive Maintenance
              </p>
            </div>
          </div>

          <div className="mt-12 space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-500/10 px-3 py-1 text-xs font-medium text-teal-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              AI4I 2020 · XGBoost Telemetry Online
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight text-white">
              Industrial CNC Health & Failure Prediction
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed max-w-md">
              Monitor real-time spindle temperature, RPM, torque, and cumulative
              tool wear across your machining floor with ML-driven early anomaly
              detection.
            </p>
          </div>

          <div className="mt-8 rounded-xl border border-white/10 bg-white/[0.04] p-4 flex items-center gap-4">
            <img
              src="/images/cnc-spindle.jpg"
              alt="CNC Spindle Unit"
              className="h-16 w-20 rounded-lg object-cover border border-white/10 shrink-0"
            />
            <div className="text-xs space-y-1">
              <p className="font-semibold text-white">
                6 Active CNC Machining Centers
              </p>
              <p className="text-slate-400">
                Hourly telemetry pipeline · Aug 1, 2026 – Present
              </p>
              <p className="text-[#2DD4BF] font-medium">
                Bay A, Bay B & Bay C Synchronized
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 mt-10 pt-6 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-[#2DD4BF]" />
            Role-based operator access
          </span>
          <span>MachinePulse v2.4</span>
        </div>
      </div>

      {/* Right Sign-In Form Panel */}
      <div className="flex-1 flex flex-col justify-center items-center p-6 sm:p-10 relative">
        <button
          type="button"
          onClick={onToggleTheme}
          className="absolute right-6 top-6 flex h-9 w-9 items-center justify-center rounded-lg border border-borderSubtle bg-surface text-slate-600 hover:text-[#0D7A78] transition-colors"
          aria-label="Toggle light or dark theme"
          title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
        >
          {theme === 'light' ? (
            <Moon className="h-4 w-4" />
          ) : (
            <Sun className="h-4 w-4 text-amber-400" />
          )}
        </button>

        <div className="w-full max-w-md card-industrial p-7 sm:p-8 shadow-sm">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              Operator Sign In
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Sign in to access live CNC monitoring, quality traceability, and
              alert actions.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:bg-red-500/15 dark:border-red-500/30 dark:text-red-300">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email or Operator ID
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="operator@machinepulse.ai"
                  className="w-full rounded-lg border border-borderSubtle bg-elevated pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0D7A78] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full rounded-lg border border-borderSubtle bg-elevated pl-9 pr-10 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0D7A78] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-0.5"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Role
                </label>
                <select
                  value={role}
                  onChange={(e) =>
                    setRole(e.target.value as UserSession['role'])
                  }
                  className="w-full rounded-lg border border-borderSubtle bg-elevated px-2.5 py-2 text-xs text-slate-800 focus:border-[#0D7A78] focus:outline-none"
                >
                  <option value="Operator Lead">Operator Lead</option>
                  <option value="Reliability Engineer">
                    Reliability Engineer
                  </option>
                  <option value="Floor Supervisor">Floor Supervisor</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Active Shift
                </label>
                <div className="grid grid-cols-2 rounded-lg border border-borderSubtle bg-elevated p-0.5">
                  {(['Day', 'Night'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setShift(s)}
                      className={cn(
                        'rounded-md py-1.5 text-xs font-semibold transition-colors',
                        shift === s
                          ? 'bg-[#0D7A78] text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      )}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs pt-1">
              <label className="inline-flex items-center gap-2 text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-slate-300 text-[#0D7A78] focus:ring-[#0D7A78]"
                />
                Keep session active
              </label>
              <span className="text-slate-400">Demo pw: demo1234</span>
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0D7A78] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0B6664] transition-colors shadow-xs"
            >
              <LogIn className="h-4 w-4" />
              Sign In to Dashboard
            </button>
          </form>

          {/* Quick Demo Accounts */}
          <div className="mt-6 pt-5 border-t border-borderSubtle">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2.5 flex items-center gap-1.5">
              <UserCheck className="h-3.5 w-3.5 text-[#0D7A78]" />
              Quick Demo Sign-In
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.employeeId}
                  type="button"
                  onClick={() => handleDemoQuickLogin(acc)}
                  className="flex items-center gap-2 rounded-lg border border-borderSubtle bg-elevated px-2.5 py-2 text-left hover:border-[#0D7A78]/60 hover:bg-teal-50/50 transition-colors dark:hover:bg-teal-500/10"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0D7A78] text-[10px] font-bold text-white">
                    {acc.initials}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-slate-900 truncate">
                      {acc.initials === 'OP' ? 'Operator' : acc.name.split(' ')[0]}
                    </p>
                    <p className="text-[10px] text-slate-500 truncate">
                      {acc.role.split(' ')[0]}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
