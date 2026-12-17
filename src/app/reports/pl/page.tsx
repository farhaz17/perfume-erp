'use client';

import { useEffect, useState, useCallback } from 'react';
import { Download } from 'lucide-react';

interface PLRow { code: string; name: string; amount: number; }
interface PLData {
  revenue: PLRow[]; salesAdj: PLRow[]; cogs: PLRow[]; expenses: PLRow[];
  totalRevenue: number; totalSalesAdj: number; netRevenue: number;
  totalCOGS: number; grossProfit: number; grossMargin: number;
  totalExpenses: number; netProfit: number; netMargin: number;
}

function fmt(n: number) { return n.toLocaleString('en-AE', { minimumFractionDigits: 2 }); }

export default function PLPage() {
  const [data, setData] = useState<PLData | null>(null);
  const [loading, setLoading] = useState(true);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    const res = await fetch(`/api/reports/pl?${params}`);
    setData(await res.json());
    setLoading(false);
  }, [from, to]);

  useEffect(() => { fetchData(); }, [fetchData]);

  function exportCSV() {
    if (!data) return;
    const lines = [
      'Section,Account,Amount (AED)',
      ...data.revenue.map(r => `Revenue,"${r.name}",${r.amount.toFixed(2)}`),
      `Revenue,Total Revenue,${data.totalRevenue.toFixed(2)}`,
      ...data.cogs.map(r => `COGS,"${r.name}",${r.amount.toFixed(2)}`),
      `COGS,Total COGS,${data.totalCOGS.toFixed(2)}`,
      `,,Gross Profit,${data.grossProfit.toFixed(2)}`,
      ...data.expenses.map(r => `Expenses,"${r.name}",${r.amount.toFixed(2)}`),
      `Expenses,Total Expenses,${data.totalExpenses.toFixed(2)}`,
      `,,Net Profit,${data.netProfit.toFixed(2)}`,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `pl-statement.csv`;
    a.click();
  }

  const periodLabel = from && to
    ? `${new Date(from).toLocaleDateString('en-AE', { day: '2-digit', month: 'short', year: 'numeric' })} – ${new Date(to).toLocaleDateString('en-AE', { day: '2-digit', month: 'short', year: 'numeric' })}`
    : 'All time';

  return (
    <div style={{ maxWidth: 820 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4 }}>ERP / Reports</div>
          <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>Profit & Loss Statement</h1>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4, marginBottom: 0 }}>For the period {periodLabel}</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <input type="date" value={from} onChange={e => setFrom(e.target.value)} style={inputStyle} />
          <span style={{ color: 'var(--text-secondary)', fontSize: 12 }}>to</span>
          <input type="date" value={to} onChange={e => setTo(e.target.value)} style={inputStyle} />
          <button onClick={exportCSV} style={btnOutline}><Download size={14} /> Export</button>
        </div>
      </div>

      {loading ? (
        <div style={{ padding: 48, textAlign: 'center', color: 'var(--text-secondary)' }}>Loading...</div>
      ) : !data ? null : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>

          {/* Revenue */}
          <Section label="Revenue" color="#22c55e" dot />
          {data.revenue.map(r => <Row key={r.code} code={r.code} name={r.name} amount={r.amount} />)}
          {data.salesAdj.length > 0 && data.salesAdj.map(r => <Row key={r.code} code={r.code} name={r.name} amount={-r.amount} indent />)}
          <SubtotalRow label="Total Revenue" amount={data.netRevenue} color="#22c55e" />

          <Spacer />

          {/* COGS */}
          <Section label="Cost of Goods Sold" color="#f59e0b" dot />
          {data.cogs.map(r => <Row key={r.code} code={r.code} name={r.name} amount={-r.amount} />)}
          <SubtotalRow label="Total COGS" amount={-data.totalCOGS} color="#f59e0b" />

          <Spacer />

          {/* Gross Profit */}
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 15, fontWeight: 700 }}>Gross Profit</span>
            <div style={{ textAlign: 'right' }}>
              <span style={{ fontSize: 16, fontWeight: 700, fontFamily: 'monospace', color: data.grossProfit >= 0 ? '#22c55e' : '#ef4444' }}>
                AED {fmt(data.grossProfit)}
              </span>
              <span style={{ fontSize: 11, color: 'var(--text-secondary)', marginLeft: 10 }}>
                Margin: {data.grossMargin.toFixed(1)}%
              </span>
            </div>
          </div>

          <Spacer />

          {/* Expenses */}
          <Section label="Operating Expenses" color="#ef4444" dot />
          {data.expenses.map(r => <Row key={r.code} code={r.code} name={r.name} amount={-r.amount} />)}
          <SubtotalRow label="Total Expenses" amount={-data.totalExpenses} color="#ef4444" />

          <Spacer />

          {/* Net Profit */}
          <div style={{ background: data.netProfit >= 0 ? '#22c55e18' : '#ef444418', border: `2px solid ${data.netProfit >= 0 ? '#22c55e50' : '#ef444450'}`, borderRadius: 12, padding: '18px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: 16, fontWeight: 800 }}>Net Profit</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>Net Margin: {data.netMargin.toFixed(1)}%</div>
            </div>
            <span style={{ fontSize: 22, fontWeight: 800, fontFamily: 'monospace', color: data.netProfit >= 0 ? '#22c55e' : '#ef4444' }}>
              AED {fmt(data.netProfit)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

function Section({ label, color, dot }: { label: string; color: string; dot?: boolean }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 4px 4px' }}>
      {dot && <div style={{ width: 8, height: 8, borderRadius: '50%', background: color, flexShrink: 0 }} />}
      <span style={{ fontSize: 13, fontWeight: 700, color }}>{label}</span>
    </div>
  );
}

function Row({ code, name, amount, indent }: { code: string; name: string; amount: number; indent?: boolean }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 16px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, marginBottom: 2 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {indent && <span style={{ color: 'var(--text-secondary)', fontSize: 11 }}>↳</span>}
        <span style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--accent)' }}>{code}</span>
        <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{name}</span>
      </div>
      <span style={{ fontFamily: 'monospace', fontSize: 13, fontWeight: 500, color: amount >= 0 ? 'var(--text-primary)' : '#ef4444' }}>
        {amount >= 0 ? '' : '('}AED {Math.abs(amount).toLocaleString('en-AE', { minimumFractionDigits: 2 })}{amount < 0 ? ')' : ''}
      </span>
    </div>
  );
}

function SubtotalRow({ label, amount, color }: { label: string; amount: number; color: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 16px', background: color + '12', border: `1px solid ${color}30`, borderRadius: 8, marginTop: 2 }}>
      <span style={{ fontSize: 13, fontWeight: 700, color }}>{label}</span>
      <span style={{ fontFamily: 'monospace', fontSize: 14, fontWeight: 700, color: amount >= 0 ? color : '#ef4444' }}>
        {amount < 0 ? '(' : ''}AED {Math.abs(amount).toLocaleString('en-AE', { minimumFractionDigits: 2 })}{amount < 0 ? ')' : ''}
      </span>
    </div>
  );
}

function Spacer() { return <div style={{ height: 12 }} />; }

const inputStyle: React.CSSProperties = { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 12px', fontSize: 13, color: 'var(--text-primary)', outline: 'none' };
const btnOutline: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 6, background: 'transparent', color: 'var(--text-secondary)', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 14px', fontSize: 13, cursor: 'pointer' };
