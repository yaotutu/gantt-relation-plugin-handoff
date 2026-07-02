import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  error?: Error;
  errorInfo?: ErrorInfo;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {};

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.setState({ error, errorInfo });
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <section className="runtime-error">
        <strong>图表渲染失败</strong>
        <p>{this.state.error.message}</p>
        {this.state.errorInfo?.componentStack && <pre>{this.state.errorInfo.componentStack}</pre>}
      </section>
    );
  }
}
