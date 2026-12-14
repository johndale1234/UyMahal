import AdminPageHeader from './AdminPageHeader';

function Metric({ label, value, note }) {
  return <article className="metric-card"><span className="report-label">{label}</span><strong className="metric-value">{value}</strong><small>{note}</small></article>;
}

export default function AdminReports({ products = [], prices = [], users = [] }) {
  const verified = prices.filter(price => price.status === 'Verified').length;
  const rejected = prices.filter(price => price.status === 'Rejected').length;
  const pending = prices.filter(price => price.status === 'Pending').length;
  const activeUsers = users.length;
  const max = Math.max(1, verified, pending, rejected);
  const rows = [{ label: 'Verified', value: verified }, { label: 'Pending', value: pending }, { label: 'Rejected', value: rejected }];
  return <>
    <AdminPageHeader title="Reports" description="A live summary of your catalog, community, and price reviews." />
    <section className="report-metrics">
      <Metric label="CATALOG PRODUCTS" value={products.length} note="Current product records" />
      <Metric label="ACTIVE USERS" value={activeUsers} note={`of ${users.length} accounts`} />
      <Metric label="PRICE SUBMISSIONS" value={prices.length} note={`${pending} still need review`} />
    </section>
    <section className="panel report-panel"><div className="panel-heading"><div><h2>Price review summary</h2><p>Submission counts by current status</p></div></div><div className="chart" role="img" aria-label="Price submission counts by status">{rows.map(row => <div className="chart-column" key={row.label}><span className="chart-value">{row.value}</span><div className="chart-track"><span style={{ height: `${Math.max(row.value ? 8 : 0, (row.value / max) * 100)}%` }} /></div><span className="chart-day">{row.label}</span></div>)}</div></section>
  </>;
}
