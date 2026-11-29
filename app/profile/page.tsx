'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Download,
  LogIn,
  LogOut,
  RotateCcw,
  Shield,
  Trash2,
  Database,
} from 'lucide-react';
import { useWorkspace } from '@/components/providers/WorkspaceProvider';

export default function ProfileSettingsPage() {
  const {
    user,
    mode,
    syncStatus,
    state,
    signIn,
    signOut,
    enterDemoMode,
    exitDemoMode,
    resetDemoWorkspace,
    deleteAllAccountData,
    exportWorkspaceJson,
  } = useWorkspace();

  const [authBusy, setAuthBusy] = useState(false);
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deletedNotice, setDeletedNotice] = useState(false);

  const handleSignIn = async () => {
    setAuthBusy(true);
    setAuthMessage(null);
    try {
      await signIn();
    } catch (err) {
      setAuthMessage(
        err instanceof Error
          ? err.message
          : 'Google Sign-In popup was cancelled or blocked.'
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleExport = () => {
    const json = exportWorkspaceJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ruta-workspace-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteAll = async () => {
    await deleteAllAccountData();
    setConfirmDelete(false);
    setDeletedNotice(true);
  };

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-2 border-b border-[#302044]/12 pb-6">
        <p className="text-xs font-medium text-[#673AB7]">
          Account, Demo Workspace &amp; Privacy Controls
        </p>
        <h1 className="font-display text-3xl font-bold text-[#302044]">
          Profile &amp; Data Governance
        </h1>
      </div>

      {/* Authentication & Cloud Sync */}
      <section className="rounded-lg border border-[#302044]/12 bg-white p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold text-[#302044]">
              Authentication &amp; Firestore Persistence
            </h2>
            <p className="text-xs text-[#302044]/75">
              {user
                ? `Signed in as ${user.email} (${user.emailVerified ? 'Verified email' : 'Unverified'}) · Cloud sync: ${syncStatus}`
                : 'Exploring locally without an account. Sign in with Google to save your evidence ledger privately in Firestore.'}
            </p>
          </div>
          {user ? (
            <button
              type="button"
              onClick={signOut}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md border border-[#302044]/20 text-xs font-semibold text-[#302044] hover:bg-[#EDE4FF]/60 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              disabled={authBusy}
              onClick={handleSignIn}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#673AB7] text-white text-xs font-semibold hover:bg-[#4B238B] disabled:opacity-60 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5 text-[#EDE4FF]" />
              {authBusy ? 'Signing In...' : 'Sign In with Google'}
            </button>
          )}
        </div>

        {authMessage && (
          <p role="alert" className="text-xs text-[#92400E]">
            {authMessage}
          </p>
        )}

        <p className="text-[11px] text-[#302044]/60 border-t border-[#302044]/10 pt-3">
          Account authentication and password recovery are managed securely through Google Account sign-in. Firestore security rules restrict every document strictly to your verified UID.
        </p>
      </section>

      {/* Isolated Demo Mode Controls */}
      <section className="rounded-lg border border-[#302044]/12 bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold text-[#302044] flex items-center gap-2">
              <Database className="w-4 h-4 text-[#673AB7]" />
              Sample Demo Workspace
            </h2>
            <p className="text-xs text-[#302044]/75">
              Demo seed data runs in an isolated browser namespace so judges and guests can walk through the full loop without altering real user records.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {mode !== 'demo' ? (
              <button
                type="button"
                onClick={enterDemoMode}
                className="px-4 py-2 rounded-md bg-[#EDE4FF] text-[#302044] text-xs font-semibold hover:bg-[#EDE4FF]/80 cursor-pointer"
              >
                Activate Demo Workspace
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={resetDemoWorkspace}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#302044]/20 text-xs font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Demo Seed
                </button>
                <button
                  type="button"
                  onClick={exitDemoMode}
                  className="px-3.5 py-2 rounded-md bg-[#673AB7] text-white text-xs font-semibold hover:bg-[#4B238B] cursor-pointer"
                >
                  Exit Demo Mode
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* AI Disclosure & Data Retention / Deletion */}
      <section className="rounded-lg border border-[#302044]/12 bg-white p-6 space-y-5">
        <div className="space-y-1.5">
          <h2 className="font-display text-lg font-bold text-[#302044] flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#673AB7]" />
            AI Disclosure &amp; Data Controls
          </h2>
          <p className="text-xs text-[#302044]/80 leading-relaxed">
            Ruta AI uses server-side Gemini evaluation strictly for structured rubric feedback, constrained project scope adaptation, interview coaching, and pasted job-description parsing. Numeric scores, skill estimates, roadmap progression, and permissions are computed deterministically in application code. When AI is unavailable, non-AI deterministic heuristics run and are labeled transparently.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#302044]/10">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-[#302044]/20 text-xs font-semibold text-[#302044] hover:bg-[#EDE4FF]/60 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export All Workspace Data (JSON)
            </button>
            <Link
              href="/onboarding"
              className="px-4 py-2 rounded-md border border-[#302044]/20 text-xs font-semibold text-[#302044] hover:bg-[#EDE4FF]/60"
            >
              Edit Onboarding Constraints ({state.profile?.weeklyHours ?? 8}h/wk)
            </Link>
          </div>

          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-red-300 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete All My Data
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs text-red-700 font-medium">Confirm permanent delete?</span>
              <button
                type="button"
                onClick={handleDeleteAll}
                className="px-3 py-1.5 rounded bg-red-700 text-white text-xs font-semibold cursor-pointer"
              >
                Yes, Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-3 py-1.5 rounded border border-[#302044]/20 text-xs cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        {deletedNotice && (
          <p role="status" className="text-xs text-[#673AB7] font-medium">
            All workspace records have been cleared.
          </p>
        )}
      </section>
    </div>
  );
}
