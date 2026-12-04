"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#f8fafc" }}>
        <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 24, textAlign: "center" }}>
          <h1 style={{ fontSize: 24, marginBottom: 8 }}>This page couldn't load right now</h1>
          <p style={{ color: "#64748b", maxWidth: 420, marginBottom: 24 }}>
            The server hit an error while reading data. Try again in a few minutes.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{ background: "#10b981", color: "white", border: 0, borderRadius: 12, padding: "10px 20px", fontWeight: 700, cursor: "pointer" }}
          >
            Try again
          </button>
          {error.digest ? (
            <p style={{ marginTop: 16, color: "#94a3b8", fontSize: 12 }}>Error code: {error.digest}</p>
          ) : null}
        </div>
      </body>
    </html>
  );
}
