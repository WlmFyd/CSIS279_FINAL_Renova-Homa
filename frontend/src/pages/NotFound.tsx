import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <main className="not-found-page">
      <div className="not-found-card">
        <span className="eyebrow">RENOVA · HOMA</span>
        <strong>404</strong>
        <h1>This page doesn’t exist.</h1>
        <p>Check the address, or return to your workspace.</p>
        <Link className="btn btn-primary" to="/">
          Go to workspace
        </Link>
      </div>
    </main>
  );
}
