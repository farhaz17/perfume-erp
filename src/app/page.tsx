'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import { TrendingUp, TrendingDown, DollarSign, Scale, ArrowRight } from 'lucide-react';

interface PLData {
  totalRevenue: number; netRevenue: number; grossProfit: number;
  grossMargin: number; totalExpenses: number; netProfit: number; netMargin: number;
}
interface ExpenseData {
  byCategory: { _id: string; total: number }[];
  monthly: { label: string; total: number }[];
  grandTotal: number;
}
interface BalanceData {
  totalAssets: number; totalEquity: number; totalLiabilities: number;
}

function fmt(n: number) {
  return 'AED ' + Math.abs(n).toLocaleString('en-AE', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

const PIE_COLORS = ['#6c63ff', '#22c55e', '#f59e0b', '#ef4444', '#06b6d4', '#a855f7', '#ec4899'];

export default function DashboardPage() {
  const [pl, setPl] = useState<PLData | null>(null);
  const [exp, setExp] = useState<ExpenseData | null>(null);
  const [bal, setBal] = useState<BalanceData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch('/api/reports/pl').then(r => r.json()),
      fetch('/api/reports/expenses').then(r => r.json()),
      fetch('/api/reports/balance').then(r => r.json()),
    ]).then(([plData, expData, balData]) => {
      setPl(plData);
      setExp(expData);
      setBal(balData);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300, color: 'var(--text-secondary)', fontSize: 14 }}>
        Loading dashboard...
      </div>
    );
  }

  const kpis = [
    {
      label: 'Net Revenue',
      value: fmt(pl?.netRevenue ?? 0),
      sub: `Gross: ${fmt(pl?.totalRevenue ?? 0)}`,
      color: '#22c55e',
      icon: DollarSign,
      positive: (pl?.netRevenue ?? 0) >= 0,
    },
    {
      label: 'Gross Profit',
      value: fmt(pl?.grossProfit ?? 0),
      sub: `Margin: ${(pl?.grossMargin ?? 0).toFixed(1)}%`,
      color: '#6c63ff',
      icon: TrendingUp,
      positive: (pl?.grossProfit ?? 0) >= 0,
    },
    {
      label: 'Total Expenses',
      value: fmt(pl?.totalExpenses ?? 0),
      sub: `${exp?.byCategory?.length ?? 0} categories`,
      color: '#ef4444',
      icon: TrendingDown,
      positive: false,
    },
    {
      label: 'Net Profit',
      value: fmt(pl?.netProfit ?? 0),
      sub: `Margin: ${(pl?.netMargin ?? 0).toFixed(1)}%`,
      color: (pl?.netProfit ?? 0) >= 0 ? '#22c55e' : '#ef4444',
      icon: Scale,
      positive: (pl?.netProfit ?? 0) >= 0,
    },
  ];

  const monthlyData = (exp?.monthly ?? []).slice(-8);
  const categoryData = (exp?.byCategory ?? []).slice(0, 7).map(c => ({
    name: c._id || 'Other',
    value: c.total,
  }));

  return (
    <div style={{ maxWidth: 1100 }}>
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>ERP Dashboard</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 4, marginBottom: 0 }}>
          Business &amp; accounting overview · All time
        </p>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 28 }}>
        {kpis.map(k => {
          const Icon = k.icon;
          return (
            <div key={k.label} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: '18px 20px', position: 'relative', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', top: 14, right: 14, opacity: 0.15 }}>
                <Icon size={36} color={k.color} />
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>
                {k.label}
              </div>
              <div style={{ fontSize: 20, fontWeight: 800, fontFamily: 'monospace', color: k.color, marginBottom: 4 }}>
                {k.value}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{k.sub}</div>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 28 }}>

        {/* Monthly Expenses Bar Chart */}
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: '20px 20px 12px' }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 4 }}>Monthly Expenses</div>
          <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 16 }}>Last {monthlyData.length} months</div>
          {monthlyData.length === 0 ? (
            <div style={{ height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', fontSize: 13 }}>No data</div>
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={monthlyData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#8888aa' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#8888aa' }} axisLine={false} tickLine={false} tickFormatter={v => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v} />
                <Tooltip
                  contentStyle={{ background: '#1a1a2e', border: '1px solid #2a2a45', borderRadius: 8, fontSize: 12 }}
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  formatter={(v: any) => [`AED ${(Number(v) || 0).toLocaleString('en-AE', { minimumFractionDigits: 2 })}`, 'Expenses']}
                  labelStyle={{ color: '#f0f0ff', fontWeight: 600 }}
                />
                <Bar dataKey="total" fill="#6c63ff" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Expense by Category Pie */}
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: '20px 20px 12px' }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 4 }}>Expenses by Category</div>
          <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 16 }}>
            Total: AED {(exp?.grandTotal ?? 0).toLocaleString('en-AE', { minimumFractionDigits: 2 })}
          </div>
          {categoryData.length === 0 ? (
            <div style={{ height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', fontSize: 13 }}>No data</div>
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={categoryData} cx="50%" cy="50%" innerRadius={45} outerRadius={72} dataKey="value" paddingAngle={3}>
                  {categoryData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ background: '#1a1a2e', border: '1px solid #2a2a45', borderRadius: 8, fontSize: 12 }}
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  formatter={(v: any) => [`AED ${(Number(v) || 0).toLocaleString('en-AE', { minimumFractionDigits: 2 })}`, '']}
                />
                <Legend iconSize={8} iconType="circle" wrapperStyle={{ fontSize: 11, color: '#8888aa' }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* P&L Summary + Balance Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 28 }}>

        {/* P&L summary */}
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: '20px 20px' }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 16 }}>P&amp;L Summary</div>
          {[
            { label: 'Total Revenue', value: pl?.totalRevenue ?? 0, color: '#22c55e' },
            { label: 'Cost of Goods Sold', value: -(pl?.netRevenue !== undefined ? pl.totalRevenue - pl.netRevenue : 0), color: '#f59e0b' },
            { label: 'Gross Profit', value: pl?.grossProfit ?? 0, color: '#6c63ff', bold: true },
            { label: 'Operating Expenses', value: -(pl?.totalExpenses ?? 0), color: '#ef4444' },
            { label: 'Net Profit', value: pl?.netProfit ?? 0, color: (pl?.netProfit ?? 0) >= 0 ? '#22c55e' : '#ef4444', bold: true, highlight: true },
          ].map(row => (
            <div key={row.label} style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '9px 12px', marginBottom: 2,
              background: row.highlight ? row.color + '12' : 'transparent',
              border: row.highlight ? `1px solid ${row.color}30` : '1px solid transparent',
              borderRadius: 8,
            }}>
              <span style={{ fontSize: 13, color: row.bold ? 'var(--text-primary)' : 'var(--text-secondary)', fontWeight: row.bold ? 700 : 400 }}>
                {row.label}
              </span>
              <span style={{ fontFamily: 'monospace', fontSize: 13, fontWeight: row.bold ? 700 : 500, color: row.color }}>
                {row.value >= 0 ? '' : '('}AED {Math.abs(row.value).toLocaleString('en-AE', { minimumFractionDigits: 2 })}{row.value < 0 ? ')' : ''}
              </span>
            </div>
          ))}
        </div>

        {/* Balance Sheet snapshot */}
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: '20px 20px' }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 16 }}>Balance Sheet Snapshot</div>
          {[
            { label: 'Total Assets', value: bal?.totalAssets ?? 0, color: '#22c55e', bold: true },
            { label: 'Total Liabilities', value: bal?.totalLiabilities ?? 0, color: '#ef4444' },
            { label: 'Total Equity', value: bal?.totalEquity ?? 0, color: '#6c63ff' },
            { label: 'Liabilities + Equity', value: (bal?.totalLiabilities ?? 0) + (bal?.totalEquity ?? 0), color: '#22c55e', bold: true, highlight: true },
          ].map(row => (
            <div key={row.label} style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '9px 12px', marginBottom: 2,
              background: row.highlight ? '#22c55e12' : 'transparent',
              border: row.highlight ? '1px solid #22c55e30' : '1px solid transparent',
              borderRadius: 8,
            }}>
              <span style={{ fontSize: 13, color: row.bold ? 'var(--text-primary)' : 'var(--text-secondary)', fontWeight: row.bold ? 700 : 400 }}>
                {row.label}
              </span>
              <span style={{ fontFamily: 'monospace', fontSize: 13, fontWeight: row.bold ? 700 : 500, color: row.color }}>
                AED {Math.abs(row.value).toLocaleString('en-AE', { minimumFractionDigits: 2 })}
              </span>
            </div>
          ))}
          <div style={{ marginTop: 16, padding: '10px 12px', borderRadius: 8, background: 'var(--bg-hover)', fontSize: 12, color: 'var(--text-secondary)', textAlign: 'center' }}>
            Net Profit (included in Equity): AED {Math.abs(pl?.netProfit ?? 0).toLocaleString('en-AE', { minimumFractionDigits: 2 })}
          </div>
        </div>
      </div>

      {/* Quick Links */}
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: '18px 20px' }}>
        <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 14 }}>Quick Links</div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {[
            { label: 'Profit & Loss', href: '/reports/pl' },
            { label: 'Balance Sheet', href: '/reports/balance' },
            { label: 'Trial Balance', href: '/reports/trial' },
            { label: 'Expense Breakdown', href: '/reports/expenses' },
            { label: 'Journal Entry', href: '/journal/new' },
            { label: 'Add Expense', href: '/expenses' },
            { label: 'Inventory', href: '/inventory' },
            { label: 'Partners', href: '/partners' },
          ].map(l => (
            <Link key={l.href} href={l.href} style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '8px 14px', background: 'var(--bg-hover)',
              border: '1px solid var(--border)', borderRadius: 8,
              fontSize: 12, color: 'var(--text-secondary)',
              textDecoration: 'none', fontWeight: 500,
              transition: 'all 0.15s',
            }}>
              {l.label} <ArrowRight size={12} />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
