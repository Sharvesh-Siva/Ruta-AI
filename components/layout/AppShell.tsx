'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MotionConfig } from 'motion/react';
import { Menu, X, RotateCcw, WifiOff } from 'lucide-react';
import { useWorkspace } from '@/components/providers/WorkspaceProvider';

const NAV_LINKS = [
  { href: '/crossroads', label: 'Discover', matchPrefixes: ['/crossroads'] },
  {
    href: '/journey',
    label: 'My Journey',
    matchPrefixes: ['/journey', '/skills', '/roadmap', '/opportunities'],
  },
  { href: '/lab/sim-embedded-i2c', label: 'Simulation Lab', matchPrefixes: ['/lab'] },
  { href: '/studio', label: 'Project Studio', matchPrefixes: ['/studio'] },
  { href: '/passport', label: 'Career Passport', matchPrefixes: ['/passport'] },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    user,
    mode,
    connectionStatus,
    syncError,
    resetDemoWorkspace,
    exitDemoMode,
    activeCareer,
  } = useWorkspace();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isDarkWorkspace =
    pathname.startsWith('/lab/') ||
    (pathname.startsWith('/studio/') && pathname !== '/studio');

  const resolvedNavLinks = NAV_LINKS.map((item) => {
    if (item.label === 'Simulation Lab') {
      const simId =
        activeCareer === 'software-engineer'
          ? 'sim-software-idempotency'
          : activeCareer === 'data-analyst'
            ? 'sim-data-retention'
            : 'sim-embedded-i2c';
      return { ...item, href: `/lab/${simId}` };
    }
    return item;
  });

  const isActiveLink = (prefixes: string[]) =>
    prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`min-h-screen flex flex-col ${
          isDarkWorkspace
            ? 'bg-[#0E1726] text-white'
            : 'bg-[#F4F2ED] text-[#151A23]'
        }`}
      >
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#0E1726] focus:text-white focus:rounded"
        >
          Skip to main content
        </a>

        {/* Top Bar Contract: 3 zones separated by gap-8 */}
        <header
          className={`border-b transition-colors ${
            isDarkWorkspace
              ? 'border-white/12 bg-[#0E1726]'
              : 'border-[#151A23]/12 bg-[#F4F2ED]'
          }`}
        >
          <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 h-[68px] flex items-center justify-between gap-8">
            {/* Zone 1: Single text element wordmark */}
            <Link
              href="/"
              className={`font-serif-editorial text-xl font-semibold tracking-tight whitespace-nowrap shrink-0 ${
                isDarkWorkspace ? 'text-white' : 'text-[#151A23]'
              }`}
            >
              Ruta AI
            </Link>

            {/* Zone 2: 5 concise single-line nav links */}
            <nav
              aria-label="Primary navigation"
              className="hidden lg:flex items-center gap-8 text-[14px] font-medium"
            >
              {resolvedNavLinks.map((item) => {
                const active = isActiveLink(item.matchPrefixes);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? isDarkWorkspace
                          ? 'border-[#14B8A6] text-white font-semibold'
                          : 'border-[#0F766E] text-[#151A23] font-semibold'
                        : isDarkWorkspace
                          ? 'border-transparent text-white/70 hover:text-white hover:border-white/30'
                          : 'border-transparent text-[#151A23]/70 hover:text-[#151A23] hover:border-[#151A23]/30'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            {/* Zone 3: Single primary contextual action + mobile menu toggle */}
            <div className="flex items-center gap-3 shrink-0">
              <Link
                href="/profile"
                className={`hidden sm:inline-flex items-center px-4 py-2 text-xs font-semibold tracking-tight transition-colors whitespace-nowrap shrink-0 ${
                  isDarkWorkspace
                    ? 'bg-[#14B8A6] text-[#0E1726] hover:bg-[#14B8A6]/90'
                    : 'bg-[#151A23] text-[#F4F2ED] hover:bg-[#243449]'
                }`}
              >
                {user
                  ? user.displayName?.split(' ')[0] || 'Account'
                  : mode === 'demo'
                    ? 'Demo Profile'
                    : 'Profile & Sync'}
              </Link>

              <button
                type="button"
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={mobileMenuOpen}
                onClick={() => setMobileMenuOpen((v) => !v)}
                className={`lg:hidden inline-flex items-center justify-center w-11 h-11 border transition-colors ${
                  isDarkWorkspace
                    ? 'border-white/20 text-white hover:bg-white/10'
                    : 'border-[#151A23]/15 text-[#151A23] hover:bg-[#151A23]/5'
                }`}
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Mobile Drawer Navigation */}
          {mobileMenuOpen && (
            <nav
              aria-label="Mobile navigation"
              className={`lg:hidden border-t px-5 py-4 space-y-1 ${
                isDarkWorkspace
                  ? 'border-white/10 bg-[#0E1726]'
                  : 'border-[#151A23]/12 bg-[#F4F2ED]'
              }`}
            >
              {resolvedNavLinks.map((item) => {
                const active = isActiveLink(item.matchPrefixes);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    aria-current={active ? 'page' : undefined}
                    className={`block px-3.5 py-3 text-sm font-medium min-h-[44px] flex items-center justify-between border-b ${
                      isDarkWorkspace
                        ? 'border-white/10'
                        : 'border-[#151A23]/10'
                    } ${
                      active
                        ? isDarkWorkspace
                          ? 'bg-white/10 text-white font-semibold'
                          : 'bg-[#D8F3EA]/70 text-[#151A23] font-semibold'
                        : isDarkWorkspace
                          ? 'text-white/80 hover:bg-white/5'
                          : 'text-[#151A23]/80 hover:bg-[#EAE6DF]/60'
                    }`}
                  >
                    <span>{item.label}</span>
                    {active && <span className="text-xs opacity-75">Active</span>}
                  </Link>
                );
              })}
              <Link
                href="/profile"
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-3.5 py-3 text-sm font-semibold min-h-[44px] flex items-center ${
                  isDarkWorkspace
                    ? 'text-[#14B8A6] hover:bg-white/5'
                    : 'text-[#0F766E] hover:bg-[#EAE6DF]/60'
                }`}
              >
                Profile, Account &amp; Privacy
              </Link>
            </nav>
          )}
        </header>

        {/* Contextual Workspace Strip (only shown when Demo Mode, Offline, or Sync Error) */}
        {mode === 'demo' && (
          <div
            role="status"
            className={`border-b text-xs ${
              isDarkWorkspace
                ? 'bg-[#142034] border-white/10 text-white'
                : 'bg-[#D8F3EA] border-[#0F766E]/20 text-[#151A23]'
            }`}
          >
            <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-2 flex flex-wrap items-center justify-between gap-3">
              <p className="font-medium">
                Sample Workspace · Demo Mode (seed data isolated from personal accounts)
              </p>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={resetDemoWorkspace}
                  className="inline-flex items-center gap-1.5 underline underline-offset-2 font-medium hover:opacity-80 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Demo
                </button>
                <button
                  type="button"
                  onClick={exitDemoMode}
                  className="underline underline-offset-2 font-medium hover:opacity-80 cursor-pointer whitespace-nowrap shrink-0"
                >
                  Exit Demo
                </button>
              </div>
            </div>
          </div>
        )}

        {connectionStatus === 'offline' && (
          <div
            role="alert"
            className="bg-[#E8B56A] text-[#151A23] text-xs font-medium border-b border-[#151A23]/15"
          >
            <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-2 flex items-center gap-2">
              <WifiOff className="w-4 h-4 shrink-0" />
              <span>
                Firestore appears offline. Local drafts remain preserved in your browser until connectivity returns.
              </span>
            </div>
          </div>
        )}

        {syncError && (
          <div
            role="alert"
            className="bg-[#E8B56A] text-[#151A23] text-xs font-medium border-b border-[#151A23]/15"
          >
            <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-2">
              Cloud sync notice: {syncError}
            </div>
          </div>
        )}

        <main id="main-content" className="flex-1">
          {children}
        </main>

        <footer
          className={`border-t text-xs ${
            isDarkWorkspace
              ? 'border-white/12 bg-[#0E1726] text-white/65'
              : 'border-[#151A23]/12 bg-[#F4F2ED] text-[#151A23]/70'
          }`}
        >
          <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-1 max-w-2xl">
              <p className="font-serif-editorial text-sm font-semibold text-current">
                Ruta AI · Career Discovery &amp; Evidence-Backed Readiness
              </p>
              <p className="opacity-80 leading-relaxed">
                Skill levels, prioritisation scores, and readiness states are provisional heuristics derived from recorded simulation and project evidence—not formal academic or employer certification.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-6 shrink-0 font-medium">
              <Link href="/crossroads" className="hover:underline underline-offset-4 whitespace-nowrap shrink-0">
                Career Crossroads
              </Link>
              <Link href="/onboarding" className="hover:underline underline-offset-4 whitespace-nowrap shrink-0">
                Constraints &amp; Goals
              </Link>
              <Link href="/opportunities" className="hover:underline underline-offset-4 whitespace-nowrap shrink-0">
                Opportunity Readiness
              </Link>
              <Link href="/profile" className="hover:underline underline-offset-4 whitespace-nowrap shrink-0">
                Privacy &amp; AI Disclosure
              </Link>
            </div>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
