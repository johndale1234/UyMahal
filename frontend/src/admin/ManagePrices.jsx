import { useState } from 'react';
import AdminDataTable from './AdminDataTable';
import AdminPageHeader from './AdminPageHeader';
import StoreAddressField from '../components/StoreAddressField';
import { apiRequest } from '../services/api';

const blankPrice = { productId: '', store: '', location: '', price: '' };
const currency = value => `₱${Number(value).toFixed(2)}`;
const isPending = status => status === 'Pending' || status === 'Pending Approval';

export default function ManagePrices({ search, products = [], prices = [], onRefresh }) {
  const [draft, setDraft] = useState(blankPrice);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function addCatalogPrice(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await apiRequest('/api/prices', {
        method: 'POST',
        body: JSON.stringify(draft),
      });
      await onRefresh();
      setDraft(blankPrice);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function reviewSubmission(id, status) {
    setError('');
    try {
      await apiRequest(`/api/prices/submissions/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await onRefresh();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  const catalogPrices = products.flatMap(product => product.prices.map(price => ({
    id: `${product.id}-${price.id}`,
    product: product.name,
    store: price.store,
    location: price.location || '—',
    price: currency(price.price),
    updated: price.updatedAt || '—',
  })));
  const catalogColumns = [
    { key: 'product', label: 'Product' },
    { key: 'store', label: 'Store' },
    { key: 'location', label: 'Store address' },
    { key: 'price', label: 'Current price' },
    { key: 'updated', label: 'Last updated' },
  ];
  const submissionColumns = [
    { key: 'product', label: 'Product' },
    { key: 'store', label: 'Store' },
    { key: 'location', label: 'Store address' },
    { key: 'price', label: 'Submitted price', render: value => currency(value) },
    { key: 'submittedBy', label: 'Shared by' },
    { key: 'updated', label: 'Date shared' },
    { key: 'status', label: 'Status', render: status => <span className={`status ${status === 'Verified' ? 'active' : status.toLowerCase()}`}><i />{status}</span> },
    { key: 'action', label: 'Next step', render: (_, row) => isPending(row.status)
      ? <span className="row-actions"><button className="table-action" type="button" onClick={() => reviewSubmission(row.id, 'Verified')}>Approve</button><button className="table-action danger" type="button" onClick={() => reviewSubmission(row.id, 'Rejected')}>Reject</button></span>
      : <span className="muted">Reviewed</span> },
  ];
  const pendingCount = prices.filter(price => isPending(price.status)).length;

  return <>
    <AdminPageHeader title="Manage prices" description="Add prices to the catalog and review updates shared by shoppers." />
    <section className="panel section-panel">
      <div className="panel-heading"><div><h2>Catalog prices</h2><p>{catalogPrices.length} prices help shoppers compare local stores.</p></div></div>
      {products.length > 0 ? (
        <form className="product-form price-entry-form" onSubmit={addCatalogPrice}>
          <label>Product<select value={draft.productId} onChange={event => setDraft({ ...draft, productId: event.target.value })} required><option value="">Choose a product</option>{products.map(product => <option key={product.id} value={product.id}>{product.name}</option>)}</select></label>
          <label>Store<input value={draft.store} onChange={event => setDraft({ ...draft, store: event.target.value })} maxLength={120} required /></label>
          <StoreAddressField
            value={draft.location}
            onChange={location => setDraft(current => ({ ...current, location }))}
            idPrefix="admin-price-store"
          />
          <label>Price (₱)<input type="number" min="0.01" step="0.01" value={draft.price} onChange={event => setDraft({ ...draft, price: event.target.value })} required /></label>
          <button className="primary-button" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Add price'}</button>
        </form>
      ) : <p className="empty-state">Add a product before adding its price.</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      <AdminDataTable columns={catalogColumns} rows={catalogPrices} search={search} />
    </section>

    <section className="panel section-panel">
      <div className="panel-heading"><div><h2>Price updates from shoppers</h2><p>{prices.length} shared · {pendingCount} waiting for review</p></div></div>
      <AdminDataTable columns={submissionColumns} rows={prices} search={search} />
    </section>
  </>;
}
