import { Component } from 'react';
import { Link } from 'react-router-dom';

function isChunkLoadError(error) {
  const msg = String(error?.message || '');
  return (
    error?.name === 'ChunkLoadError' ||
    msg.includes('Failed to fetch dynamically imported module') ||
    msg.includes('Importing a module script failed') ||
    msg.includes('Loading chunk')
  );
}

/**
 * Global and route-level React Error Boundary in StyleVault monochrome styling.
 * Prevents blank screens on runtime or lazy-chunk failures without exposing stack traces.
 */
export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, isChunkError: false };
    this.handleReset = this.handleReset.bind(this);
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      isChunkError: isChunkLoadError(error),
    };
  }

  componentDidCatch(error, info) {
    if (import.meta.env.DEV) {
      console.error('[StyleVault ErrorBoundary]', error?.message || 'Unexpected error', info?.componentStack);
    }
  }

  handleReset() {
    this.setState({ hasError: false, isChunkError: false });
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const { isChunkError } = this.state;

    return (
      <section
        role="alert"
        className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-section-lg"
      >
        <div className="border border-border-subtle bg-secondary-bg p-gutter-xl text-center">
          <p className="font-mono text-mono-sm uppercase tracking-widest text-secondary-text mb-gutter-sm">
            {isChunkError ? 'MODULE LOAD INTERRUPTED' : 'APPLICATION ERROR'}
          </p>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg uppercase text-primary-text mb-gutter-md">
            {isChunkError ? 'PAGE UPDATE AVAILABLE' : 'SOMETHING WENT WRONG'}
          </h1>
          <p className="font-body text-body-md text-secondary-text max-w-md mx-auto mb-gutter-lg">
            {isChunkError
              ? 'This view could not be loaded. Reload the page to fetch the latest StyleVault bundle.'
              : 'An unexpected error interrupted this view. You can retry or return to the homepage.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-gutter-md">
            <button
              type="button"
              onClick={this.handleReset}
              className="bg-dark-surface text-white px-gutter-xl py-gutter-md font-label text-label-md uppercase tracking-widest hover:opacity-85 transition-opacity duration-state-change"
            >
              TRY AGAIN
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="border border-border-subtle bg-primary-bg text-primary-text px-gutter-xl py-gutter-md font-label text-label-md uppercase tracking-widest hover:bg-secondary-bg transition-colors duration-state-change"
            >
              RELOAD PAGE
            </button>
            <Link
              to="/"
              onClick={this.handleReset}
              className="font-label text-label-sm uppercase tracking-widest text-primary-text border-b border-primary-text pb-0.5 hover:opacity-70 transition-opacity duration-state-change"
            >
              BACK TO HOMEPAGE
            </Link>
          </div>
        </div>
      </section>
    );
  }
}
