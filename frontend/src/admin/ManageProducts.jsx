import { useState } from 'react';
import AdminDataTable from './AdminDataTable';
import AdminPageHeader from './AdminPageHeader';
import { apiRequest } from '../services/api';

const currency = value => `PHP ${Number(value).toFixed(2)}`;
const isPending = status => status === 'Pending' || status === 'Pending Approval';

export default function ManageProducts({ search, products = [], productSubmissions = [], onRefresh }) {
  const [reviewingId, setReviewingId] = useState(null);
  const [error, setError] = useState('');

  async function reviewSubmission(id, status) {
    setReviewingId(id);
    setError('');
    try {
      await apiRequest(`/api/products/submissions/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await onRefresh();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setReviewingId(null);
    }
  }

  const catalogColumns = [
    { key: 'name', label: 'Product' },
    { key: 'category', label: 'Category' },
    { key: 'unit', label: 'Unit' },
    { key: 'store', label: 'First store' },
    { key: 'location', label: 'Store address' },
    { key: 'price', label: 'First price' },
    { key: 'status', label: 'Status', render: status => <span className="status active"><i />{status}</span> },
  ];
  const submissionColumns = [
    { key: 'name', label: 'Suggested product' },
    { key: 'category', label: 'Category' },
    { key: 'unit', label: 'Unit' },
    { key: 'store', label: 'First store' },
    { key: 'location', label: 'Store address' },
    { key: 'price', label: 'Price', render: currency },
    { key: 'submittedBy', label: 'Shared by' },
    { key: 'createdAt', label: 'Date shared' },
    {
      key: 'status',
      label: 'Status',
      render: status => <span className={`status ${isPending(status) ? 'pending' : status === 'Approved' ? 'active' : 'rejected'}`}><i />{status}</span>,
    },
    {
      key: 'action',
      label: 'Next step',
      render: (_, submission) => isPending(submission.status)
        ? <span className="row-actions">
          <button className="table-action" type="button" disabled={reviewingId === submission.id} onClick={() => reviewSubmission(submission.id, 'Approved')}>Approve</button>
          <button className="table-action danger" type="button" disabled={reviewingId === submission.id} onClick={() => reviewSubmission(submission.id, 'Rejected')}>Reject</button>
        </span>
        : <span className="muted">Reviewed</span>,
    },
  ];
  const pendingCount = productSubmissions.filter(submission => isPending(submission.status)).length;

  return <>
    <AdminPageHeader title="Manage products" description="Review product suggestions before adding them to the shared catalog." />
    <section className="panel section-panel">
      <div className="panel-heading"><div><h2>Product suggestions</h2><p>{pendingCount} waiting for review · {productSubmissions.length} total</p></div></div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <AdminDataTable columns={submissionColumns} rows={productSubmissions} search={search} />
    </section>
    <section className="panel section-panel">
      <div className="panel-heading"><div><h2>Approved products</h2><p>{products.length} products available to shoppers</p></div></div>
      <AdminDataTable columns={catalogColumns} rows={products} search={search} />
    </section>
  </>;
}
