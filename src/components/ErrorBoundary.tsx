import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected application error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F7F6EF] text-[#242D28] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#242D28]/12 rounded-2xl p-8 space-y-4">
            <p className="text-xs font-mono uppercase tracking-wider text-[#92785C]">
              Application Recovery
            </p>
            <h1 className="font-display text-2xl font-semibold text-[#163D2B]">
              Something interrupted this view
            </h1>
            <p className="text-sm text-[#55615A] leading-relaxed">
              We preserved your navigation safely. Reload the page or return to the homepage to continue.
            </p>
            <div className="p-3 rounded-lg bg-[#F7F6EF] border border-[#242D28]/10 text-xs font-mono text-[#242D28] break-words">
              {this.state.message}
            </div>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => window.location.assign('/')}
                className="px-4 py-2 rounded-lg bg-[#163D2B] text-[#F7F6EF] text-sm font-medium hover:bg-[#287A50] transition-colors"
              >
                Return Home
              </button>
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, message: '' })}
                className="px-4 py-2 rounded-lg border border-[#242D28]/20 text-sm font-medium text-[#242D28] hover:bg-[#EFECE1] transition-colors"
              >
                Retry View
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
