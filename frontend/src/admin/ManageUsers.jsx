import { useState } from 'react';
import AdminDataTable from './AdminDataTable';
import AdminPageHeader from './AdminPageHeader';
import { apiRequest } from '../services/api';

export default function ManageUsers({ search, users = [], onRefresh }) {
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState('');

  async function updateStatus(user, status) {
    setUpdatingId(user.id);
    setError('');
    try {
      await apiRequest(`/api/auth/admin-list/${user.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await onRefresh();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setUpdatingId(null);
    }
  }

  const columns = [
    { key: 'name', label: 'Name' },
    { key: 'email', label: 'Email' },
    { key: 'username', label: 'Username' },
    { key: 'role', label: 'Role', render: role => role === 'admin' ? 'Administrator' : 'Shopper' },
    { key: 'accountStatus', label: 'Account', render: status => <span className={`status ${status === 'active' ? 'active' : 'suspended'}`}><i />{status === 'active' ? 'Active' : 'Suspended'}</span> },
    { key: 'isOnline', label: 'Online', render: isOnline => <span className={`status ${isOnline ? 'active' : 'suspended'}`}><i />{isOnline ? 'Online' : 'Offline'}</span> },
    { key: 'joined', label: 'Joined' },
    {
      key: 'action',
      label: 'Account access',
      render: (_, user) => user.role === 'user'
        ? <button className={`table-action ${user.accountStatus === 'active' ? 'danger' : ''}`} type="button" disabled={updatingId === user.id} onClick={() => updateStatus(user, user.accountStatus === 'active' ? 'suspended' : 'active')}>
          {updatingId === user.id ? 'Saving…' : user.accountStatus === 'active' ? 'Suspend' : 'Restore'}
        </button>
        : <span className="muted">—</span>,
    },
  ];

  const activeUsers = users.filter(user => user.role === 'user' && user.accountStatus === 'active').length;
  const suspendedUsers = users.filter(user => user.role === 'user' && user.accountStatus === 'suspended').length;

  return <>
    <AdminPageHeader title="Manage users" description="See who has an account and manage their access." />
    <section className="panel section-panel">
      <div className="panel-heading"><div><h2>User accounts</h2><p>{users.length} accounts · {activeUsers} active · {suspendedUsers} suspended</p></div></div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <AdminDataTable columns={columns} rows={users} search={search} />
    </section>
  </>;
}
