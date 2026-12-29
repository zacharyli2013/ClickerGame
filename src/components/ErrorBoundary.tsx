import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

/**
 * Last line of defense: a render error should never leave the player staring
 * at a blank page. Saves remain untouched; reloading usually resumes the run.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Money Clicker hit an unexpected error.', error, info);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div
        role="alert"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 20,
          background: '#f2ead5',
          color: '#14261f',
          fontFamily: '"DM Sans Variable", system-ui, sans-serif',
        }}
      >
        <div
          style={{
            width: 'min(100%, 520px)',
            padding: 24,
            borderRadius: 22,
            border: '1px solid rgba(20, 38, 31, 0.16)',
            background: '#fff9ec',
            boxShadow: '0 24px 60px -30px rgba(13, 59, 46, 0.5)',
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: 10,
              fontWeight: 800,
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              color: '#7a5210',
            }}
          >
            A small printing error
          </p>
          <h1 style={{ margin: '6px 0 8px', fontFamily: '"Fraunces Variable", Georgia, serif', fontSize: 28 }}>
            The press jammed.
          </h1>
          <p style={{ margin: '0 0 16px', lineHeight: 1.55, color: '#5f6f66' }}>
            Something unexpected interrupted the game. Your save is still on this device. Reload
            to pick up where you left off; if it keeps happening, resetting progress from Settings
            will start a clean press.
          </p>
          <pre
            style={{
              maxHeight: 150,
              margin: '0 0 16px',
              padding: 10,
              overflow: 'auto',
              borderRadius: 10,
              background: 'rgba(20, 38, 31, 0.06)',
              fontSize: 11,
              whiteSpace: 'pre-wrap',
            }}
          >
            {this.state.error.message}
          </pre>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              minHeight: 44,
              padding: '0 18px',
              border: '1px solid #0b5f41',
              borderRadius: 12,
              background: '#0f7a53',
              color: '#fffdf5',
              fontWeight: 750,
              cursor: 'pointer',
            }}
          >
            Reload the page
          </button>
        </div>
      </div>
    );
  }
}
