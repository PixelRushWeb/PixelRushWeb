import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './index.css';

class RootErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('[PixelRush] Uncaught render error:', error, info);
  }

  handleReset = () => {
    try {
      localStorage.removeItem('pixelrush_theme_v2');
      localStorage.removeItem('pixelrush_cinema_progress');
    } catch {
      // ignore
    }
    const base = (import.meta.env && import.meta.env.BASE_URL) || './';
    window.location.href = base;
  };

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#08120e] text-[#f7faf8] p-6">
          <div className="max-w-md w-full rounded-2xl border border-[#254437] bg-[#0f1f18] p-6 space-y-4 text-center shadow-2xl">
            <h1 className="text-xl font-bold text-white">Something went wrong</h1>
            <p className="text-sm text-[#c1d6cc]">
              PixelRush hit an unexpected error while rendering. You can reload or reset saved display settings to recover.
            </p>
            <p className="text-xs font-mono text-rose-300 bg-black/40 border border-rose-500/30 rounded-lg p-3 break-words text-left">
              {String(this.state.error?.message || this.state.error)}
            </p>
            <div className="flex items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="rounded-lg bg-[#f59e0b] px-4 py-2 text-sm font-bold text-black hover:brightness-110 cursor-pointer"
              >
                Reload
              </button>
              <button
                type="button"
                onClick={this.handleReset}
                className="rounded-lg border border-[#254437] bg-[#162b22] px-4 py-2 text-sm font-semibold text-[#f7faf8] hover:border-[#f59e0b] cursor-pointer"
              >
                Reset &amp; Reload
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')).render(
  <RootErrorBoundary>
    <App />
  </RootErrorBoundary>,
);
