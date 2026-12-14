import { useCallback, useEffect, useRef, useState } from 'react';
import AdminPageHeader from './AdminPageHeader';
import { apiRequest } from '../services/api';

const currency = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });

function Metric({ label, value, note }) {
  return <article className="metric-card"><span className="report-label">{label}</span><strong className="metric-value">{value}</strong><small>{note}</small></article>;
}

function formatDate(value) {
  const date = new Date(`${value.replace(' ', 'T')}Z`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

export default function Reports() {
  const [report, setReport] = useState(null);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [salesError, setSalesError] = useState('');
  const [activityError, setActivityError] = useState('');
  const [liveStatus, setLiveStatus] = useState('Connecting to live updates…');
  const reportRequest = useRef(0);

  const loadReport = useCallback(async () => {
    const requestId = ++reportRequest.current;
    setLoading(true);
    setSalesError('');
    setActivityError('');
    const [salesResult, activityResult] = await Promise.allSettled([
      apiRequest('/api/sales'),
      apiRequest('/api/activity'),
    ]);
    if (requestId !== reportRequest.current) return;
    if (salesResult.status === 'fulfilled') {
      setReport(salesResult.value);
    } else {
      setSalesError(salesResult.reason.message || "We couldn't load the purchase report. Please try again.");
    }
    if (activityResult.status === 'fulfilled') {
      setActivity(current => {
        const merged = new Map(current.map(event => [event.id, event]));
        activityResult.value.activity.forEach(event => merged.set(event.id, event));
        return [...merged.values()]
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .slice(0, 100);
      });
    } else {
      setActivityError(activityResult.reason.message || "We couldn't load recent activity. Please try again.");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  useEffect(() => {
    const stream = new EventSource('/api/activity/stream');
    stream.onopen = () => setLiveStatus('Live updates on');
    stream.onerror = () => setLiveStatus('Trying to reconnect…');
    stream.addEventListener('ready', () => {
      setLiveStatus('Live updates on');
      void loadReport();
    });
    stream.addEventListener('activity', event => {
      try {
        const activityEvent = JSON.parse(event.data);
        setActivity(current => [
          activityEvent,
          ...current.filter(item => item.id !== activityEvent.id),
        ].slice(0, 100));
        if (activityEvent.action === 'purchase') void loadReport();
      } catch {
        setActivityError("We couldn't read a live activity update.");
      }
    });
    return () => stream.close();
  }, [loadReport]);

  const summary = report?.summary;
  const hasSales = (summary?.orders || 0) > 0;

  return (
    <>
      <AdminPageHeader title="Reports" description="Look back at older purchases and see what shoppers have been doing." />
      <section className="report-metrics">
        <Metric label="OLDER ORDERS" value={summary?.orders ?? '—'} note="From the previous checkout system" />
        <Metric label="ITEMS SOLD" value={summary?.unitsSold ?? '—'} note="Items in older purchase records" />
        <Metric label="RECORDED SALES" value={summary ? currency.format(summary.revenue) : '—'} note="Totals from older purchase records" />
      </section>

      <section className="panel report-panel">
        <div className="panel-heading">
          <div><h2>Older purchases by product</h2><p>These records are from the previous checkout system.</p></div>
          <button className="text-button" type="button" onClick={loadReport} disabled={loading}>{loading ? 'Refreshing…' : 'Refresh report'}</button>
        </div>
        {salesError && <p className="empty-state" role="alert">{salesError}</p>}
        {loading && !report && <p className="empty-state">Loading purchase report…</p>}
        {report && (hasSales ? (
          <div className="table-wrap">
            <table className="admin-table">
              <thead><tr><th>Product</th><th>Items sold</th><th>Orders</th><th>Sales</th></tr></thead>
              <tbody>
                {report.products.map(product => (
                  <tr key={product.productId}>
                    <td>{product.productName}</td>
                    <td>{product.unitsSold}</td>
                    <td>{product.orders}</td>
                    <td>{currency.format(product.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="empty-state">There are no older purchase records to show.</p>)}
      </section>

      <section className="panel report-panel">
        <div className="panel-heading"><div><h2>Older purchase records</h2><p>Kept for reference from the previous checkout system.</p></div></div>
        {report && report.recentSales.length > 0 ? (
          <div className="table-wrap">
            <table className="admin-table">
              <thead><tr><th>Product</th><th>Shopper</th><th>Store</th><th>Quantity</th><th>Unit price</th><th>Total</th><th>Date</th></tr></thead>
              <tbody>
                {report.recentSales.map(sale => (
                  <tr key={sale.id}>
                    <td>{sale.productName}</td>
                    <td>{sale.shopper}</td>
                    <td>{sale.store}</td>
                    <td>{sale.quantity}</td>
                    <td>{currency.format(sale.unitPrice)}</td>
                    <td>{currency.format(sale.total)}</td>
                    <td>{formatDate(sale.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : report && <p className="empty-state">There are no older purchase records to show.</p>}
      </section>

      <section className="panel report-panel">
        <div className="panel-heading">
          <div><h2>Recent shopper activity</h2><p>Things like searches, product views, and basket updates.</p></div>
          <span className="report-period" role="status">{liveStatus}</span>
        </div>
        {activityError && <p className="empty-state" role="alert">{activityError}</p>}
        {loading && activity.length === 0 && <p className="empty-state">Loading recent activity…</p>}
        {activity.length > 0 ? (
          <div className="table-wrap">
            <table className="admin-table">
              <thead><tr><th>Shopper</th><th>What happened</th><th>Details</th><th>Date</th></tr></thead>
              <tbody>
                {activity.map(event => (
                  <tr key={event.id}>
                    <td>{event.userName}</td>
                    <td>{({
                      login: 'Signed in',
                      logout: 'Signed out',
                      signup: 'Created account',
                      product_view: 'Viewed product',
                      cart_add: 'Added to cart',
                      cart_remove: 'Removed from cart',
                      search: 'Searched',
                      purchase: 'Completed purchase',
                    })[event.action] || event.action}</td>
                    <td>{event.details}{event.total !== undefined ? ` · ${currency.format(event.total)}` : ''}</td>
                    <td>{formatDate(event.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : !loading && !activityError && <p className="empty-state">No activity to show yet.</p>}
      </section>
    </>
  );
}
