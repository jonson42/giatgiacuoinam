import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

interface BoundaryState {
  error: Error | null;
}

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, BoundaryState> {
  state: BoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): BoundaryState {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center p-6 text-center">
          <div className="card w-full">
            <div className="mb-2 text-5xl">😵</div>
            <h1 className="font-display text-2xl text-red-600">Có lỗi xảy ra trên trình duyệt</h1>
            <pre className="mt-3 max-h-40 overflow-auto rounded-xl border-2 border-[#1b1340] bg-slate-100 p-3 text-left text-xs text-red-700">
              {this.state.error.message}
            </pre>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button className="btn btn-yellow" onClick={() => window.location.reload()}>
                🔄 Tải lại trang
              </button>
              <button
                className="btn btn-red"
                onClick={() => {
                  try {
                    Object.keys(localStorage)
                      .filter((k) => k.startsWith('fepv.'))
                      .forEach((k) => localStorage.removeItem(k));
                  } catch {
                    /* ignore */
                  }
                  window.location.reload();
                }}
              >
                🧹 Xóa cache & tải lại
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
);
