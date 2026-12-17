'use client';

import { useEffect, useState, useCallback } from 'react';
import { Plus, X, TrendingUp, TrendingDown, DollarSign } from 'lucide-react';

interface Partner {
  _id: string; name: string; accountCode: string;
  sharePercent: number; capital: number; drawings: number; status: string;
}

const ACCOUNTS = [
  { code: '1100', name: 'Partners Account - Badusha' },
  { code: '1101', name: 'Partners Account - Nameer' },
  { code: '1102', name: 'Partners Account - Afreed' },
];

const PAID_OPTIONS = [
  { code: '3400', name: 'Bank' },
  { code: '3300', name: 'Cash in Hand' },
];

function fmt(n: number) {
  return `AED ${n.toLocaleString('en-AE', { minimumFractionDigits: 2 })}`;
}

type ModalType = 'new-partner' | 'capital' | 'drawings' | null;

export default function PartnersPage() {
  const [partners, setPartners] = useState<Partner[]>([]);
  const [totals, setTotals] = useState({ capital: 0, drawings: 0 });
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<ModalType>(null);
  const [selectedPartner, setSelectedPartner] = useState<Partner | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // New partner form
  const [npForm, setNpForm] = useState({ name: '', accountCode: '1100', sharePercent: '', initialCapital: '' });
  // Capital / drawings form
  const [txForm, setTxForm] = useState({ amount: '', date: '', account: '3400', accountName: 'Bank' });

  const fetchPartners = useCallback(async () => {
    setLoading(true);
    const res = await fetch('/api/partners');
    const data = await res.json();
    setPartners(data.partners || []);
    setTotals({ capital: data.totalCapital || 0, drawings: data.totalDrawings || 0 });
    setLoading(false);
  }, []);

  useEffect(() => { fetchPartners(); }, [fetchPartners]);

  function openCapital(p: Partner) {
    setSelectedPartner(p);
    setTxForm({ amount: '', date: new Date().toISOString().slice(0, 10), account: '3400', accountName: 'Bank' });
    setError('');
    setModal('capital');
  }

  function openDrawings(p: Partner) {
    setSelectedPartner(p);
    setTxForm({ amount: '', date: new Date().toISOString().slice(0, 10), account: '3400', accountName: 'Bank' });
    setError('');
    setModal('drawings');
  }

  function openNewPartner() {
    setNpForm({ name: '', accountCode: '1100', sharePercent: '', initialCapital: '' });
    setError('');
    setModal('new-partner');
  }

  async function saveNewPartner() {
    if (!npForm.name) { setError('Name is required'); return; }
    if (!npForm.sharePercent || Number(npForm.sharePercent) <= 0) { setError('Share % is required'); return; }
    setSaving(true); setError('');
    const res = await fetch('/api/partners', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...npForm, sharePercent: Number(npForm.sharePercent), initialCapital: Number(npForm.initialCapital) || 0 }),
    });
    const data = await res.json();
    if (!res.ok) { setError(data.error || 'Failed'); setSaving(false); return; }
    setModal(null); fetchPartners();
    setSaving(false);
  }

  async function saveCapital() {
    if (!txForm.amount || Number(txForm.amount) <= 0) { setError('Enter a valid amount'); return; }
    setSaving(true); setError('');
    const res = await fetch(`/api/partners/${selectedPartner!._id}/capital`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: Number(txForm.amount), date: txForm.date, paidFrom: txForm.account, paidFromName: txForm.accountName }),
    });
    const data = await res.json();
    if (!res.ok) { setError(data.error || 'Failed'); setSaving(false); return; }
    setModal(null); fetchPartners();
    setSaving(false);
  }

  async function saveDrawings() {
    if (!txForm.amount || Number(txForm.amount) <= 0) { setError('Enter a valid amount'); return; }
    setSaving(true); setError('');
    const res = await fetch(`/api/partners/${selectedPartner!._id}/drawings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: Number(txForm.amount), date: txForm.date, paidTo: txForm.account, paidToName: txForm.accountName }),
    });
    const data = await res.json();
    if (!res.ok) { setError(data.error || 'Failed'); setSaving(false); return; }
    setModal(null); fetchPartners();
    setSaving(false);
  }

  const totalShares = partners.reduce((s, p) => s + p.sharePercent, 0);
  const netCapital = totals.capital - totals.drawings;

  return (
    <div style={{ maxWidth: 1000 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4 }}>ERP / Accounting</div>
          <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>Partner Capital Accounts</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 4, marginBottom: 0 }}>
            Manage partner capitals, drawings and profit distribution
          </p>
        </div>
        <button onClick={openNewPartner} style={btnPrimary}><Plus size={14} /> New Partner</button>
      </div>

      {/* Summary cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 28 }}>
        {[
          { label: 'Total Capital', value: fmt(totals.capital), color: '#22c55e', icon: <TrendingUp size={18} /> },
          { label: 'Total Drawings', value: fmt(totals.drawings), color: '#ef4444', icon: <TrendingDown size={18} /> },
          { label: 'Net Capital', value: fmt(netCapital), color: '#6c63ff', icon: <DollarSign size={18} /> },
          { label: 'Partners', value: `${partners.length}`, color: '#f59e0b', icon: null },
        ].map(c => (
          <div key={c.label} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: '16px 18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 8 }}>{c.label}</div>
              {c.icon && <div style={{ color: c.color, opacity: 0.7 }}>{c.icon}</div>}
            </div>
            <div style={{ fontSize: 20, fontWeight: 700, color: c.color }}>{c.value}</div>
          </div>
        ))}
      </div>

      {/* Partners table */}
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden' }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 14, fontWeight: 600 }}>Partners</span>
          {totalShares !== 100 && partners.length > 0 && (
            <span style={{ fontSize: 12, color: '#f59e0b', background: '#f59e0b20', padding: '3px 10px', borderRadius: 6 }}>
              ⚠ Share total: {totalShares}% (should be 100%)
            </span>
          )}
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              {['Partner', 'Account Code', 'Capital (AED)', 'Drawings (AED)', 'Net Capital', 'Share %', 'Actions'].map(h => (
                <th key={h} style={th}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} style={emptyCell}>Loading...</td></tr>
            ) : partners.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ ...emptyCell, padding: 48 }}>
                  <div style={{ fontSize: 28, marginBottom: 10 }}>🤝</div>
                  <div style={{ fontWeight: 600, marginBottom: 4 }}>No partners yet</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 16 }}>Add Badusha, Nameer and Afreed to get started</div>
                  <button onClick={openNewPartner} style={btnPrimary}><Plus size={14} /> Add Partner</button>
                </td>
              </tr>
            ) : partners.map((p, i) => {
              const net = p.capital - p.drawings;
              const sharePct = totalShares > 0 ? p.sharePercent : 0;
              return (
                <tr key={p._id}
                  style={{ borderBottom: i < partners.length - 1 ? '1px solid var(--border)' : 'none' }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg-hover)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                >
                  <td style={td}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700, color: '#fff', flexShrink: 0 }}>
                        {p.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 600 }}>{p.name}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{p.status}</div>
                      </div>
                    </div>
                  </td>
                  <td style={td}><span style={{ fontFamily: 'monospace', fontSize: 12, color: 'var(--accent)' }}>{p.accountCode}</span></td>
                  <td style={td}><span style={{ fontFamily: 'monospace', fontSize: 13, color: '#22c55e', fontWeight: 600 }}>{p.capital.toLocaleString('en-AE', { minimumFractionDigits: 2 })}</span></td>
                  <td style={td}><span style={{ fontFamily: 'monospace', fontSize: 13, color: '#ef4444', fontWeight: 600 }}>{p.drawings.toLocaleString('en-AE', { minimumFractionDigits: 2 })}</span></td>
                  <td style={td}><span style={{ fontFamily: 'monospace', fontSize: 13, fontWeight: 600, color: net >= 0 ? 'var(--text-primary)' : '#ef4444' }}>{net.toLocaleString('en-AE', { minimumFractionDigits: 2 })}</span></td>
                  <td style={td}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ flex: 1, background: 'var(--border)', borderRadius: 4, height: 6, maxWidth: 80 }}>
                        <div style={{ width: `${Math.min(sharePct, 100)}%`, background: 'var(--accent)', height: '100%', borderRadius: 4 }} />
                      </div>
                      <span style={{ fontSize: 13, fontWeight: 700, minWidth: 36 }}>{sharePct}%</span>
                    </div>
                  </td>
                  <td style={td}>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button onClick={() => openCapital(p)} style={btnSmallGreen} title="Add Capital">
                        + Capital
                      </button>
                      <button onClick={() => openDrawings(p)} style={btnSmallRed} title="Record Drawings">
                        − Draw
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
          {partners.length > 0 && (
            <tfoot>
              <tr style={{ borderTop: '2px solid var(--border)', background: 'var(--bg-secondary)' }}>
                <td colSpan={2} style={{ padding: '11px 16px', fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>Total</td>
                <td style={{ padding: '11px 16px', fontFamily: 'monospace', fontSize: 13, fontWeight: 700, color: '#22c55e' }}>{totals.capital.toLocaleString('en-AE', { minimumFractionDigits: 2 })}</td>
                <td style={{ padding: '11px 16px', fontFamily: 'monospace', fontSize: 13, fontWeight: 700, color: '#ef4444' }}>{totals.drawings.toLocaleString('en-AE', { minimumFractionDigits: 2 })}</td>
                <td style={{ padding: '11px 16px', fontFamily: 'monospace', fontSize: 13, fontWeight: 700 }}>{netCapital.toLocaleString('en-AE', { minimumFractionDigits: 2 })}</td>
                <td style={{ padding: '11px 16px', fontSize: 13, fontWeight: 700 }}>{totalShares}%</td>
                <td />
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {/* Modals */}
      {modal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 16, width: '100%', maxWidth: 440, padding: 28 }}>

            {/* New Partner */}
            {modal === 'new-partner' && (
              <>
                <ModalHeader title="New Partner" onClose={() => setModal(null)} />
                {error && <ErrorBox msg={error} />}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div><Label>Name *</Label>
                    <input value={npForm.name} onChange={e => setNpForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Badusha" style={inputStyle} />
                  </div>
                  <div><Label>Account Code *</Label>
                    <select value={npForm.accountCode} onChange={e => setNpForm(f => ({ ...f, accountCode: e.target.value }))} style={inputStyle}>
                      {ACCOUNTS.map(a => <option key={a.code} value={a.code}>{a.code} — {a.name}</option>)}
                    </select>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                    <div><Label>Share % *</Label>
                      <input type="number" min="0" max="100" value={npForm.sharePercent} onChange={e => setNpForm(f => ({ ...f, sharePercent: e.target.value }))} placeholder="e.g. 33.33" style={inputStyle} />
                    </div>
                    <div><Label>Initial Capital (AED)</Label>
                      <input type="number" min="0" value={npForm.initialCapital} onChange={e => setNpForm(f => ({ ...f, initialCapital: e.target.value }))} placeholder="0.00" style={inputStyle} />
                    </div>
                  </div>
                </div>
                <ModalFooter onCancel={() => setModal(null)} onSave={saveNewPartner} saving={saving} label="Add Partner" disabled={!npForm.name || !npForm.sharePercent} />
              </>
            )}

            {/* Capital Injection */}
            {modal === 'capital' && (
              <>
                <ModalHeader title={`Capital Injection — ${selectedPartner?.name}`} onClose={() => setModal(null)} />
                {error && <ErrorBox msg={error} />}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                    <div><Label>Amount (AED) *</Label>
                      <input type="number" min="0" step="0.01" value={txForm.amount} onChange={e => setTxForm(f => ({ ...f, amount: e.target.value }))} placeholder="0.00" style={inputStyle} />
                    </div>
                    <div><Label>Date *</Label>
                      <input type="date" value={txForm.date} onChange={e => setTxForm(f => ({ ...f, date: e.target.value }))} style={inputStyle} />
                    </div>
                  </div>
                  <div><Label>Received Into</Label>
                    <select value={txForm.account} onChange={e => { const p = PAID_OPTIONS.find(p => p.code === e.target.value); setTxForm(f => ({ ...f, account: e.target.value, accountName: p?.name || '' })); }} style={inputStyle}>
                      {PAID_OPTIONS.map(p => <option key={p.code} value={p.code}>{p.name}</option>)}
                    </select>
                  </div>
                  {txForm.amount && (
                    <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 14px', fontSize: 12 }}>
                      <div style={{ color: 'var(--text-secondary)', marginBottom: 6, fontWeight: 600 }}>Journal Entry</div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span>DR {txForm.account} — {txForm.accountName}</span>
                        <span style={{ fontFamily: 'monospace', color: '#22c55e' }}>AED {Number(txForm.amount).toFixed(2)}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>CR {selectedPartner?.accountCode} — {selectedPartner?.name}</span>
                        <span style={{ fontFamily: 'monospace', color: '#ef4444' }}>AED {Number(txForm.amount).toFixed(2)}</span>
                      </div>
                    </div>
                  )}
                </div>
                <ModalFooter onCancel={() => setModal(null)} onSave={saveCapital} saving={saving} label="Record Capital" disabled={!txForm.amount} />
              </>
            )}

            {/* Drawings */}
            {modal === 'drawings' && (
              <>
                <ModalHeader title={`Record Drawings — ${selectedPartner?.name}`} onClose={() => setModal(null)} />
                {error && <ErrorBox msg={error} />}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                    <div><Label>Amount (AED) *</Label>
                      <input type="number" min="0" step="0.01" value={txForm.amount} onChange={e => setTxForm(f => ({ ...f, amount: e.target.value }))} placeholder="0.00" style={inputStyle} />
                    </div>
                    <div><Label>Date *</Label>
                      <input type="date" value={txForm.date} onChange={e => setTxForm(f => ({ ...f, date: e.target.value }))} style={inputStyle} />
                    </div>
                  </div>
                  <div><Label>Paid From</Label>
                    <select value={txForm.account} onChange={e => { const p = PAID_OPTIONS.find(p => p.code === e.target.value); setTxForm(f => ({ ...f, account: e.target.value, accountName: p?.name || '' })); }} style={inputStyle}>
                      {PAID_OPTIONS.map(p => <option key={p.code} value={p.code}>{p.name}</option>)}
                    </select>
                  </div>
                  {txForm.amount && (
                    <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 14px', fontSize: 12 }}>
                      <div style={{ color: 'var(--text-secondary)', marginBottom: 6, fontWeight: 600 }}>Journal Entry</div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span>DR {selectedPartner?.accountCode} — {selectedPartner?.name}</span>
                        <span style={{ fontFamily: 'monospace', color: '#22c55e' }}>AED {Number(txForm.amount).toFixed(2)}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>CR {txForm.account} — {txForm.accountName}</span>
                        <span style={{ fontFamily: 'monospace', color: '#ef4444' }}>AED {Number(txForm.amount).toFixed(2)}</span>
                      </div>
                    </div>
                  )}
                </div>
                <ModalFooter onCancel={() => setModal(null)} onSave={saveDrawings} saving={saving} label="Record Drawings" disabled={!txForm.amount} />
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ModalHeader({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
      <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>{title}</h2>
      <button onClick={onClose} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', display: 'flex' }}><X size={18} /></button>
    </div>
  );
}
function ErrorBox({ msg }: { msg: string }) {
  return <div style={{ background: '#ef444415', border: '1px solid #ef4444', borderRadius: 8, padding: '10px 14px', fontSize: 13, color: '#ef4444', marginBottom: 14 }}>{msg}</div>;
}
function ModalFooter({ onCancel, onSave, saving, label, disabled }: { onCancel: () => void; onSave: () => void; saving: boolean; label: string; disabled: boolean }) {
  return (
    <div style={{ display: 'flex', gap: 10, marginTop: 20, justifyContent: 'flex-end' }}>
      <button onClick={onCancel} style={btnOutline}>Cancel</button>
      <button onClick={onSave} disabled={saving || disabled} style={{ ...btnPrimary, opacity: saving || disabled ? 0.5 : 1, cursor: saving || disabled ? 'not-allowed' : 'pointer' }}>
        {saving ? 'Saving...' : label}
      </button>
    </div>
  );
}
function Label({ children }: { children: React.ReactNode }) {
  return <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>{children}</div>;
}

const inputStyle: React.CSSProperties = { width: '100%', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 12px', fontSize: 13, color: 'var(--text-primary)', outline: 'none' };
const btnPrimary: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 6, background: 'var(--accent)', color: '#fff', border: 'none', borderRadius: 8, padding: '9px 16px', fontSize: 13, fontWeight: 600, cursor: 'pointer' };
const btnOutline: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 6, background: 'transparent', color: 'var(--text-secondary)', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 14px', fontSize: 13, cursor: 'pointer' };
const btnSmallGreen: React.CSSProperties = { background: '#22c55e20', color: '#22c55e', border: '1px solid #22c55e40', borderRadius: 6, padding: '4px 10px', fontSize: 12, fontWeight: 600, cursor: 'pointer' };
const btnSmallRed: React.CSSProperties = { background: '#ef444415', color: '#ef4444', border: '1px solid #ef444430', borderRadius: 6, padding: '4px 10px', fontSize: 12, fontWeight: 600, cursor: 'pointer' };
const th: React.CSSProperties = { padding: '11px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em' };
const td: React.CSSProperties = { padding: '13px 16px', verticalAlign: 'middle' };
const emptyCell: React.CSSProperties = { padding: 32, textAlign: 'center', color: 'var(--text-secondary)', fontSize: 13 };
