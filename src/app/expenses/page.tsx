'use client';

import { useEffect, useState, useCallback } from 'react';
import { Plus, Search, Trash2, X, ChevronDown } from 'lucide-react';

interface Account { code: string; name: string; type: string; category: string; }
interface Expense {
  _id: string; date: string; description: string;
  accountCode: string; accountName: string; category: string;
  amount: number; paidFrom: string; journalEntryRef?: string;
}

// Map expense account categories to UI tabs
const TABS = ['All', 'Marketing', 'Rent', 'Utilities', 'Supplies', 'Others'];

const CATEGORY_MAP: Record<string, string> = {
  '8100': 'Others',    // Salaries
  '8200': 'Marketing', // Advertisement
  '8300': 'Others',    // Refreshment
  '8400': 'Others',    // Licence Fee
  '8500': 'Others',    // Bank Charges
  '8600': 'Supplies',  // Office Stationery
  '8700': 'Supplies',  // Packing Materials
  '8800': 'Utilities', // Telephone Bills
  '8900': 'Utilities', // Online Payment Charges
  '8910': 'Rent',      // Rental Charges
  '8920': 'Others',    // Vehicle Expenses
};

const PAID_FROM = [
  { code: '3300', name: 'Cash in Hand' },
  { code: '3400', name: 'Bank' },
];

function fmt(n: number) {
  return `AED ${n.toLocaleString('en-AE', { minimumFractionDigits: 2 })}`;
}
function fmtDate(d: string) {
  return new Date(d).toLocaleDateString('en-AE', { day: '2-digit', month: 'short', year: 'numeric' });
}

