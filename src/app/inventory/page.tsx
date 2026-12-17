'use client';

import { useEffect, useState, useCallback } from 'react';
import { RefreshCw, Search, Edit2, Check, X, Package, AlertTriangle, DollarSign } from 'lucide-react';

interface InventoryItem {
  _id: string; title: string; sku: string; price: number;
  costPrice: number; quantity: number; shopifyVariantId: string; lastSyncedAt: string;
}

function fmt(n: number) { return `AED ${n.toLocaleString('en-AE', { minimumFractionDigits: 2 })}`; }
function fmtDate(d: string) { return new Date(d).toLocaleDateString('en-AE', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }

export default function InventoryPage() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [search, setSearch] = useState('');
  const [stats, setStats] = useState({ totalItems: 0, totalValue: 0, lowStock: 0 });
  const [editing, setEditing] = useState<string | null>(null);
  const [editQty, setEditQty] = useState('');
  const [editCost, setEditCost] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [syncResult, setSyncResult] = useState('');

  const fetchInventory = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    const res = await fetch(`/api/inventory?${params}`);
    const data = await res.json();
    setItems(data.items || []);
    setStats({ totalItems: data.totalItems || 0, totalValue: data.totalValue || 0, lowStock: data.lowStock || 0 });
    setLoading(false);
  }, [search]);

  useEffect(() => { fetchInventory(); }, [fetchInventory]);

  async function syncFromShopify() {
    setSyncing(true);
    setSyncResult('');
    try {
      const res = await fetch('/api/inventory/sync', { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        setSyncResult(`✓ Synced ${data.synced} variants from ${data.products} products`);
        fetchInventory();
      } else {
        setSyncResult(`✗ ${data.error}`);
      }
    } catch { setSyncResult('✗ Network error'); }
    setSyncing(false);
  }

  function startEdit(item: InventoryItem) {
    setEditing(item._id);
    setEditQty(String(item.quantity));
    setEditCost(String(item.costPrice || ''));
  }

  async function saveEdit(item: InventoryItem) {
    setSavingId(item._id);
    const res = await fetch(`/api/inventory/${item._id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        quantity: parseInt(editQty),
        costPrice: parseFloat(editCost) || 0,
      }),
    });
    if (res.ok) { setEditing(null); fetchInventory(); }
    setSavingId(null);
  }

  const stockColor = (qty: number) => qty === 0 ? '#ef4444' : qty <= 5 ? '#f59e0b' : '#22c55e';

  return (
    <div style={{ maxWidth: 1100 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4 }}>ERP / Inventory</div>
          <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>Inventory</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 4, marginBottom: 0 }}>
            Synced with Shopify — changes here push to Shopify automatically
          </p>
        </div>
        <button onClick={syncFromShopify} disabled={syncing} style={{ ...btnPrimary, opacity: syncing ? 0.7 : 1 }}>
          <RefreshCw size={14} style={{ animation: syncing ? 'spin 1s linear infinite' : 'none' }} />
          {syncing ? 'Syncing...' : 'Sync from Shopify'}
        </button>
      </div>

      {syncResult && (
        <div style={{ background: syncResult.startsWith('✓') ? '#22c55e15' : '#ef444415', border: `1px solid ${syncResult.startsWith('✓') ? '#22c55e40' : '#ef444440'}`, borderRadius: 8, padding: '10px 16px', fontSize: 13, color: syncResult.startsWith('✓') ? '#22c55e' : '#ef4444', marginBottom: 20 }}>
          {syncResult}
        </div>
      )}

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14, marginBottom: 24 }}>
        {[
          { label: 'Total SKUs', value: stats.totalItems, icon: <Package size={18} />, color: '#6c63ff' },
          { label: 'Inventory Value', value: fmt(stats.totalValue), icon: <DollarSign size={18} />, color: '#22c55e' },
          { label: 'Low / Out of Stock', value: stats.lowStock, icon: <AlertTriangle size={18} />, color: stats.lowStock > 0 ? '#ef4444' : '#22c55e' },
        ].map(c => (
          <div key={c.label} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 6 }}>{c.label}</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: c.color }}>{c.value}</div>
            </div>
            <div style={{ color: c.color, opacity: 0.6 }}>{c.icon}</div>
          </div>
        ))}
      </div>

      {/* Search */}
      <div style={{ position: 'relative', marginBottom: 16, maxWidth: 340 }}>
        <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search product or SKU..."
          style={{ ...inputStyle, paddingLeft: 32, width: '100%' }} />
      </div>

      {/* Table */}
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border)' }}>
              {['Product', 'SKU', 'Price (AED)', 'Cost (AED)', 'Stock', 'Stock Value', 'Last Synced', ''].map(h => (
                <th key={h} style={th}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} style={emptyCell}>Loading...</td></tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ ...emptyCell, padding: 56 }}>
                  <div style={{ fontSize: 32, marginBottom: 12 }}>📦</div>
                  <div style={{ fontWeight: 600, marginBottom: 6 }}>No inventory yet</div>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 20 }}>Click "Sync from Shopify" to import your products</div>
                  <button onClick={syncFromShopify} style={btnPrimary}><RefreshCw size={14} /> Sync from Shopify</button>
                </td>
              </tr>
            ) : items.map((item, i) => {
              const isEditing = editing === item._id;
              const stockValue = item.price * item.quantity;
              return (
                <tr key={item._id}
                  style={{ borderBottom: i < items.length - 1 ? '1px solid var(--border)' : 'none', background: item.quantity === 0 ? '#ef444408' : 'transparent' }}
                  onMouseEnter={e => { if (!isEditing) e.currentTarget.style.background = 'var(--bg-hover)'; }}
                  onMouseLeave={e => { if (!isEditing) e.currentTarget.style.background = item.quantity === 0 ? '#ef444408' : 'transparent'; }}
                >
                  <td style={td}>
                    <div style={{ fontSize: 13, fontWeight: 500, maxWidth: 220 }}>{item.title}</div>
                  </td>
                  <td style={td}><span style={{ fontFamily: 'monospace', fontSize: 12, color: 'var(--text-secondary)' }}>{item.sku || '—'}</span></td>
                  <td style={td}><span style={{ fontFamily: 'monospace', fontSize: 13 }}>{item.price.toFixed(2)}</span></td>
                  <td style={td}>
                    {isEditing ? (
                      <input type="number" min="0" step="0.01" value={editCost}
                        onChange={e => setEditCost(e.target.value)}
                        style={{ ...inputStyle, width: 90, padding: '5px 8px', fontSize: 12 }} />
                    ) : (
                      <span style={{ fontFamily: 'monospace', fontSize: 13, color: 'var(--text-secondary)' }}>
                        {item.costPrice ? item.costPrice.toFixed(2) : '—'}
                      </span>
                    )}
                  </td>
                  <td style={td}>
                    {isEditing ? (
                      <input type="number" min="0" value={editQty}
                        onChange={e => setEditQty(e.target.value)}
                        style={{ ...inputStyle, width: 80, padding: '5px 8px', fontSize: 12 }} />
                    ) : (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 14, fontWeight: 700, color: stockColor(item.quantity), fontFamily: 'monospace' }}>
                          {item.quantity}
                        </span>
                        {item.quantity === 0 && <span style={{ fontSize: 10, fontWeight: 600, color: '#ef4444', background: '#ef444420', padding: '2px 6px', borderRadius: 4 }}>OUT</span>}
                        {item.quantity > 0 && item.quantity <= 5 && <span style={{ fontSize: 10, fontWeight: 600, color: '#f59e0b', background: '#f59e0b20', padding: '2px 6px', borderRadius: 4 }}>LOW</span>}
                      </div>
                    )}
                  </td>
                  <td style={td}><span style={{ fontFamily: 'monospace', fontSize: 13, color: 'var(--text-secondary)' }}>{stockValue.toFixed(2)}</span></td>
                  <td style={td}><span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{fmtDate(item.lastSyncedAt)}</span></td>
                  <td style={td}>
                    {isEditing ? (
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button onClick={() => saveEdit(item)} disabled={savingId === item._id}
                          style={{ background: '#22c55e20', border: '1px solid #22c55e40', borderRadius: 6, padding: '5px 8px', cursor: 'pointer', color: '#22c55e', display: 'flex' }}>
                          <Check size={14} />
                        </button>
                        <button onClick={() => setEditing(null)}
                          style={{ background: '#ef444415', border: '1px solid #ef444430', borderRadius: 6, padding: '5px 8px', cursor: 'pointer', color: '#ef4444', display: 'flex' }}>
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <button onClick={() => startEdit(item)}
                        style={{ background: 'transparent', border: '1px solid var(--border)', borderRadius: 6, padding: '5px 8px', cursor: 'pointer', color: 'var(--text-secondary)', display: 'flex' }}
                        title="Edit quantity / cost">
                        <Edit2 size={14} />
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div style={{ marginTop: 14, fontSize: 12, color: 'var(--text-secondary)' }}>
        💡 Editing quantity here pushes the update directly to Shopify. Shopify orders automatically reduce stock via webhook.
      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}

const inputStyle: React.CSSProperties = { width: '100%', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 7, padding: '8px 10px', fontSize: 13, color: 'var(--text-primary)', outline: 'none' };
const btnPrimary: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 6, background: 'var(--accent)', color: '#fff', border: 'none', borderRadius: 8, padding: '9px 16px', fontSize: 13, fontWeight: 600, cursor: 'pointer' };
const th: React.CSSProperties = { padding: '11px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em' };
const td: React.CSSProperties = { padding: '12px 16px', verticalAlign: 'middle' };
const emptyCell: React.CSSProperties = { padding: 32, textAlign: 'center', color: 'var(--text-secondary)', fontSize: 13 };
