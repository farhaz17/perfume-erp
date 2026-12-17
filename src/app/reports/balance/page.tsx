'use client';

import { useEffect, useState, useCallback } from 'react';
import { Download } from 'lucide-react';

interface BSRow { code: string; name: string; balance: number; }
interface BSData {
  fixedAssets: BSRow[]; currentAssets: BSRow[];
  currentLiabilities: BSRow[]; equity: BSRow[];
  totalFixedAssets: number; totalCurrentAssets: number; totalAssets: number;
  totalLiabilities: number; totalEquity: number; totalLiabilitiesEquity: number;
  netProfit: number; isBalanced: boolean;
}

function fmt(n: number) { return n.toLocaleString('en-AE', { minimumFractionDigits: 2 }); }

export default function BalanceSheetPage() {
  const [data, setData] = useState<BSData | null>(null);
  const [loading, setLoading] = useState(true);
  const [asOf, setAsOf] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (asOf) params.set('asOf', asOf);
    const res = await fetch(`/api/reports/balance?${params}`);
    setData(await res.json());
    setLoading(false);
  }, [asOf]);

  useEffect(() => { fetchData(); }, [fetchData]);

  function exportCSV() {
    if (!data) return;
    const lines = [
      'Section,Account,Amount (AED)',
      'Fixed Assets,,',
      ...data.fixedAssets.map(r => `,"${r.name}",${r.balance.toFixed(2)}`),
      `,Total Fixed Assets,${data.totalFixedAssets.toFixed(2)}`,
      'Current Assets,,',
      ...data.currentAssets.map(r => `,"${r.name}",${r.balance.toFixed(2)}`),
      `,Total Current Assets,${data.totalCurrentAssets.toFixed(2)}`,
      `,Total Assets,${data.totalAssets.toFixed(2)}`,
      'Liabilities,,',
      ...data.currentLiabilities.map(r => `,"${r.name}",${r.balance.toFixed(2)}`),
      `,Total Liabilities,${data.totalLiabilities.toFixed(2)}`,
      'Equity,,',
      ...data.equity.map(r => `,"${r.name}",${r.balance.toFixed(2)}`),
      `,"Net Profit (YTD)",${data.netProfit.toFixed(2)}`,
      `,Total Equity,${data.totalEquity.toFixed(2)}`,
      `,Total Liabilities & Equity,${data.totalLiabilitiesEquity.toFixed(2)}`,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `balance-sheet-${asOf || 'all'}.csv`;
    a.click();
  }

  return (
    <div style={{ maxWidth: 1000 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4 }}>ERP / Reports</div>
          <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>Balance Sheet</h1>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4, marginBottom: 0 }}>
            {asOf ? `As of ${new Date(asOf).toLocaleDateString('en-AE', { day: '2-digit', month: 'short', year: 'numeric' })}` : 'All time'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <input type="date" value={asOf} onChange={e => setAsOf(e.target.value)} style={inputStyle} />
          <button onClick={exportCSV} style={btnOutline}><Download size={14} /> Export</button>
        </div>
      </div>

      {loading ? (
        <div style={{ padding: 48, textAlign: 'center', color: 'var(--text-secondary)' }}>Loading...</div>
      ) : !data ? null : (
        <>
          {/* Balanced check */}
          <div style={{ marginBottom: 20, padding: '10px 16px', background: data.isBalanced ? '#22c55e15' : '#ef444415', border: `1px solid ${data.isBalanced ? '#22c55e40' : '#ef444440'}`, borderRadius: 8, fontSize: 13, fontWeight: 600, color: data.isBalanced ? '#22c55e' : '#ef4444' }}>
            {data.isBalanced ? '✓ Balanced — Assets = Liabilities + Equity' : `⚠ Not balanced — Difference: AED ${Math.abs(data.totalAssets - data.totalLiabilitiesEquity).toFixed(2)}`}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
            {/* ASSETS */}
            <div>
              <ColHeader label="Assets" />

              <GroupHeader label="Fixed Assets" />
              {data.fixedAssets.map(r => <BSRowItem key={r.code} {...r} />)}
              <GroupTotal label="Total Fixed Assets" amount={data.totalFixedAssets} />

              <div style={{ height: 16 }} />

              <GroupHeader label="Other Assets" />
              {data.currentAssets.map(r => <BSRowItem key={r.code} {...r} />)}
              <GroupTotal label="Total Other Assets" amount={data.totalCurrentAssets} />

              <div style={{ height: 16 }} />

              <div style={{ background: '#3b82f618', border: '2px solid #3b82f640', borderRadius: 10, padding: '14px 18px', display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 15, fontWeight: 800, color: '#3b82f6' }}>Total Assets</span>
                <span style={{ fontFamily: 'monospace', fontSize: 16, fontWeight: 800, color: '#3b82f6' }}>AED {fmt(data.totalAssets)}</span>
              </div>
            </div>

            {/* LIABILITIES & EQUITY */}
            <div>
              <ColHeader label="Liabilities & Equity" />

              <GroupHeader label="Liabilities" />
              {data.currentLiabilities.length === 0
                ? <div style={{ padding: '10px 14px', fontSize: 12, color: 'var(--text-secondary)' }}>No liabilities recorded</div>
                : data.currentLiabilities.map(r => <BSRowItem key={r.code} {...r} />)
              }
              <GroupTotal label="Total Liabilities" amount={data.totalLiabilities} color="#f59e0b" />

              <div style={{ height: 16 }} />

              <GroupHeader label="Capital (Partners)" />
              {data.equity.map(r => <BSRowItem key={r.code} {...r} />)}
              <BSRowItem code="YTD" name="Net Profit (YTD)" balance={data.netProfit} isProfit />
              <GroupTotal label="Total Equity" amount={data.totalEquity} color="#8b5cf6" />

              <div style={{ height: 16 }} />

              <div style={{ background: '#8b5cf618', border: '2px solid #8b5cf640', borderRadius: 10, padding: '14px 18px', display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 15, fontWeight: 800, color: '#8b5cf6' }}>Total Liabilities & Equity</span>
                <span style={{ fontFamily: 'monospace', fontSize: 16, fontWeight: 800, color: '#8b5cf6' }}>AED {fmt(data.totalLiabilitiesEquity)}</span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function ColHeader({ label }: { label: string }) {
  return <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 12, color: 'var(--text-primary)', borderBottom: '2px solid var(--border)', paddingBottom: 8 }}>{label}</div>;
}
function GroupHeader({ label }: { label: string }) {
  return <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6, marginTop: 4 }}>{label}</div>;
}
function BSRowItem({ code, name, balance, isProfit }: { code: string; name: string; balance: number; isProfit?: boolean }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 7, marginBottom: 3 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        {code !== 'YTD' && <span style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--accent)' }}>{code}</span>}
        <span style={{ fontSize: 12, color: isProfit ? '#22c55e' : 'var(--text-secondary)' }}>{name}</span>
      </div>
      <span style={{ fontFamily: 'monospace', fontSize: 13, fontWeight: 500, color: isProfit ? '#22c55e' : 'var(--text-primary)' }}>
        {balance.toLocaleString('en-AE', { minimumFractionDigits: 2 })}
      </span>
    </div>
  );
}
function GroupTotal({ label, amount, color = '#22c55e' }: { label: string; amount: number; color?: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 12px', background: color + '12', border: `1px solid ${color}30`, borderRadius: 7, marginTop: 4 }}>
      <span style={{ fontSize: 12, fontWeight: 700, color }}>{label}</span>
      <span style={{ fontFamily: 'monospace', fontSize: 13, fontWeight: 700, color }}>AED {amount.toLocaleString('en-AE', { minimumFractionDigits: 2 })}</span>
    </div>
  );
}

const inputStyle: React.CSSProperties = { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 12px', fontSize: 13, color: 'var(--text-primary)', outline: 'none' };
const btnOutline: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 6, background: 'transparent', color: 'var(--text-secondary)', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 14px', fontSize: 13, cursor: 'pointer' };
