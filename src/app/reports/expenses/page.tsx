'use client';

import { useEffect, useState, useCallback } from 'react';
import { Download } from 'lucide-react';

interface CategoryRow { _id: string; total: number; count: number; }
interface AccountRow { _id: string; accountName: string; category: string; total: number; count: number; }
interface MonthRow { label: string; total: number; count: number; }
interface ExpenseBreakdownData {
  byCategory: CategoryRow[]; byAccount: AccountRow[];
  monthly: MonthRow[]; grandTotal: number;
}

const CAT_COLOR: Record<string, string> = {
  Marketing: '#6c63ff', Rent: '#f59e0b', Utilities: '#3b82f6',
  Supplies: '#22c55e', Others: '#8b8ba0',
};

function fmt(n: number) { return n.toLocaleString('en-AE', { minimumFractionDigits: 2 }); }

export default function ExpenseBreakdownPage() {
  const [data, setData] = useState<ExpenseBreakdownData | null>(null);
  const [loading, setLoading] = useState(true);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    const res = await fetch(`/api/reports/expenses?${params}`);
    setData(await res.json());
    setLoading(false);
  }, [from, to]);

  useEffect(() => { fetchData(); }, [fetchData]);

  function exportCSV() {
    if (!data) return;
    const lines = [
      'Category,Amount (AED),Records',
      ...data.byCategory.map(r => `${r._id},${r.total.toFixed(2)},${r.count}`),
      `Total,${data.grandTotal.toFixed(2)},`,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'expense-breakdown.csv';
    a.click();
  }

  return (
    <div style={{ maxWidth: 1000 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4 }}>ERP / Reports</div>
          <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>Expense Breakdown</h1>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4, marginBottom: 0 }}>Analysis by category, account and month</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <input type="date" value={from} onChange={e => setFrom(e.target.value)} style={inputStyle} />
          <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>to</span>
          <input type="date" value={to} onChange={e => setTo(e.target.value)} style={inputStyle} />
          <button onClick={exportCSV} style={btnOutline}><Download size={14} /> Export</button>
        </div>
      </div>

      {loading ? (
        <div style={{ padding: 48, textAlign: 'center', color: 'var(--text-secondary)' }}>Loading...</div>
      ) : !data || data.grandTotal === 0 ? (
        <div style={{ padding: 56, textAlign: 'center', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, color: 'var(--text-secondary)' }}>
          <div style={{ fontSize: 32, marginBottom: 12 }}>📊</div>
          <div style={{ fontWeight: 600 }}>No expense data yet</div>
          <div style={{ fontSize: 13, marginTop: 4 }}>Add expenses to see the breakdown</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* Grand total */}
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: '18px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 15, fontWeight: 700 }}>Total Expenses</span>
            <span style={{ fontFamily: 'monospace', fontSize: 22, fontWeight: 800, color: '#ef4444' }}>AED {fmt(data.grandTotal)}</span>
          </div>

          {/* By Category */}
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>By Category</div>
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden' }}>
              {data.byCategory.map((cat, i) => {
                const pct = data.grandTotal > 0 ? (cat.total / data.grandTotal) * 100 : 0;
                const color = CAT_COLOR[cat._id] || '#8b8ba0';
                return (
                  <div key={cat._id} style={{ padding: '14px 20px', borderBottom: i < data.byCategory.length - 1 ? '1px solid var(--border)' : 'none' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ width: 10, height: 10, borderRadius: '50%', background: color }} />
                        <span style={{ fontSize: 13, fontWeight: 600 }}>{cat._id}</span>
                        <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{cat.count} record{cat.count > 1 ? 's' : ''}</span>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <span style={{ fontFamily: 'monospace', fontSize: 14, fontWeight: 700 }}>AED {fmt(cat.total)}</span>
                        <span style={{ fontSize: 11, color: 'var(--text-secondary)', marginLeft: 10 }}>{pct.toFixed(1)}%</span>
                      </div>
                    </div>
                    <div style={{ background: 'var(--border)', borderRadius: 4, height: 6 }}>
                      <div style={{ width: `${pct}%`, background: color, height: '100%', borderRadius: 4, transition: 'width 0.3s' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* By Account */}
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>By Account</div>
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    {['Account Code', 'Account Name', 'Category', 'Records', 'Amount (AED)'].map(h => (
                      <th key={h} style={th}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.byAccount.map((acc, i) => {
                    const color = CAT_COLOR[acc.category] || '#8b8ba0';
                    return (
                      <tr key={acc._id} style={{ borderBottom: i < data.byAccount.length - 1 ? '1px solid var(--border)' : 'none' }}
                        onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg-hover)')}
                        onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                        <td style={td}><span style={{ fontFamily: 'monospace', fontSize: 12, color: 'var(--accent)', fontWeight: 700 }}>{acc._id}</span></td>
                        <td style={td}><span style={{ fontSize: 13 }}>{acc.accountName}</span></td>
                        <td style={td}><span style={{ fontSize: 11, fontWeight: 600, color, background: color + '22', padding: '2px 7px', borderRadius: 4 }}>{acc.category}</span></td>
                        <td style={td}><span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{acc.count}</span></td>
                        <td style={{ ...td, textAlign: 'right' }}><span style={{ fontFamily: 'monospace', fontSize: 13, fontWeight: 600 }}>AED {fmt(acc.total)}</span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Monthly trend */}
          {data.monthly.length > 0 && (
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>Monthly Trend</div>
              <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden' }}>
                {(() => {
                  const max = Math.max(...data.monthly.map(m => m.total), 1);
                  return data.monthly.map((m, i) => (
                    <div key={m.label} style={{ padding: '12px 20px', borderBottom: i < data.monthly.length - 1 ? '1px solid var(--border)' : 'none', display: 'flex', alignItems: 'center', gap: 16 }}>
                      <div style={{ minWidth: 90, fontSize: 12, color: 'var(--text-secondary)' }}>{m.label}</div>
                      <div style={{ flex: 1, background: 'var(--border)', borderRadius: 4, height: 8 }}>
                        <div style={{ width: `${(m.total / max) * 100}%`, background: '#ef4444', height: '100%', borderRadius: 4 }} />
                      </div>
                      <div style={{ minWidth: 130, textAlign: 'right', fontFamily: 'monospace', fontSize: 13, fontWeight: 600 }}>AED {fmt(m.total)}</div>
                      <div style={{ minWidth: 60, textAlign: 'right', fontSize: 11, color: 'var(--text-secondary)' }}>{m.count} records</div>
                    </div>
                  ));
                })()}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const inputStyle: React.CSSProperties = { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 12px', fontSize: 13, color: 'var(--text-primary)', outline: 'none' };
const btnOutline: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 6, background: 'transparent', color: 'var(--text-secondary)', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 14px', fontSize: 13, cursor: 'pointer' };
const th: React.CSSProperties = { padding: '10px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em' };
const td: React.CSSProperties = { padding: '11px 16px', verticalAlign: 'middle' };
