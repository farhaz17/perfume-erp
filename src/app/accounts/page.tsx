'use client';

import { useEffect, useState, useCallback } from 'react';
import { Search, Plus, Download, Upload, MoreVertical, X, ChevronDown } from 'lucide-react';

interface Account {
  _id: string;
  code: string;
  name: string;
  type: string;
  category: string;
  normalBalance: string;
  status: 'Active' | 'Inactive';
  parentCode?: string;
  description?: string;
}

const TYPES = ['Asset', 'Liability', 'Equity', 'Income', 'Expense'];

const CATEGORIES: Record<string, string[]> = {
  Asset: ['Fixed Asset', 'Current Asset'],
  Liability: ['Current Liability', 'Long-term Liability'],
  Equity: ['Capital'],
  Income: ['Revenue'],
  Expense: ['COGS', 'Expense'],
};

const NORMAL_BALANCE: Record<string, string> = {
  Asset: 'debit', Expense: 'debit',
  Liability: 'credit', Equity: 'credit', Income: 'credit',
};

const TYPE_COLORS: Record<string, string> = {
  Asset: '#3b82f6', Liability: '#f59e0b',
  Equity: '#8b5cf6', Income: '#22c55e', Expense: '#ef4444',
};

interface FormState {
  code: string; name: string; type: string; category: string;
  normalBalance: string; status: 'Active' | 'Inactive'; parentCode: string; description: string;
}

