import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('TravelBag render failed:', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen bg-slate-950 px-6 py-16 text-white">
          <div className="mx-auto max-w-2xl rounded-2xl border border-red-500/30 bg-red-500/10 p-6 shadow-2xl">
            <p className="text-sm font-semibold uppercase tracking-wide text-red-300">App render error</p>
            <h1 className="mt-2 text-2xl font-black">TravelBag could not render this page.</h1>
            <p className="mt-3 text-sm text-slate-300">
              Check the browser console for the full stack trace. The most common local cause is missing service
              configuration in `.env.local`.
            </p>
            <pre className="mt-4 max-h-64 overflow-auto rounded-xl bg-slate-950/80 p-4 text-xs text-red-100">
              {this.state.error?.message || String(this.state.error)}
            </pre>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
