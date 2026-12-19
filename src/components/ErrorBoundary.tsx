import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Terjadi kesalahan saat memuat data aplikasi.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary caught:', error);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="min-h-screen bg-[#F6EDE4] flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-3xl bg-[#FFFCF9] border border-[#EFE3D8] p-7 text-center space-y-4 shadow-lg">
          <div className="w-12 h-12 rounded-2xl bg-[#FDECEC] text-[#C53D3D] flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h1 className="font-editorial text-xl font-semibold text-[#352A25]">
            Terjadi Kendala Koneksi Data
          </h1>
          <p className="text-xs text-[#7C6A60] leading-relaxed break-words">
            {this.state.message.slice(0, 260)}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="w-full min-h-[44px] rounded-xl bg-[#E87932] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#CC6322]"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Muat Ulang Aplikasi</span>
          </button>
        </div>
      </div>
    );
  }
}
