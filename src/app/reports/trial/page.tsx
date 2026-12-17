'use client';

import { useEffect, useState, useCallback } from 'react';
import { Download, CheckCircle, XCircle } from 'lucide-react';

interface TrialRow {
  code: string; name: string; type: string; category: string;
  totalDebit: number; totalCredit: number; balance: number; normalBalance: string;
}
interface TrialData {
  rows: TrialRow[]; grandDebit: number; grandCredit: number; isBalanced: boolean;
}

const TYPE_COLOR: Record<string, string> = {
  Asset: '#3b82f6', Liability: '#f59e0b', Equity: '#8b5cf6', Income: '#22c55e', Expense: '#ef4444',
};

function fmt(n: number) { return n === 0 ? '—' : n.toLocaleString('en-AE', { minimumFractionDigits: 2 }); }

export default function TrialBalancePage() {
  const [data, setData] = useState<TrialData | null>(null);
  const [loading, setLoading] = useState(true);
  const [asOf, setAsOf] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (asOf) params.set('asOf', asOf);
    const res = await fetch(`/api/reports/trial?${params}`);
    setData(await res.json());
    setLoading(false);
  }, [asOf]);

  useEffect(() => { fetchData(); }, [fetchData]);

  function exportCSV() {
    if (!data) return;
    const header = 'Code,Account,Type,Debit (AED),Credit (AED)';
    const rows = data.rows.map(r =>
      `${r.code},"${r.name}",${r.type},${r.totalDebit.toFixed(2)},${r.totalCredit.toFixed(2)}`
    );
    rows.push(`,,Total,${data.grandDebit.toFixed(2)},${data.grandCredit.toFixed(2)}`);
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `trial-balance-${asOf || 'all'}.csv`;
    a.click();
  }

  return (
    <div style={{ maxWidth: 900 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4 }}>ERP / Reports</div>
          <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>Trial Balance</h1>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4, marginBottom: 0 }}>
            {asOf ? `As of ${new Date(asOf).toLocaleDateString('en-AE', { day: '2-digit', month: 'short', year: 'numeric' })}` : 'All time'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <input type="date" value={asOf} onChange={e => setAsOf(e.target.value)}
            style={inputStyle} placeholder="As of date" />
          <button onClick={exportCSV} style={btnOutline}><Download size={14} /> Export</button>
        </div>
      </div>

      {data && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20, padding: '12px 16px', background: data.isBalanced ? '#22c55e15' : '#ef444415', border: `1px solid ${data.isBalanced ? '#22c55e40' : '#ef444440'}`, borderRadius: 10 }}>
          {data.isBalanced
            ? <><CheckCircle size={16} color="#22c55e" /><span style={{ fontSize: 13, fontWeight: 600, color: '#22c55e' }}>Balanced — Total Debits = Total Credits = AED {data.grandDebit.toLocaleString('en-AE', { minimumFractionDigits: 2 })}</span></>
            : <><XCircle size={16} color="#ef4444" /><span style={{ fontSize: 13, fontWeight: 600, color: '#ef4444' }}>Not balanced — Difference: AED {Math.abs(data.grandDebit - data.grandCredit).toFixed(2)}</span></>
          }
        </div>
      )}

      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              <th style={th}>Code</th>
              <th style={th}>Account</th>
              <th style={th}>Type</th>
              <th style={{ ...th, textAlign: 'right' }}>Debit (AED)</th>
              <th style={{ ...th, textAlign: 'right' }}>Credit (AED)</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} style={emptyCell}>Loading...</td></tr>
            ) : !data || data.rows.length === 0 ? (
              <tr><td colSpan={5} style={emptyCell}>No journal entries found. Post entries first.</td></tr>
            ) : data.rows.map((row, i) => (
              <tr key={row.code}
                style={{ borderBottom: i < data.rows.length - 1 ? '1px solid var(--border)' : 'none' }}
                onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg-hover)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
              >
                <td style={td}><span style={{ fontFamily: 'monospace', fontSize: 12, color: 'var(--accent)', fontWeight: 700 }}>{row.code}</span></td>
                <td style={td}><span style={{ fontSize: 13 }}>{row.name}</span></td>
                <td style={td}>
                  {row.type && <span style={{ fontSize: 11, fontWeight: 600, color: TYPE_COLOR[row.type] || '#888', background: (TYPE_COLOR[row.type] || '#888') + '20', padding: '2px 7px', borderRadius: 4 }}>{row.type}</span>}
                </td>
                <td style={{ ...td, textAlign: 'right', fontFamily: 'monospace', fontSize: 13, color: row.totalDebit > 0 ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
                  {fmt(row.totalDebit)}
                </td>
                <td style={{ ...td, textAlign: 'right', fontFamily: 'monospace', fontSize: 13, color: row.totalCredit > 0 ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
                  {fmt(row.totalCredit)}
                </td>
              </tr>
            ))}
          </tbody>
          {data && data.rows.length > 0 && (
            <tfoot>
              <tr style={{ borderTop: '2px solid var(--border)', background: 'var(--bg-secondary)' }}>
                <td colSpan={3} style={{ padding: '12px 16px', fontSize: 13, fontWeight: 700 }}>Total</td>
                <td style={{ padding: '12px 16px', textAlign: 'right', fontFamily: 'monospace', fontSize: 14, fontWeight: 700, color: '#22c55e' }}>
                  {data.grandDebit.toLocaleString('en-AE', { minimumFractionDigits: 2 })}
                </td>
                <td style={{ padding: '12px 16px', textAlign: 'right', fontFamily: 'monospace', fontSize: 14, fontWeight: 700, color: '#22c55e' }}>
                  {data.grandCredit.toLocaleString('en-AE', { minimumFractionDigits: 2 })}
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}

const inputStyle: React.CSSProperties = { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 12px', fontSize: 13, color: 'var(--text-primary)', outline: 'none' };
const btnOutline: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 6, background: 'transparent', color: 'var(--text-secondary)', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 14px', fontSize: 13, cursor: 'pointer' };
const th: React.CSSProperties = { padding: '11px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em' };
const td: React.CSSProperties = { padding: '11px 16px', verticalAlign: 'middle' };
const emptyCell: React.CSSProperties = { padding: 48, textAlign: 'center', color: 'var(--text-secondary)', fontSize: 13 };
