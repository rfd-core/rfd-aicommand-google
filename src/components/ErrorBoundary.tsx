import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected application error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, info.componentStack);
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render() {
    if (this.state.hasError) {
      let parsedError = this.state.errorMessage;
      try {
        const maybeJson = JSON.parse(this.state.errorMessage) as {
          error?: string;
          operationType?: string;
          path?: string;
        };
        if (maybeJson && maybeJson.error) {
          parsedError = `${maybeJson.error}${
            maybeJson.operationType
              ? ` (${maybeJson.operationType} on ${maybeJson.path ?? 'backend service'})`
              : ''
          }`;
        }
      } catch {
        // Plain text error
      }

      return (
        <div className="max-w-2xl mx-auto my-16 px-6">
          <div className="bg-white border border-[#E5E1DA] rounded-lg p-8 space-y-4">
            <div className="flex items-center gap-3 text-[#9E1B24]">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h2 className="font-serif text-2xl font-semibold text-[#161514]">
                Command Interface Interrupted
              </h2>
            </div>
            <p className="text-sm text-[#44403C] leading-relaxed font-mono bg-[#F7F5F2] border border-[#E5E1DA] p-4 rounded-md break-words">
              {parsedError}
            </p>
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#161514] hover:bg-[#292524] rounded-md transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Recover Interface</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
