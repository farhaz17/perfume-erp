export default function DashboardPage() {
  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 4 }}>ERP Dashboard</h1>
      <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginBottom: 32 }}>
        Business &amp; accounting overview
      </p>
      <div
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          borderRadius: 12,
          padding: 32,
          color: 'var(--text-secondary)',
          textAlign: 'center',
        }}
      >
        Dashboard charts coming in Phase 8
      </div>
    </div>
  );
}
