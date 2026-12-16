'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  BookOpen,
  FileText,
  Receipt,
  Users,
  TrendingUp,
  Scale,
  BarChart3,
  PieChart,
  Package,
} from 'lucide-react';

const nav = [
  { label: 'Dashboard', href: '/', icon: LayoutDashboard },
  {
    section: 'ERP / Accounting',
    items: [
      { label: 'Accounts',      href: '/accounts',      icon: BookOpen },
      { label: 'Journal Entry', href: '/journal',       icon: FileText },
      { label: 'Expenses',      href: '/expenses',      icon: Receipt },
      { label: 'Partners',      href: '/partners',      icon: Users },
      { label: 'Inventory',     href: '/inventory',     icon: Package },
    ],
  },
  {
    section: 'Reports',
    items: [
      { label: 'Profit & Loss',      href: '/reports/pl',       icon: TrendingUp },
      { label: 'Balance Sheet',      href: '/reports/balance',  icon: Scale },
      { label: 'Trial Balance',      href: '/reports/trial',    icon: BarChart3 },
      { label: 'Expense Breakdown',  href: '/reports/expenses', icon: PieChart },
    ],
  },
];

export default function Sidebar() {
  const pathname = usePathname();

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href);

  return (
    <aside
      style={{
        width: 220,
        minHeight: '100vh',
        background: 'var(--bg-secondary)',
        borderRight: '1px solid var(--border)',
        display: 'flex',
        flexDirection: 'column',
        padding: '0',
        flexShrink: 0,
      }}
    >
      {/* Logo */}
      <div
        style={{
          padding: '20px 16px',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <div
          style={{
            width: 32,
            height: 32,
            background: 'var(--accent)',
            borderRadius: 8,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 16,
            fontWeight: 700,
            color: '#fff',
          }}
        >
          LP
        </div>
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
            La Perfume ERP
          </div>
          <div style={{ fontSize: 10, color: 'var(--text-secondary)' }}>
            Accounting System
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '12px 8px', overflowY: 'auto' }}>
        {/* Dashboard */}
        <Link
          href="/"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '8px 10px',
            borderRadius: 8,
            marginBottom: 2,
            textDecoration: 'none',
            fontSize: 13,
            fontWeight: 500,
            background: isActive('/') ? 'var(--accent)' : 'transparent',
            color: isActive('/') ? '#fff' : 'var(--text-secondary)',
            transition: 'all 0.15s',
          }}
        >
          <LayoutDashboard size={16} />
          Dashboard
        </Link>

        {/* Sections */}
        {nav.slice(1).map((group) => {
          if (!('section' in group)) return null;
          return (
            <div key={group.section} style={{ marginTop: 20 }}>
              <div
                style={{
                  fontSize: 10,
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  padding: '0 10px',
                  marginBottom: 6,
                }}
              >
                {group.section}
              </div>
              {group.items?.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '8px 10px',
                      borderRadius: 8,
                      marginBottom: 2,
                      textDecoration: 'none',
                      fontSize: 13,
                      fontWeight: 500,
                      background: active ? 'var(--accent)' : 'transparent',
                      color: active ? '#fff' : 'var(--text-secondary)',
                      transition: 'all 0.15s',
                    }}
                  >
                    <Icon size={16} />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* Footer */}
      <div
        style={{
          padding: '12px 16px',
          borderTop: '1px solid var(--border)',
          fontSize: 11,
          color: 'var(--text-secondary)',
        }}
      >
        v1.0.0 · AED
      </div>
    </aside>
  );
}
