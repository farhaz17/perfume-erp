'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2, CheckCircle, XCircle, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

interface Account { code: string; name: string; type: string; }
interface Line { accountCode: string; accountName: string; description: string; debit: number | ''; credit: number | ''; }

const emptyLine = (): Line => ({ accountCode: '', accountName: '', description: '', debit: '', credit: '' });

export default function NewJournalEntryPage() {
  const router = useRouter();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [date, setDate] = useState('');
  const [reference, setReference] = useState('');
  const [narration, setNarration] = useState('');
  const [lines, setLines] = useState<Line[]>([emptyLine(), emptyLine()]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setDate(new Date().toISOString().slice(0, 10));
    fetch('/api/accounts?status=Active')
      .then(r => r.json())
      .then(d => setAccounts(d.accounts || []));
    fetch('/api/journal/next-ref')
      .then(r => r.json())
      .then(d => setReference(d.reference || ''));
  }, []);

  const totalDebit = lines.reduce((s, l) => s + (Number(l.debit) || 0), 0);
  const totalCredit = lines.reduce((s, l) => s + (Number(l.credit) || 0), 0);
  const balanced = Math.abs(totalDebit - totalCredit) < 0.01 && totalDebit > 0;

  function setLine(i: number, field: keyof Line, value: string | number) {
    setLines(prev => prev.map((l, idx) => idx === i ? { ...l, [field]: value } : l));
  }

  function selectAccount(i: number, code: string) {
    const acc = accounts.find(a => a.code === code);
    setLines(prev => prev.map((l, idx) =>
      idx === i ? { ...l, accountCode: code, accountName: acc?.name || '' } : l
    ));
  }

  function addLine() { setLines(prev => [...prev, emptyLine()]); }

  function removeLine(i: number) {
    if (lines.length <= 2) return;
    setLines(prev => prev.filter((_, idx) => idx !== i));
  }

  async function handlePost() {
    setError('');
    if (!narration.trim()) { setError('Narration is required'); return; }
    if (!balanced) { setError('Entry is not balanced — debits must equal credits'); return; }
    const hasEmptyAccount = lines.some(l => !l.accountCode);
    if (hasEmptyAccount) { setError('All lines must have an account selected'); return; }

    setSaving(true);
    try {
      const res = await fetch('/api/journal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date, narration,
          lines: lines.map(l => ({
            accountCode: l.accountCode,
            accountName: l.accountName,
            description: l.description,
            debit: Number(l.debit) || 0,
            credit: Number(l.credit) || 0,
          })),
          source: 'manual',
        }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Failed to post'); setSaving(false); return; }
      router.push('/journal');
    } catch { setError('Network error'); }
    setSaving(false);
  }

  return (
    <div style={{ maxWidth: 900 }}>
      {/* Breadcrumb */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20, fontSize: 12, color: 'var(--text-secondary)' }}>
        <Link href="/journal" style={{ color: 'var(--text-secondary)', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4 }}>
          <ArrowLeft size={12} /> Journal Entry
        </Link>
        <span>/</span>
        <span style={{ color: 'var(--text-primary)' }}>New Entry</span>
      </div>

      <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 24 }}>New Journal Entry</h1>

      {/* Meta fields */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 2fr', gap: 16, marginBottom: 24 }}>
        <div>
          <Label>Date *</Label>
          <input type="date" value={date} onChange={e => setDate(e.target.value)} style={inputStyle} />
        </div>
        <div>
          <Label>Reference</Label>
          <input value={reference} onChange={e => setReference(e.target.value)} placeholder="JE-000001" style={{ ...inputStyle, opacity: 0.7 }} readOnly />
        </div>
        <div>
          <Label>Narration *</Label>
          <input value={narration} onChange={e => setNarration(e.target.value)} placeholder="e.g. Purchase inventory from supplier" style={inputStyle} />
        </div>
      </div>

      {/* Lines table */}
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden', marginBottom: 16 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              <th style={th}>#</th>
              <th style={{ ...th, width: 240 }}>Account</th>
              <th style={th}>Description</th>
              <th style={{ ...th, textAlign: 'right' }}>Debit (AED)</th>
              <th style={{ ...th, textAlign: 'right' }}>Credit (AED)</th>
              <th style={{ ...th, width: 40 }}></th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line, i) => (
              <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '10px 14px', fontSize: 12, color: 'var(--text-secondary)', width: 36 }}>{i + 1}</td>
                <td style={{ padding: '8px 10px' }}>
                  <select
                    value={line.accountCode}
                    onChange={e => selectAccount(i, e.target.value)}
                    style={{ ...inputStyle, fontSize: 12 }}
                  >
                    <option value="">— Select Account —</option>
                    {accounts.map(a => (
                      <option key={a.code} value={a.code}>{a.code} — {a.name}</option>
                    ))}
                  </select>
                </td>
                <td style={{ padding: '8px 10px' }}>
                  <input
                    value={line.description}
                    onChange={e => setLine(i, 'description', e.target.value)}
                    placeholder="Description"
                    style={{ ...inputStyle, fontSize: 12 }}
                  />
                </td>
                <td style={{ padding: '8px 10px' }}>
                  <input
                    type="number" min="0" step="0.01"
                    value={line.debit}
                    onChange={e => { setLine(i, 'debit', e.target.value); if (e.target.value) setLine(i, 'credit', ''); }}
                    placeholder="0.00"
                    style={{ ...inputStyle, textAlign: 'right', fontSize: 13 }}
                  />
                </td>
                <td style={{ padding: '8px 10px' }}>
                  <input
                    type="number" min="0" step="0.01"
                    value={line.credit}
                    onChange={e => { setLine(i, 'credit', e.target.value); if (e.target.value) setLine(i, 'debit', ''); }}
                    placeholder="0.00"
                    style={{ ...inputStyle, textAlign: 'right', fontSize: 13 }}
                  />
                </td>
                <td style={{ padding: '8px 10px' }}>
                  <button onClick={() => removeLine(i)} disabled={lines.length <= 2}
                    style={{ background: 'transparent', border: 'none', cursor: lines.length <= 2 ? 'not-allowed' : 'pointer', color: lines.length <= 2 ? 'var(--border)' : '#ef4444', display: 'flex', padding: 4 }}>
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ padding: '10px 14px' }}>
          <button onClick={addLine} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'transparent', border: '1px dashed var(--border)', borderRadius: 7, padding: '7px 14px', fontSize: 12, color: 'var(--accent)', cursor: 'pointer', fontWeight: 500 }}>
            <Plus size={13} /> Add Line
          </button>
        </div>
      </div>

      {/* Totals */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div style={{ display: 'flex', gap: 24, fontSize: 14 }}>
          <span style={{ color: 'var(--text-secondary)' }}>
            Total Debit: <strong style={{ color: 'var(--text-primary)', fontFamily: 'monospace' }}>AED {totalDebit.toFixed(2)}</strong>
          </span>
          <span style={{ color: 'var(--text-secondary)' }}>
            Total Credit: <strong style={{ color: 'var(--text-primary)', fontFamily: 'monospace' }}>AED {totalCredit.toFixed(2)}</strong>
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, color: balanced ? '#22c55e' : totalDebit > 0 ? '#ef4444' : 'var(--text-secondary)' }}>
          {totalDebit > 0 ? (balanced ? <CheckCircle size={15} /> : <XCircle size={15} />) : null}
          {totalDebit > 0 ? (balanced ? 'Balanced' : `Off by AED ${Math.abs(totalDebit - totalCredit).toFixed(2)}`) : 'Enter amounts'}
        </div>
      </div>

      {error && (
        <div style={{ background: '#ef444415', border: '1px solid #ef4444', borderRadius: 8, padding: '10px 14px', fontSize: 13, color: '#ef4444', marginBottom: 16 }}>
          {error}
        </div>
      )}

      {/* Actions */}
      <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
        <Link href="/journal" style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'transparent', color: 'var(--text-secondary)', border: '1px solid var(--border)', borderRadius: 8, padding: '9px 18px', fontSize: 13, fontWeight: 500, textDecoration: 'none' }}>
          Cancel
        </Link>
        <button onClick={handlePost} disabled={saving || !balanced}
          style={{ display: 'flex', alignItems: 'center', gap: 6, background: balanced ? 'var(--accent)' : 'var(--border)', color: '#fff', border: 'none', borderRadius: 8, padding: '9px 20px', fontSize: 13, fontWeight: 600, cursor: saving || !balanced ? 'not-allowed' : 'pointer', opacity: saving ? 0.7 : 1 }}>
          <CheckCircle size={14} />
          {saving ? 'Posting...' : 'Post Entry'}
        </button>
      </div>
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>{children}</div>;
}

const inputStyle: React.CSSProperties = {
  width: '100%', background: 'var(--bg-secondary)', border: '1px solid var(--border)',
  borderRadius: 7, padding: '8px 10px', fontSize: 13, color: 'var(--text-primary)', outline: 'none',
};

const th: React.CSSProperties = {
  padding: '10px 14px', textAlign: 'left', fontSize: 11, fontWeight: 600,
  color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em',
};
