import AdminDataTable from './AdminDataTable';

const isPending = status => status === 'Pending' || status === 'Pending Approval';

const productColumns = [
  { key: 'name', label: 'Product' }, { key: 'store', label: 'Store' }, { key: 'price', label: 'Price' },
  { key: 'status', label: 'Status', render: status => <span className={`status ${status.toLowerCase()}`}><i />{status}</span> },
];

function Metric({ label, value, note }) {
  return <article className="metric-card"><div className="metric-top"><span>{label}</span></div><strong className="metric-value">{value}</strong><p className="metric-foot">{note}</p></article>;
}

export default function DashboardOverview({ search, onNavigate, products = [], productSubmissions = [], prices = [], users = [] }) {
  const pendingPrices = prices.filter(price => isPending(price.status)).length;
  const pendingProducts = productSubmissions.filter(submission => isPending(submission.status)).length;
  const pending = pendingPrices + pendingProducts;
  const onlineShoppers = users.filter(user => user.role === 'user' && user.isOnline).length;
  const recent = prices.slice(0, 3).map(price => ({
    title: isPending(price.status) ? 'Price waiting for review' : price.status === 'Rejected' ? 'Price rejected' : 'Price approved',
    detail: `${price.product} · ${price.store}`,
    time: price.updated,
  }));
  return <>
    <section className="welcome-row"><div><p className="eyebrow">YOUR DASHBOARD</p><h1>Welcome back</h1><p>Here's the latest on your catalog and community.</p></div><button className="primary-button" type="button" onClick={() => onNavigate('Products')}>Review product suggestions</button></section>
    <section className="metrics-grid" aria-label="UyMahal overview">
      <Metric label="Total products" value={products.length} note="In your catalog" />
      <Metric label="User accounts" value={users.length} note={`${onlineShoppers} shoppers online now`} />
      <Metric label="Price updates" value={prices.length} note="From all stores" />
      <article className="metric-card"><div className="metric-top"><span>Needs your review</span></div><strong className="metric-value">{pending}</strong><p className="metric-foot">{pendingProducts} products · {pendingPrices} prices</p><button className="review-link" type="button" onClick={() => onNavigate(pendingProducts > 0 ? 'Products' : 'Prices')}>{pendingProducts > 0 ? 'Review products' : 'Review prices'} -&gt;</button></article>
    </section>
    <section className="content-grid">
      <article className="panel products-panel"><div className="panel-heading"><div><h2>Product catalog</h2><p>Products available to shoppers</p></div><button className="text-button" type="button" onClick={() => onNavigate('Products')}>See all -&gt;</button></div><AdminDataTable columns={productColumns} rows={products.slice(0, 5)} search={search} /></article>
      <article className="panel activity-panel"><div className="panel-heading"><div><h2>Recent price activity</h2><p>The latest price updates</p></div></div>{recent.length ? <div className="activity-list">{recent.map((item, index) => <div className="activity-item" key={`${item.detail}-${index}`}><span className="activity-icon">{item.title.slice(0, 1)}</span><div className="activity-copy"><strong>{item.title}</strong><small>{item.detail}</small></div><time>{item.time}</time></div>)}</div> : <p className="empty-state">No price updates yet.</p>}<button className="activity-link" type="button" onClick={() => onNavigate('Prices')}>View price updates -&gt;</button></article>
    </section>
    <footer className="dashboard-footer"><span>UyMahal admin</span><span>Making local shopping a little easier.</span><a href="mailto:support@uymahal.local">Contact support</a></footer>
  </>;
}
