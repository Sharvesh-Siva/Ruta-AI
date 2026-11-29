'use client';

import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected application error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      let friendlyMessage = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error) {
          friendlyMessage = `Database access error (${parsed.operationType ?? 'read'}): ${parsed.error}`;
        }
      } catch {
        // plain string message
      }

      return (
        <div className="min-h-[60vh] flex items-center justify-center p-6 bg-[#F7F3FF] text-[#302044]">
          <div className="max-w-lg w-full border border-[#302044]/15 bg-white p-8 rounded-lg space-y-4">
            <div className="flex items-center gap-3 text-[#302044]">
              <AlertTriangle className="w-5 h-5 text-[#B45309] shrink-0" />
              <h2 className="text-lg font-semibold font-[family-name:var(--font-display)]">
                Workspace Recovery Needed
              </h2>
            </div>
            <p className="text-sm text-[#302044]/75 leading-relaxed">
              {friendlyMessage}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#673AB7] text-white rounded-md hover:bg-[#4B238B] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Reload Workspace
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
