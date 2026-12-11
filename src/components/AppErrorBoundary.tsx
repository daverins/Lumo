import { Component, ErrorInfo, ReactNode } from 'react';

interface AppErrorBoundaryProps {
  children: ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
}

export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Lumo render error:', error, info);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleResetAndReload = () => {
    try {
      window.localStorage.removeItem('lumo_kids_learning_quest_v1');
      window.localStorage.removeItem('gnosis_kids_learning_quest_v1');
    } catch {
      // Ignore storage access errors
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh w-full bg-[#0A160B] text-[#F5FAEC] flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-[28px] border border-[#C6EA72]/35 bg-[#122414]/90 p-6 text-center shadow-2xl flex flex-col items-center gap-4">
            <h1 className="font-display text-2xl font-bold text-[#F5FAEC]">
              Oops — Lumo hit a tiny snag
            </h1>
            <p className="text-sm font-medium text-[#C5D8B8] leading-relaxed">
              Let&apos;s refresh the page to get your learning adventure back on track.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={this.handleReload}
                className="clay-btn-purple px-5 py-2.5 text-sm cursor-pointer"
              >
                Reload Lumo
              </button>
              <button
                type="button"
                onClick={this.handleResetAndReload}
                className="clay-btn-white px-4 py-2.5 text-sm cursor-pointer"
              >
                Reset Local Save
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
