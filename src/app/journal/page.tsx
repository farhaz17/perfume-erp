'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Plus, Search, Trash2, Eye } from 'lucide-react';

interface JournalLine { accountCode: string; accountName: string; description: string; debit: number; credit: number; }
interface JournalEntry {
  _id: string; reference: string; date: string; narration: string;
  lines: JournalLine[]; source: string; totalDebit: number; totalCredit: number; isBalanced: boolean;
}

const SOURCE_LABELS: Record<string, { label: string; color: string }> = {
  manual:         { label: 'Manual',        color: '#6c63ff' },
  shopify_order:  { label: 'Shopify Order', color: '#22c55e' },
  shopify_refund: { label: 'Shopify Refund',color: '#f59e0b' },
  expense:        { label: 'Expense',        color: '#ef4444' },
};

function fmt(n: number) { return `AED ${n.toLocaleString('en-AE', { minimumFractionDigits: 2 })}`; }
function fmtDate(d: string) { return new Date(d).toLocaleDateString('en-AE', { day: '2-digit', month: 'short', year: 'numeric' }); }

export default function JournalPage() {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [source, setSource] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [total, setTotal] = useState(0);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const fetchEntries = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (source) params.set('source', source);
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    const res = await fetch(`/api/journal?${params}`);
    const data = await res.json();
    setEntries(data.entries || []);
    setTotal(data.total || 0);
    setLoading(false);
  }, [search, source, from, to]);

  useEffect(() => { fetchEntries(); }, [fetchEntries]);

  async function deleteEntry(id: string) {
    if (!confirm('Delete this journal entry? This cannot be undone.')) return;
    setDeleting(id);
    await fetch(`/api/journal/${id}`, { method: 'DELETE' });
    setDeleting(null);
    fetchEntries();
  }

  return (
    <div style={{ maxWidth: 1000 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4 }}>ERP / Accounting</div>
          <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>Journal Entries</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 4, marginBottom: 0 }}>
            {total} {total === 1 ? 'entry' : 'entries'} recorded
          </p>
        </div>
        <Link href="/journal/new" style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'var(--accent)', color: '#fff', textDecoration: 'none', borderRadius: 8, padding: '9px 16px', fontSize: 13, fontWeight: 600 }}>
          <Plus size={14} /> New Entry
        </Link>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search reference or narration..."
            style={{ ...inputStyle, paddingLeft: 32, width: '100%' }} />
        </div>
        <select value={source} onChange={e => setSource(e.target.value)} style={{ ...selectStyle, width: 160 }}>
          <option value="">All Sources</option>
          <option value="manual">Manual</option>
          <option value="shopify_order">Shopify Order</option>
          <option value="expense">Expense</option>
        </select>
        <input type="date" value={from} onChange={e => setFrom(e.target.value)} style={{ ...selectStyle, width: 140 }} />
        <input type="date" value={to} onChange={e => setTo(e.target.value)} style={{ ...selectStyle, width: 140 }} />
        {(search || source || from || to) && (
          <button onClick={() => { setSearch(''); setSource(''); setFrom(''); setTo(''); }}
            style={{ ...btnOutline, fontSize: 12 }}>Clear</button>
        )}
      </div>

      {/* Entries */}
      {loading ? (
        <div style={{ padding: 48, textAlign: 'center', color: 'var(--text-secondary)', fontSize: 13 }}>Loading...</div>
      ) : entries.length === 0 ? (
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 48, textAlign: 'center' }}>
          <div style={{ fontSize: 32, marginBottom: 12 }}>📒</div>
          <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>No journal entries yet</div>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 20 }}>Post your first entry to get started</div>
          <Link href="/journal/new" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'var(--accent)', color: '#fff', textDecoration: 'none', borderRadius: 8, padding: '9px 16px', fontSize: 13, fontWeight: 600 }}>
            <Plus size={14} /> New Entry
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {entries.map(entry => {
            const src = SOURCE_LABELS[entry.source] || { label: entry.source, color: '#6b7280' };
            const isExpanded = expanded === entry._id;
            return (
              <div key={entry._id} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden' }}>
                {/* Entry header row */}
                <div style={{ display: 'flex', alignItems: 'center', padding: '14px 18px', gap: 16 }}>
                  <div style={{ minWidth: 100 }}>
                    <div style={{ fontFamily: 'monospace', fontSize: 13, fontWeight: 700, color: 'var(--accent)' }}>{entry.reference}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>{fmtDate(entry.date)}</div>
                  </div>
                  <div style={{ flex: 1, fontSize: 13, color: 'var(--text-primary)' }}>{entry.narration}</div>
                  <div style={{ textAlign: 'right', minWidth: 120 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{fmt(entry.totalDebit)}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>{entry.lines.length} lines</div>
                  </div>
                  <span style={{ fontSize: 11, fontWeight: 600, color: src.color, background: src.color + '20', padding: '3px 8px', borderRadius: 4, whiteSpace: 'nowrap' }}>
                    {src.label}
                  </span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button onClick={() => setExpanded(isExpanded ? null : entry._id)}
                      style={{ background: 'var(--bg-hover)', border: '1px solid var(--border)', borderRadius: 7, padding: '5px 8px', cursor: 'pointer', color: 'var(--text-secondary)', display: 'flex' }}>
                      <Eye size={14} />
                    </button>
                    {entry.source === 'manual' && (
                      <button onClick={() => deleteEntry(entry._id)} disabled={deleting === entry._id}
                        style={{ background: '#ef444415', border: '1px solid #ef444430', borderRadius: 7, padding: '5px 8px', cursor: 'pointer', color: '#ef4444', display: 'flex' }}>
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Expanded lines */}
                {isExpanded && (
                  <div style={{ borderTop: '1px solid var(--border)' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <thead>
                        <tr style={{ background: 'var(--bg-secondary)' }}>
                          <th style={th}>Account</th>
                          <th style={th}>Description</th>
                          <th style={{ ...th, textAlign: 'right' }}>Debit</th>
                          <th style={{ ...th, textAlign: 'right' }}>Credit</th>
                        </tr>
                      </thead>
                      <tbody>
                        {entry.lines.map((line, i) => (
                          <tr key={i} style={{ borderTop: '1px solid var(--border)' }}>
                            <td style={{ padding: '9px 18px', fontSize: 12 }}>
                              <span style={{ color: 'var(--accent)', fontFamily: 'monospace', marginRight: 8 }}>{line.accountCode}</span>
                              {line.accountName}
                            </td>
                            <td style={{ padding: '9px 18px', fontSize: 12, color: 'var(--text-secondary)' }}>{line.description}</td>
                            <td style={{ padding: '9px 18px', fontSize: 12, textAlign: 'right', fontFamily: 'monospace', color: line.debit ? 'var(--text-primary)' : 'var(--border)' }}>
                              {line.debit ? line.debit.toFixed(2) : '—'}
                            </td>
                            <td style={{ padding: '9px 18px', fontSize: 12, textAlign: 'right', fontFamily: 'monospace', color: line.credit ? 'var(--text-primary)' : 'var(--border)' }}>
                              {line.credit ? line.credit.toFixed(2) : '—'}
                            </td>
                          </tr>
                        ))}
                        <tr style={{ borderTop: '2px solid var(--border)', background: 'var(--bg-secondary)' }}>
                          <td colSpan={2} style={{ padding: '9px 18px', fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>Total</td>
                          <td style={{ padding: '9px 18px', fontSize: 12, fontWeight: 700, textAlign: 'right', fontFamily: 'monospace' }}>{entry.totalDebit.toFixed(2)}</td>
                          <td style={{ padding: '9px 18px', fontSize: 12, fontWeight: 700, textAlign: 'right', fontFamily: 'monospace' }}>{entry.totalCredit.toFixed(2)}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: '100%', background: 'var(--bg-card)', border: '1px solid var(--border)',
  borderRadius: 8, padding: '8px 12px', fontSize: 13, color: 'var(--text-primary)', outline: 'none',
};
const selectStyle: React.CSSProperties = {
  background: 'var(--bg-card)', border: '1px solid var(--border)',
  borderRadius: 8, padding: '8px 12px', fontSize: 13, color: 'var(--text-primary)', outline: 'none', cursor: 'pointer',
};
const btnOutline: React.CSSProperties = {
  display: 'flex', alignItems: 'center', gap: 6, background: 'transparent',
  color: 'var(--text-secondary)', border: '1px solid var(--border)', borderRadius: 8,
  padding: '8px 14px', fontSize: 13, cursor: 'pointer',
};
const th: React.CSSProperties = {
  padding: '8px 18px', textAlign: 'left', fontSize: 11, fontWeight: 600,
  color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em',
};
