import { Component, type ErrorInfo, type ReactNode } from 'react';
import { ErrorState } from './Feedback';
import { PageContainer } from './Typography';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Odisha Explorer AI UI error boundary caught:', error, errorInfo);
  }

  handleReset = (): void => {
    this.setState({ hasError: false });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center bg-ivory py-16">
          <PageContainer narrow>
            <ErrorState
              title="An unexpected display error occurred"
              description="The page encountered an error while rendering. Use the button below to recover and reload the current view."
              onRetry={this.handleReset}
              retryLabel="Reload view"
              secondaryAction={
                <a
                  href="/"
                  className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius-md)] border border-border-strong bg-surface px-5 py-2.5 text-sm font-medium text-forest hover:bg-ivory-muted"
                >
                  Return to Home
                </a>
              }
            />
          </PageContainer>
        </div>
      );
    }

    return this.props.children;
  }
}