const emptyForm = {
  date: '', description: '', accountCode: '', accountName: '',
  category: 'Others', amount: '', paidFrom: '3300', paidFromName: 'Cash in Hand',
};

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [expAccounts, setExpAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('All');
  const [search, setSearch] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [totalAmt, setTotalAmt] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ ...emptyForm });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState<string | null>(null);

  const fetchExpenses = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (tab !== 'All') params.set('category', tab);
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    const res = await fetch(`/api/expenses?${params}`);
    const data = await res.json();
    setExpenses(data.expenses || []);
    setTotalAmt(data.total || 0);
    setLoading(false);
  }, [search, tab, from, to]);

  useEffect(() => { fetchExpenses(); }, [fetchExpenses]);

  useEffect(() => {
    fetch('/api/accounts?type=Expense&status=Active')
      .then(r => r.json())
      .then(d => setExpAccounts((d.accounts || []).filter((a: Account) => a.code !== '7000' && a.code !== '8000' && !['7000','7100','7200','8000'].includes(a.code))));
  }, []);

  function openNew() {
    setForm({ ...emptyForm, date: new Date().toISOString().slice(0, 10) });
    setError('');
    setShowModal(true);
  }

  function selectExpenseAccount(code: string) {
    const acc = expAccounts.find(a => a.code === code);
    const category = CATEGORY_MAP[code] || 'Others';
    setForm(f => ({ ...f, accountCode: code, accountName: acc?.name || '', category }));
  }

  function selectPaidFrom(code: string) {
    const p = PAID_FROM.find(p => p.code === code);
    setForm(f => ({ ...f, paidFrom: code, paidFromName: p?.name || '' }));
  }

  async function handleSave() {
    setError('');
    if (!form.description.trim()) { setError('Description is required'); return; }
    if (!form.accountCode) { setError('Please select an expense account'); return; }
    if (!form.amount || Number(form.amount) <= 0) { setError('Enter a valid amount'); return; }

    setSaving(true);
    try {
      const res = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, amount: Number(form.amount) }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Failed to save'); setSaving(false); return; }
      setShowModal(false);
      fetchExpenses();
    } catch { setError('Network error'); }
    setSaving(false);
  }

  async function deleteExpense(id: string) {
    if (!confirm('Delete this expense and its journal entry?')) return;
    setDeleting(id);
    await fetch(`/api/expenses/${id}`, { method: 'DELETE' });
    setDeleting(null);
    fetchExpenses();
  }

  // Per-tab totals for the header cards
  const tabTotals = TABS.slice(1).map(t => ({
    tab: t,
    total: expenses.filter(e => e.category === t).reduce((s, e) => s + e.amount, 0),
  }));

  return (
    <div style={{ maxWidth: 1000 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4 }}>ERP / Accounting</div>
          <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>Expenses</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 4, marginBottom: 0 }}>
            Record and track business expenses
          </p>
        </div>
        <button onClick={openNew} style={btnPrimary}><Plus size={14} /> New Expense</button>
      </div>

      {/* Summary cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12, marginBottom: 24 }}>
        <div style={{ background: 'var(--bg-card)', border: '2px solid var(--accent)', borderRadius: 10, padding: '12px 16px', gridColumn: '1' }}>
          <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 4 }}>Total Expenses</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#ef4444' }}>{fmt(totalAmt)}</div>
          <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>{expenses.length} records</div>
        </div>
        {tabTotals.map(({ tab: t, total }) => (
          <div key={t} onClick={() => setTab(tab === t ? 'All' : t)}
            style={{ background: 'var(--bg-card)', border: `1px solid ${tab === t ? 'var(--accent)' : 'var(--border)'}`, borderRadius: 10, padding: '12px 16px', cursor: 'pointer', transition: 'border-color 0.15s' }}>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 4 }}>{t}</div>
            <div style={{ fontSize: 16, fontWeight: 700 }}>{total > 0 ? fmt(total) : '—'}</div>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>
              {expenses.filter(e => e.category === t).length} records
            </div>
          </div>
        ))}
      </div>

      {/* Tabs + filters */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 16, alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 4, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, padding: 4 }}>
          {TABS.map(t => (
            <button key={t} onClick={() => setTab(t)} style={{
              background: tab === t ? 'var(--accent)' : 'transparent',
              color: tab === t ? '#fff' : 'var(--text-secondary)',
              border: 'none', borderRadius: 6, padding: '5px 12px', fontSize: 12,
              fontWeight: 500, cursor: 'pointer', transition: 'all 0.15s',
            }}>{t}</button>
          ))}
        </div>
        <div style={{ position: 'relative' }}>
          <Search size={13} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search expenses..." style={{ ...inputStyle, paddingLeft: 28, width: 200 }} />
        </div>
        <input type="date" value={from} onChange={e => setFrom(e.target.value)} style={{ ...inputStyle, width: 140 }} />
        <input type="date" value={to} onChange={e => setTo(e.target.value)} style={{ ...inputStyle, width: 140 }} />
        {(search || from || to) && (
          <button onClick={() => { setSearch(''); setFrom(''); setTo(''); }}
            style={{ ...btnOutline, fontSize: 12 }}>Clear</button>
        )}
      </div>

      {/* Table */}
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              {['Date', 'Description', 'Account', 'Category', 'Paid From', 'Amount (AED)', ''].map(h => (
                <th key={h} style={th}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} style={emptyCell}>Loading...</td></tr>
            ) : expenses.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ ...emptyCell, padding: 48 }}>
                  <div style={{ fontSize: 28, marginBottom: 10 }}>🧾</div>
                  <div style={{ fontWeight: 600, marginBottom: 4 }}>No expenses yet</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Click "+ New Expense" to record one</div>
                </td>
              </tr>
            ) : expenses.map((exp, i) => (
              <tr key={exp._id}
                style={{ borderBottom: i < expenses.length - 1 ? '1px solid var(--border)' : 'none' }}
                onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg-hover)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
              >
                <td style={td}><span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{fmtDate(exp.date)}</span></td>
                <td style={td}><span style={{ fontSize: 13, fontWeight: 500 }}>{exp.description}</span></td>
                <td style={td}>
                  <span style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--accent)', marginRight: 6 }}>{exp.accountCode}</span>
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{exp.accountName}</span>
                </td>
                <td style={td}>
                  <span style={{ fontSize: 11, fontWeight: 600, color: catColor(exp.category), background: catColor(exp.category) + '22', padding: '3px 8px', borderRadius: 4 }}>
                    {exp.category}
                  </span>
                </td>
                <td style={td}><span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{exp.paidFrom === '3300' ? 'Cash' : 'Bank'}</span></td>
                <td style={{ ...td, textAlign: 'right' }}>
                  <span style={{ fontSize: 13, fontWeight: 700, fontFamily: 'monospace', color: '#ef4444' }}>
                    {exp.amount.toLocaleString('en-AE', { minimumFractionDigits: 2 })}
                  </span>
                </td>
                <td style={{ ...td, textAlign: 'center' }}>
                  <button onClick={() => deleteExpense(exp._id)} disabled={deleting === exp._id}
                    style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', padding: 4, borderRadius: 4, display: 'inline-flex' }}
                    title="Delete expense">
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
          {expenses.length > 0 && (
            <tfoot>
              <tr style={{ borderTop: '2px solid var(--border)', background: 'var(--bg-secondary)' }}>
                <td colSpan={5} style={{ padding: '11px 16px', fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>
                  Total ({expenses.length} records)
                </td>
                <td style={{ padding: '11px 16px', textAlign: 'right', fontSize: 14, fontWeight: 700, fontFamily: 'monospace', color: '#ef4444' }}>
                  {totalAmt.toLocaleString('en-AE', { minimumFractionDigits: 2 })}
                </td>
                <td />
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {/* New Expense Modal */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 16, width: '100%', maxWidth: 500, padding: 28 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>New Expense</h2>
              <button onClick={() => setShowModal(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', display: 'flex' }}>
                <X size={18} />
              </button>
            </div>

            {error && (
              <div style={{ background: '#ef444415', border: '1px solid #ef4444', borderRadius: 8, padding: '10px 14px', fontSize: 13, color: '#ef4444', marginBottom: 16 }}>
                {error}
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <div>
                  <Label>Date *</Label>
                  <input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} style={inputStyle} />
                </div>
                <div>
                  <Label>Amount (AED) *</Label>
                  <input type="number" min="0" step="0.01" value={form.amount}
                    onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                    placeholder="0.00" style={inputStyle} />
                </div>
              </div>

              <div>
                <Label>Description *</Label>
                <input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="e.g. Meta Ads — January campaign" style={inputStyle} />
              </div>

              <div>
                <Label>Expense Account *</Label>
                <div style={{ position: 'relative' }}>
                  <select value={form.accountCode} onChange={e => selectExpenseAccount(e.target.value)} style={inputStyle}>
                    <option value="">— Select Account —</option>
                    {expAccounts.map(a => (
                      <option key={a.code} value={a.code}>{a.code} — {a.name}</option>
                    ))}
                  </select>
                  <ChevronDown size={12} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: 'var(--text-secondary)' }} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <div>
                  <Label>Category (auto)</Label>
                  <div style={{ padding: '8px 12px', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 13, color: 'var(--text-secondary)' }}>
                    <span style={{ color: catColor(form.category), fontWeight: 600 }}>{form.category || '—'}</span>
                  </div>
                </div>
                <div>
                  <Label>Paid From *</Label>
                  <div style={{ position: 'relative' }}>
                    <select value={form.paidFrom} onChange={e => selectPaidFrom(e.target.value)} style={inputStyle}>
                      {PAID_FROM.map(p => <option key={p.code} value={p.code}>{p.name}</option>)}
                    </select>
                    <ChevronDown size={12} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: 'var(--text-secondary)' }} />
                  </div>
                </div>
              </div>

              {form.accountCode && form.amount && (
                <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 14px', fontSize: 12 }}>
                  <div style={{ color: 'var(--text-secondary)', marginBottom: 6, fontWeight: 600 }}>Auto Journal Entry</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ color: 'var(--text-primary)' }}>DR {form.accountCode} — {form.accountName}</span>
                    <span style={{ fontFamily: 'monospace', color: '#22c55e' }}>AED {Number(form.amount).toFixed(2)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-primary)' }}>CR {form.paidFrom} — {form.paidFromName}</span>
                    <span style={{ fontFamily: 'monospace', color: '#ef4444' }}>AED {Number(form.amount).toFixed(2)}</span>
                  </div>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: 22, justifyContent: 'flex-end' }}>
              <button onClick={() => setShowModal(false)} style={btnOutline}>Cancel</button>
              <button onClick={handleSave} disabled={saving || !form.description || !form.accountCode || !form.amount}
                style={{ ...btnPrimary, opacity: saving || !form.description || !form.accountCode || !form.amount ? 0.5 : 1, cursor: saving ? 'not-allowed' : 'pointer' }}>
                {saving ? 'Saving...' : 'Save Expense'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function catColor(cat: string): string {
  const colors: Record<string, string> = {
    Marketing: '#6c63ff', Rent: '#f59e0b', Utilities: '#3b82f6',
    Supplies: '#22c55e', Others: '#8b8ba0',
  };
  return colors[cat] || '#8b8ba0';
}

function Label({ children }: { children: React.ReactNode }) {
  return <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>{children}</div>;
}

const inputStyle: React.CSSProperties = {
  width: '100%', background: 'var(--bg-secondary)', border: '1px solid var(--border)',
  borderRadius: 8, padding: '8px 12px', fontSize: 13, color: 'var(--text-primary)', outline: 'none',
};
const btnPrimary: React.CSSProperties = {
  display: 'flex', alignItems: 'center', gap: 6, background: 'var(--accent)',
  color: '#fff', border: 'none', borderRadius: 8, padding: '9px 16px', fontSize: 13, fontWeight: 600, cursor: 'pointer',
};
const btnOutline: React.CSSProperties = {
  display: 'flex', alignItems: 'center', gap: 6, background: 'transparent',
  color: 'var(--text-secondary)', border: '1px solid var(--border)', borderRadius: 8,
  padding: '8px 14px', fontSize: 13, cursor: 'pointer',
};
const th: React.CSSProperties = {
  padding: '11px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600,
  color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em',
};
const td: React.CSSProperties = { padding: '11px 16px', verticalAlign: 'middle' };
const emptyCell: React.CSSProperties = { padding: 32, textAlign: 'center', color: 'var(--text-secondary)', fontSize: 13 };
