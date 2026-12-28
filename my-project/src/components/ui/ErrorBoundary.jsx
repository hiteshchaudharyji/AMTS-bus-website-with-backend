import React from "react";
import { Link } from "react-router-dom";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error("Application error boundary caught an error:", error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[70vh] flex items-center justify-center px-6 py-20 text-center">
          <div className="max-w-md space-y-5 p-8 rounded-3xl border border-red-500/20 bg-zinc-950 text-white shadow-2xl">
            <div className="text-4xl" aria-hidden="true">
              ⚠️
            </div>
            <h1 className="text-2xl font-black">Something went wrong</h1>
            <p className="text-sm text-slate-400">
              An unexpected error interrupted this page. You can try again or return to the home page.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={this.handleReset}
                className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-bold transition cursor-pointer"
              >
                Try Again
              </button>
              <Link
                to="/"
                onClick={this.handleReset}
                className="px-5 py-2.5 rounded-xl border border-white/15 hover:border-red-500 text-sm font-bold transition"
              >
                Go Home
              </Link>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
