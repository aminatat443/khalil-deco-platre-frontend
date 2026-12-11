import { Component, type ErrorInfo, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

class AppErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Application render failed", error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <main role="alert" style={{ minHeight: "100vh", display: "grid", placeContent: "center", gap: "12px", padding: "24px", background: "#f5f4f0", color: "#29352f", fontFamily: "sans-serif", textAlign: "center" }}>
          <h1 style={{ margin: 0, fontSize: "22px" }}>Impossible d’afficher l’application</h1>
          <p style={{ margin: 0 }}>Une erreur est survenue. Rechargez la page pour réessayer.</p>
          <pre style={{ maxWidth: "min(90vw, 700px)", overflowWrap: "anywhere", whiteSpace: "pre-wrap", margin: "0 auto", fontSize: "12px", color: "#6e746c" }}>{this.state.error.message}</pre>
          <button onClick={() => window.location.reload()} style={{ justifySelf: "center", padding: "10px 16px", border: 0, background: "#293b32", color: "white", cursor: "pointer" }}>
            Recharger l’application
          </button>
        </main>
      );
    }

    return this.props.children;
  }
}

const root = document.getElementById("root");
if (!root) throw new Error("Missing application root element");
createRoot(root).render(<AppErrorBoundary><App /></AppErrorBoundary>);
