import { Component } from "react";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error("ErrorBoundary caught:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            height: "100%",
            gap: "12px",
            color: "var(--text-secondary, #666)",
            padding: "40px",
          }}
        >
          <span style={{ fontSize: "2rem" }}>⚠️</span>
          <p style={{ fontWeight: 600, fontSize: "15px", margin: 0 }}>
            Something went wrong loading this file.
          </p>
          <p style={{ fontSize: "13px", margin: 0, opacity: 0.7 }}>
            {/* Omitted raw error message for security. Check console for details. */}
            Please try refreshing the page.
          </p>
          <button
            className="btn-primary"
            onClick={() => this.setState({ hasError: false, error: null })}
            style={{ marginTop: "8px" }}
          >
            Try Again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
