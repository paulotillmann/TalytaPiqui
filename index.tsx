/// <reference types="vite/client" />
if (import.meta.env.DEV) {
  import('react-grab');
}

import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: any;
}

class ErrorBoundary extends (React.Component as any) {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null
    };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  componentDidCatch(error: Error, errorInfo: any) {
    console.error('Uncaught React Error:', error, errorInfo);
    this.setState({ error, errorInfo });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '40px', fontFamily: 'sans-serif', backgroundColor: '#FAF7F2', minHeight: '100vh', color: '#18181B' }}>
          <h1 style={{ fontSize: '24px', fontWeight: 'bold', color: '#DC2626' }}>Ocorreu um erro na renderização da interface</h1>
          <p style={{ marginTop: '10px', color: '#6B6D76' }}>{this.state.error?.message}</p>
          <pre style={{ marginTop: '20px', padding: '16px', backgroundColor: '#FFFFFF', border: '1px solid #EFE8DE', borderRadius: '12px', overflow: 'auto', fontSize: '12px', color: '#334155' }}>
            {this.state.error?.stack}
          </pre>
          <button
            onClick={() => window.location.reload()}
            style={{ marginTop: '20px', padding: '10px 20px', backgroundColor: '#18181B', color: '#FFF', border: 'none', borderRadius: '9999px', cursor: 'pointer', fontWeight: 'bold' }}
          >
            Recarregar Página
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);