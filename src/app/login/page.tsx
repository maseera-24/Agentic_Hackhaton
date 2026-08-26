'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Shield,
  GraduationCap,
  Briefcase,
  ArrowRight,
  ArrowLeft,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Bot,
} from 'lucide-react';

type Role = 'OFFICER' | 'STUDENT';

export default function LoginPage() {
  const router = useRouter();
  const [role, setRole] = useState<Role>('OFFICER');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'EMAIL' | 'OTP'>('EMAIL');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [mockOtpHint, setMockOtpHint] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  // Request OTP Handler
  const handleRequestOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!email) {
      setError('Please enter your registered college email.');
      return;
    }

    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      const res = await fetch('/api/auth/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), role }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.error || 'Failed to request OTP');
        setLoading(false);
        return;
      }

      setMessage(data.message);
      if (data.mockOtp) {
        setMockOtpHint(data.mockOtp);
      }
      setStep('OTP');
      setResendCooldown(30);

      // Start cooldown timer
      const interval = setInterval(() => {
        setResendCooldown((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch {
      setError('Network error. Please make sure the server and database are running.');
    } finally {
      setLoading(false);
    }
  };

  // Verify OTP Handler
  const handleVerifyOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!otp || otp.length !== 6) {
      setError('Please enter the 6-digit verification code.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          role,
          otp: otp.trim(),
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.error || 'Verification failed');
        setLoading(false);
        return;
      }

      // Success -> Redirect based on role
      router.push(data.redirectUrl || (role === 'OFFICER' ? '/officer' : '/student'));
    } catch {
      setError('Verification network error. Please try again.');
      setLoading(false);
    }
  };

  // Quick-fill helper for demo accounts
  const quickFill = (demoEmail: string, demoRole: Role) => {
    setRole(demoRole);
    setEmail(demoEmail);
    setError(null);
    setMessage(null);
    setMockOtpHint(null);
    setStep('EMAIL');
  };

  return (
    <div className="min-h-screen bg-[#070b14] flex flex-col justify-between relative overflow-hidden font-sans">
      {/* Subtle Background Glows */}
      <div className="absolute top-[-150px] left-[-100px] w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-[-150px] right-[-100px] w-[500px] h-[500px] bg-indigo-600/10 rounded-full blur-[140px] pointer-events-none" />

      {/* Top Navigation Bar */}
      <header className="w-full border-b border-slate-800/60 bg-[#090d16]/70 backdrop-blur-md px-6 py-4 flex items-center justify-between z-10">
        <div className="flex items-center space-x-3">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Bot className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-bold tracking-tight text-white text-base">PLACEMENT AI</span>
              <span className="text-[10px] uppercase font-semibold tracking-wider px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
                Agentic v1.0
              </span>
            </div>
            <p className="text-xs text-slate-400">Autonomous Campus Placement Operations</p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={async () => {
              try {
                const res = await fetch('/api/seed');
                const data = await res.json();
                if (data.success) {
                  setMessage('Database successfully seeded with demo accounts!');
                }
              } catch {
                setError('Failed to auto-seed database.');
              }
            }}
            className="text-xs px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800/60 hover:bg-slate-800 text-slate-300 transition-colors flex items-center space-x-1.5"
          >
            <Sparkles className="h-3.5 w-3.5 text-blue-400" />
            <span>Seed Demo Data</span>
          </button>
        </div>
      </header>

      {/* Center Authentication Card */}
      <main className="flex-1 flex items-center justify-center p-4 z-10 my-8">
        <div className="w-full max-w-md">
          <div className="bg-[#0f172a]/90 border border-slate-800 rounded-2xl p-8 shadow-2xl backdrop-blur-xl relative">
            {/* Header / Title */}
            <div className="text-center mb-6">
              <h1 className="text-2xl font-bold text-white tracking-tight">
                {step === 'EMAIL' ? 'Sign in to PLACEMENT AI' : 'Enter Verification Code'}
              </h1>
              <p className="text-sm text-slate-400 mt-1.5">
                {step === 'EMAIL'
                  ? 'Passwordless access for placement operations & candidates'
                  : `Enter the 6-digit code sent to ${email}`}
              </p>
            </div>

            {/* Error Notification */}
            {error && (
              <div className="mb-5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-start space-x-2.5">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{error}</span>
              </div>
            )}

            {/* Success / Status Message */}
            {message && !error && (
              <div className="mb-5 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs flex items-start space-x-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{message}</span>
              </div>
            )}

            {/* Step 1: Role Selection & Email */}
            {step === 'EMAIL' ? (
              <form onSubmit={handleRequestOtp} className="space-y-5">
                {/* Role Toggle */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2.5">
                    Select Your Role
                  </label>
                  <div className="grid grid-cols-2 gap-2.5 p-1 rounded-xl bg-slate-900/80 border border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        setRole('OFFICER');
                        setError(null);
                      }}
                      className={`flex items-center justify-center space-x-2 py-2.5 px-3 rounded-lg text-xs font-medium transition-all ${
                        role === 'OFFICER'
                          ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                          : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                      }`}
                    >
                      <Briefcase className="h-3.5 w-3.5" />
                      <span>Placement Officer</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRole('STUDENT');
                        setError(null);
                      }}
                      className={`flex items-center justify-center space-x-2 py-2.5 px-3 rounded-lg text-xs font-medium transition-all ${
                        role === 'STUDENT'
                          ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                          : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                      }`}
                    >
                      <GraduationCap className="h-3.5 w-3.5" />
                      <span>Student</span>
                    </button>
                  </div>
                </div>

                {/* College Email Input */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                    College Email Address
                  </label>
                  <div className="relative">
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={
                        role === 'OFFICER' ? 'officer@college.edu' : 'student@college.edu'
                      }
                      required
                      className="w-full px-4 py-3 rounded-xl bg-slate-900/90 border border-slate-700/80 text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all"
                    />
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-medium text-sm flex items-center justify-center space-x-2 shadow-lg shadow-blue-600/25 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {loading ? (
                    <span className="flex items-center space-x-2">
                      <svg
                        className="animate-spin h-4 w-4 text-white"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8v8H4z"
                        />
                      </svg>
                      <span>Checking Credentials...</span>
                    </span>
                  ) : (
                    <>
                      <span>Send Verification Code</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>
            ) : (
              /* Step 2: OTP Verification */
              <form onSubmit={handleVerifyOtp} className="space-y-5">
                {/* Mock OTP Helper Banner */}
                {mockOtpHint && (
                  <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs text-blue-300 flex items-center justify-between">
                    <div>
                      <span className="font-semibold">Demo OTP:</span>{' '}
                      <span className="font-mono text-white text-sm tracking-widest">{mockOtpHint}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setOtp(mockOtpHint)}
                      className="px-2 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white font-semibold text-[11px] transition-colors"
                    >
                      Fill Code
                    </button>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                    6-Digit Verification Code
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                      placeholder="000000"
                      autoFocus
                      required
                      className="w-full text-center tracking-[0.5em] font-mono text-2xl font-bold py-3.5 px-4 rounded-xl bg-slate-900/90 border border-slate-700/80 text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-400">
                  <button
                    type="button"
                    onClick={() => {
                      setStep('EMAIL');
                      setOtp('');
                      setError(null);
                    }}
                    className="hover:text-slate-200 flex items-center space-x-1"
                  >
                    <ArrowLeft className="h-3 w-3" />
                    <span>Change Email / Role</span>
                  </button>

                  <button
                    type="button"
                    disabled={resendCooldown > 0 || loading}
                    onClick={() => handleRequestOtp()}
                    className="text-blue-400 hover:text-blue-300 disabled:text-slate-500 disabled:cursor-not-allowed font-medium"
                  >
                    {resendCooldown > 0 ? `Resend code in ${resendCooldown}s` : 'Resend Code'}
                  </button>
                </div>

                {/* Submit Verification */}
                <button
                  type="submit"
                  disabled={loading || otp.length !== 6}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-medium text-sm flex items-center justify-center space-x-2 shadow-lg shadow-blue-600/25 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {loading ? (
                    <span className="flex items-center space-x-2">
                      <svg
                        className="animate-spin h-4 w-4 text-white"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8v8H4z"
                        />
                      </svg>
                      <span>Authenticating...</span>
                    </span>
                  ) : (
                    <>
                      <KeyRound className="h-4 w-4" />
                      <span>Verify & Enter Dashboard</span>
                    </>
                  )}
                </button>
              </form>
            )}

            {/* Quick Demo Login Preset Buttons */}
            <div className="mt-8 pt-6 border-t border-slate-800/80">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Demo Fast Login
                </span>
                <span className="text-[10px] text-slate-500">1-Click Fill</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => quickFill('officer@college.edu', 'OFFICER')}
                  className="p-2.5 rounded-lg border border-slate-800 bg-slate-900/50 hover:bg-slate-800 text-left transition-colors"
                >
                  <div className="text-xs font-medium text-slate-200 flex items-center space-x-1.5">
                    <Briefcase className="h-3 w-3 text-blue-400" />
                    <span>Officer Demo</span>
                  </div>
                  <div className="text-[10px] text-slate-400 truncate mt-0.5">officer@college.edu</div>
                </button>
                <button
                  type="button"
                  onClick={() => quickFill('student@college.edu', 'STUDENT')}
                  className="p-2.5 rounded-lg border border-slate-800 bg-slate-900/50 hover:bg-slate-800 text-left transition-colors"
                >
                  <div className="text-xs font-medium text-slate-200 flex items-center space-x-1.5">
                    <GraduationCap className="h-3 w-3 text-emerald-400" />
                    <span>Student Demo</span>
                  </div>
                  <div className="text-[10px] text-slate-400 truncate mt-0.5">student@college.edu</div>
                </button>
              </div>
            </div>
          </div>

          {/* Security Assurance Badge */}
          <div className="mt-4 flex items-center justify-center space-x-1.5 text-xs text-slate-500">
            <Shield className="h-3.5 w-3.5 text-slate-400" />
            <span>Passwordless SHA-256 Hashed OTP • Role-Protected Backend</span>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full text-center py-4 text-xs text-slate-500 border-t border-slate-900 bg-[#070b14]/90 z-10">
        PLACEMENT AI — Autonomous Campus Placement Operations Platform • Built for Agentic AI Hackathon
      </footer>
    </div>
  );
}
