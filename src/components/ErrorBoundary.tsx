import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    console.error('Render error:', error.message);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0E1736] text-white flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#1B2C57] border border-white/15 rounded-[28px] p-8 text-center shadow-2xl">
            <h1 className="font-heading text-2xl font-bold m-0 text-white">
              Terjadi kendala tampilan
            </h1>
            <p className="text-sm text-[#C9D0FF] leading-relaxed mt-3 mb-6">
              Halaman mengalami gangguan sementara. Silakan muat ulang untuk
              melanjutkan.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="font-heading px-6 py-3 rounded-full bg-[#3B54FF] text-white text-sm font-medium hover:scale-105 transition-transform cursor-pointer"
            >
              Muat ulang halaman
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
