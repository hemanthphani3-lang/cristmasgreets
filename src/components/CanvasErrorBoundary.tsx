import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class CanvasErrorBoundary extends React.Component<
  { children: React.ReactNode; onReset?: () => void },
  State
> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'WebGL rendering encountered an issue.' };
  }

  componentDidCatch(error: Error) {
    console.error('3D Experience Error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="webgl-fallback" role="alert">
          <div className="webgl-fallback-card">
            <p className="fallback-eyebrow">A Quiet Winter Pause</p>
            <h2>The 3D scene could not initialize</h2>
            <p>{this.state.message}</p>
            <p className="fallback-hint">
              Try enabling hardware acceleration or refreshing your browser. You can still read Santa’s letter below.
            </p>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                this.props.onReset?.();
              }}
            >
              Try Again
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