const emptyForm: FormState = {
  code: '', name: '', type: 'Asset', category: 'Current Asset',
  normalBalance: 'debit', status: 'Active', parentCode: '', description: '',
};

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('Active');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);
  const [form, setForm] = useState<FormState>({ ...emptyForm });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [menuOpen, setMenuOpen] = useState<string | null>(null);

  const fetchAccounts = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (typeFilter) params.set('type', typeFilter);
    if (statusFilter) params.set('status', statusFilter);
    const res = await fetch(`/api/accounts?${params}`);
    const data = await res.json();
    setAccounts(data.accounts || []);
    setLoading(false);
  }, [search, typeFilter, statusFilter]);

  useEffect(() => { fetchAccounts(); }, [fetchAccounts]);

  function openNew() {
    setEditing(null);
    setForm({ ...emptyForm });
    setError('');
    setShowModal(true);
  }

  function openEdit(acc: Account) {
    setEditing(acc);
    setForm({
      code: acc.code, name: acc.name, type: acc.type, category: acc.category,
      normalBalance: acc.normalBalance, status: acc.status,
      parentCode: acc.parentCode || '', description: acc.description || '',
    });
    setError('');
    setShowModal(true);
    setMenuOpen(null);
  }

  async function toggleStatus(acc: Account) {
    await fetch(`/api/accounts/${acc._id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: acc.status === 'Active' ? 'Inactive' : 'Active' }),
    });
    setMenuOpen(null);
    fetchAccounts();
  }

  async function handleSave() {
    setSaving(true);
    setError('');
    try {
      const url = editing ? `/api/accounts/${editing._id}` : '/api/accounts';
      const method = editing ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Failed to save'); setSaving(false); return; }
      setShowModal(false);
      fetchAccounts();
    } catch { setError('Network error'); }
    setSaving(false);
  }

  function handleTypeChange(type: string) {
    const cats = CATEGORIES[type] || [];
    setForm(f => ({ ...f, type, category: cats[0] || '', normalBalance: NORMAL_BALANCE[type] || 'debit' }));
  }

  function exportCSV() {
    const header = 'Code,Name,Type,Category,Normal Balance,Status';
    const rows = accounts.map(a => `${a.code},"${a.name}",${a.type},${a.category},${a.normalBalance},${a.status}`);
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'chart-of-accounts.csv';
    a.click();
  }

  return (
    <div style={{ maxWidth: 1100 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4 }}>ERP / Chart of Accounts</div>
          <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>Chart of Accounts</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 4, marginBottom: 0 }}>
            List of all accounts in your accounting system
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={exportCSV} style={btnOutline}><Download size={14} /> Export</button>
          <button style={btnOutline}><Upload size={14} /> Import</button>
          <button onClick={openNew} style={btnPrimary}><Plus size={14} /> New Account</button>
        </div>
      </div>

      {/* Type summary cards */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
        {TYPES.map(t => {
          const count = accounts.filter(a => a.type === t).length;
          const active = typeFilter === t;
          return (
            <div key={t} onClick={() => setTypeFilter(active ? '' : t)} style={{
              background: 'var(--bg-card)', border: `1px solid ${active ? TYPE_COLORS[t] : 'var(--border)'}`,
              borderRadius: 10, padding: '10px 16px', cursor: 'pointer', flex: 1,
              transition: 'border-color 0.15s',
            }}>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 4 }}>{t}</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: TYPE_COLORS[t] }}>{count}</div>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 16, alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1, maxWidth: 340 }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search account code or name..."
            style={{ ...inputStyle, paddingLeft: 32, width: '100%' }} />
        </div>
        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} style={{ ...selectStyle, width: 140 }}>
          <option value="">All Types</option>
          {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ ...selectStyle, width: 130 }}>
          <option value="">All Status</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
        <div style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--text-secondary)' }}>
          {accounts.filter(a => a.status === 'Active').length} active · {accounts.length} shown
        </div>
      </div>

      {/* Table */}
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              {['Code', 'Account Name', 'Type', 'Category', 'Bal. Side', 'Status', ''].map(h => (
                <th key={h} style={{ padding: '11px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} style={{ padding: 48, textAlign: 'center', color: 'var(--text-secondary)', fontSize: 13 }}>Loading...</td></tr>
            ) : accounts.length === 0 ? (
              <tr><td colSpan={7} style={{ padding: 48, textAlign: 'center', color: 'var(--text-secondary)', fontSize: 13 }}>No accounts found</td></tr>
            ) : accounts.map((acc, i) => (
              <tr key={acc._id}
                style={{ borderBottom: i < accounts.length - 1 ? '1px solid var(--border)' : 'none', cursor: 'default' }}
                onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg-hover)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
              >
                <td style={{ padding: '11px 16px' }}>
                  <span style={{ fontFamily: 'monospace', fontSize: 13, color: 'var(--accent)', fontWeight: 700 }}>{acc.code}</span>
                </td>
                <td style={{ padding: '11px 16px', fontSize: 13, fontWeight: 500 }}>
                  {acc.parentCode && <span style={{ color: 'var(--text-secondary)', marginRight: 6, fontSize: 11 }}>↳</span>}
                  {acc.name}
                </td>
                <td style={{ padding: '11px 16px' }}>
                  <span style={{ fontSize: 11, fontWeight: 600, color: TYPE_COLORS[acc.type], background: TYPE_COLORS[acc.type] + '22', padding: '3px 8px', borderRadius: 4 }}>
                    {acc.type}
                  </span>
                </td>
                <td style={{ padding: '11px 16px', fontSize: 12, color: 'var(--text-secondary)' }}>{acc.category}</td>
                <td style={{ padding: '11px 16px', fontSize: 12, color: 'var(--text-secondary)', textTransform: 'capitalize' }}>{acc.normalBalance}</td>
                <td style={{ padding: '11px 16px' }}>
                  <span style={{
                    fontSize: 11, fontWeight: 600,
                    color: acc.status === 'Active' ? '#22c55e' : '#6b7280',
                    background: acc.status === 'Active' ? '#22c55e20' : '#6b728020',
                    padding: '3px 9px', borderRadius: 4,
                  }}>
                    {acc.status}
                  </span>
                </td>
                <td style={{ padding: '11px 16px', position: 'relative' }}>
                  <button onClick={() => setMenuOpen(menuOpen === acc._id ? null : acc._id)}
                    style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', padding: 4, borderRadius: 4, display: 'flex' }}>
                    <MoreVertical size={15} />
                  </button>
                  {menuOpen === acc._id && (
                    <div style={{ position: 'absolute', right: 12, top: 36, background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 8, zIndex: 50, minWidth: 140, boxShadow: '0 8px 24px rgba(0,0,0,0.5)' }}>
                      <button onClick={() => openEdit(acc)} style={menuItem}>Edit</button>
                      <button onClick={() => toggleStatus(acc)} style={{ ...menuItem, color: acc.status === 'Active' ? '#f59e0b' : '#22c55e' }}>
                        {acc.status === 'Active' ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {menuOpen && <div style={{ position: 'fixed', inset: 0, zIndex: 40 }} onClick={() => setMenuOpen(null)} />}

      {/* Modal */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 16, width: '100%', maxWidth: 520, padding: 28 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>{editing ? 'Edit Account' : 'New Account'}</h2>
              <button onClick={() => setShowModal(false)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', display: 'flex' }}>
                <X size={18} />
              </button>
            </div>

            {error && (
              <div style={{ background: '#ef444415', border: '1px solid #ef4444', borderRadius: 8, padding: '10px 14px', fontSize: 13, color: '#ef4444', marginBottom: 16 }}>
                {error}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div>
                <Label>Account Code *</Label>
                <input value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))}
                  placeholder="e.g. 1200" style={{ ...inputStyle, opacity: editing ? 0.6 : 1 }} disabled={!!editing} />
              </div>
              <div>
                <Label>Status</Label>
                <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as 'Active' | 'Inactive' }))} style={selectStyle}>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <Label>Account Name *</Label>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Cash in Hand" style={inputStyle} />
              </div>
              <div>
                <Label>Type *</Label>
                <div style={{ position: 'relative' }}>
                  <select value={form.type} onChange={e => handleTypeChange(e.target.value)} style={selectStyle}>
                    {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                  <ChevronDown size={12} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: 'var(--text-secondary)' }} />
                </div>
              </div>
              <div>
                <Label>Category *</Label>
                <div style={{ position: 'relative' }}>
                  <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} style={selectStyle}>
                    {(CATEGORIES[form.type] || []).map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <ChevronDown size={12} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: 'var(--text-secondary)' }} />
                </div>
              </div>
              <div>
                <Label>Normal Balance (auto)</Label>
                <input value={form.normalBalance} readOnly style={{ ...inputStyle, opacity: 0.5, cursor: 'not-allowed', textTransform: 'capitalize' }} />
              </div>
              <div>
                <Label>Parent Code</Label>
                <input value={form.parentCode} onChange={e => setForm(f => ({ ...f, parentCode: e.target.value }))}
                  placeholder="e.g. 1000 (optional)" style={inputStyle} />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <Label>Description</Label>
                <input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="Optional description" style={inputStyle} />
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: 24, justifyContent: 'flex-end' }}>
              <button onClick={() => setShowModal(false)} style={btnOutline}>Cancel</button>
              <button onClick={handleSave} disabled={saving || !form.code || !form.name}
                style={{ ...btnPrimary, opacity: saving || !form.code || !form.name ? 0.5 : 1, cursor: saving || !form.code || !form.name ? 'not-allowed' : 'pointer' }}>
                {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Account'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>{children}</div>;
}

const inputStyle: React.CSSProperties = {
  width: '100%', background: 'var(--bg-secondary)', border: '1px solid var(--border)',
  borderRadius: 8, padding: '8px 12px', fontSize: 13, color: 'var(--text-primary)', outline: 'none',
};
const selectStyle: React.CSSProperties = {
  width: '100%', background: 'var(--bg-secondary)', border: '1px solid var(--border)',
  borderRadius: 8, padding: '8px 12px', fontSize: 13, color: 'var(--text-primary)', outline: 'none', cursor: 'pointer',
};
const btnPrimary: React.CSSProperties = {
  display: 'flex', alignItems: 'center', gap: 6, background: 'var(--accent)',
  color: '#fff', border: 'none', borderRadius: 8, padding: '8px 16px', fontSize: 13, fontWeight: 600, cursor: 'pointer',
};
const btnOutline: React.CSSProperties = {
  display: 'flex', alignItems: 'center', gap: 6, background: 'transparent',
  color: 'var(--text-secondary)', border: '1px solid var(--border)', borderRadius: 8,
  padding: '8px 14px', fontSize: 13, fontWeight: 500, cursor: 'pointer',
};
const menuItem: React.CSSProperties = {
  display: 'block', width: '100%', textAlign: 'left', background: 'transparent',
  border: 'none', padding: '9px 14px', fontSize: 13, color: 'var(--text-primary)', cursor: 'pointer',
};
