'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Bot,
  Briefcase,
  UserCheck,
  GraduationCap,
  Calendar,
  Users2,
  DoorOpen,
  BarChart3,
  Activity,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  Sparkles,
  ShieldAlert,
} from 'lucide-react';

const NAV_ITEMS = [
  { name: 'Dashboard', href: '/officer', icon: LayoutDashboard },
  { name: 'AI Agent', href: '/officer/agent', icon: Bot, badge: 'Agentic' },
  { name: 'Placement Drives', href: '/officer/drives', icon: Briefcase },
  { name: 'Candidates', href: '/officer/candidates', icon: UserCheck },
  { name: 'Students', href: '/officer/students', icon: GraduationCap },
  { name: 'Interviews', href: '/officer/interviews', icon: Calendar },
  { name: 'Panels', href: '/officer/panels', icon: Users2 },
  { name: 'Rooms', href: '/officer/rooms', icon: DoorOpen },
  { name: 'Analytics', href: '/officer/analytics', icon: BarChart3 },
  { name: 'Agent Activity', href: '/officer/activity', icon: Activity },
];

export default function OfficerLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [officerUser, setOfficerUser] = useState<{ name: string; email: string; department?: string } | null>(null);

  useEffect(() => {
    async function checkAuth() {
      try {
        const res = await fetch('/api/auth/me');
        const data = await res.json();
        if (data.success && data.user && data.user.role === 'OFFICER') {
          setOfficerUser(data.user);
        } else {
          router.push('/login');
        }
      } catch {
        router.push('/login');
      }
    }
    checkAuth();
  }, [router]);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/login');
    } catch {
      router.push('/login');
    }
  };

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex font-sans">
      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 lg:hidden backdrop-blur-sm transition-opacity"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 h-screen z-50 bg-[#090d16]/95 border-r border-slate-800/80 backdrop-blur-xl flex flex-col justify-between transition-all duration-300 ${
          collapsed ? 'w-[76px]' : 'w-[260px]'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Brand & Collapse Header */}
        <div>
          <div className="h-16 px-4 border-b border-slate-800/80 flex items-center justify-between">
            <Link
              href="/officer"
              className={`flex items-center space-x-3 transition-opacity ${
                collapsed ? 'justify-center w-full' : ''
              }`}
            >
              <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/20 shrink-0">
                <Bot className="h-5 w-5 text-white" />
              </div>
              {!collapsed && (
                <div className="overflow-hidden">
                  <div className="flex items-center space-x-1.5">
                    <span className="font-bold tracking-tight text-white text-sm">PLACEMENT AI</span>
                  </div>
                  <span className="text-[10px] text-slate-400 block truncate">Operations Agent</span>
                </div>
              )}
            </Link>

            {/* Desktop Collapse Button */}
            <button
              onClick={() => setCollapsed(!collapsed)}
              className="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/60 transition-colors"
              title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            >
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>

            {/* Mobile Close Button */}
            <button
              onClick={() => setMobileOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/60"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="p-3 space-y-1 overflow-y-auto max-h-[calc(100vh-140px)]">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center px-3 py-2.5 rounded-xl text-xs font-medium transition-all group ${
                    isActive
                      ? 'bg-blue-600/15 text-blue-400 border border-blue-500/30 shadow-sm'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
                  } ${collapsed ? 'justify-center px-0' : 'justify-between'}`}
                  title={collapsed ? item.name : undefined}
                >
                  <div className="flex items-center space-x-3">
                    <Icon
                      className={`h-4 w-4 shrink-0 transition-colors ${
                        isActive ? 'text-blue-400' : 'text-slate-400 group-hover:text-slate-200'
                      }`}
                    />
                    {!collapsed && <span className="truncate">{item.name}</span>}
                  </div>

                  {!collapsed && item.badge && (
                    <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400 border border-blue-500/30 uppercase tracking-wider">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* User Profile & Logout Bottom Bar */}
        <div className="p-3 border-t border-slate-800/80 bg-[#070b14]/50">
          {!collapsed ? (
            <div className="space-y-2">
              <div className="flex items-center space-x-2.5 px-2 py-1.5 rounded-lg bg-slate-900/60 border border-slate-800/60">
                <div className="h-7 w-7 rounded-lg bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 text-xs font-bold">
                  {officerUser?.name?.charAt(0) || 'O'}
                </div>
                <div className="overflow-hidden flex-1">
                  <div className="text-xs font-semibold text-white truncate">
                    {officerUser?.name || 'Placement Officer'}
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">
                    {officerUser?.department || 'T&P Division'}
                  </div>
                </div>
              </div>

              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center space-x-2 py-2 px-3 rounded-lg text-xs font-medium text-slate-400 hover:text-red-400 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 transition-colors cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
              title="Sign Out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-x-hidden">
        {/* Mobile Header */}
        <header className="lg:hidden h-14 border-b border-slate-800 bg-[#090d16] px-4 flex items-center justify-between sticky top-0 z-30">
          <button
            onClick={() => setMobileOpen(true)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="flex items-center space-x-2">
            <span className="font-bold text-sm text-white">PLACEMENT AI</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
              Officer
            </span>
          </div>

          <button
            onClick={handleLogout}
            className="p-1.5 rounded-lg text-slate-400 hover:text-red-400"
            title="Sign Out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </header>

        {/* Page Children */}
        <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
