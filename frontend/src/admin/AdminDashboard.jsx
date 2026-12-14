import { useCallback, useEffect, useState } from 'react';
import AdminNavbar from './AdminNavbar';
import AdminSidebar from './AdminSidebar';
import DashboardOverview from './DashboardOverview';
import ManagePrices from './ManagePrices';
import ManageProducts from './ManageProducts';
import ManageUsers from './ManageUsers';
import Reports from './Reports';
import { apiRequest } from '../services/api';
import './AdminDashboard.css';

const isPending = status => status === 'Pending' || status === 'Pending Approval';

const pages = {
  Overview: DashboardOverview,
  Products: ManageProducts,
  Prices: ManagePrices,
  Users: ManageUsers,
  Reports,
};

export default function AdminDashboard({ admin }) {
  const [activePage, setActivePage] = useState('Overview');
  const [search, setSearch] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [products, setProducts] = useState([]);
  const [productSubmissions, setProductSubmissions] = useState([]);
  const [prices, setPrices] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dataError, setDataError] = useState('');
  const [latestSignup, setLatestSignup] = useState(null);

  const refreshUsers = useCallback(async () => {
    try {
      const result = await apiRequest('/api/auth/admin-list');
      if (!Array.isArray(result.users)) {
        throw new Error("We couldn't load the user list. Please refresh and try again.");
      }
      setUsers(result.users.map(user => ({
        ...user,
        name: user.fullName,
        joined: user.createdAt,
        isOnline: Boolean(user.isOnline),
      })));
      setDataError('');
    } catch (error) {
      setDataError(error.message);
    }
  }, []);

  const refreshProductData = useCallback(async () => {
    try {
      const [productResult, submissionResult] = await Promise.all([
        apiRequest('/api/products'),
        apiRequest('/api/products/submissions'),
      ]);
      if (!Array.isArray(productResult.products) || !Array.isArray(submissionResult.submissions)) {
        throw new Error("We couldn't load the product list. Please refresh and try again.");
      }
      setProducts(productResult.products);
      setProductSubmissions(submissionResult.submissions);
      setDataError('');
    } catch (error) {
      setDataError(error.message);
    }
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setDataError('');
    try {
      const [productResult, productSubmissionResult, priceResult, userResult] = await Promise.all([
        apiRequest('/api/products'),
        apiRequest('/api/products/submissions'),
        apiRequest('/api/prices/submissions'),
        apiRequest('/api/auth/admin-list'),
      ]);
      if (
        !Array.isArray(productResult.products) ||
        !Array.isArray(productSubmissionResult.submissions) ||
        !Array.isArray(priceResult.submissions) ||
        !Array.isArray(userResult.users)
      ) {
        throw new Error("We couldn't load all dashboard data. Please refresh and try again.");
      }
      setProducts(productResult.products);
      setProductSubmissions(productSubmissionResult.submissions);
      setPrices(priceResult.submissions);
      setUsers(userResult.users.map(user => ({
        ...user,
        name: user.fullName,
        joined: user.createdAt,
        isOnline: Boolean(user.isOnline),
      })));
    } catch (error) {
      setDataError(error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    const interval = setInterval(() => { void refreshUsers(); }, 15000);
    return () => clearInterval(interval);
  }, [refreshUsers]);

  useEffect(() => {
    const interval = setInterval(() => { void refreshProductData(); }, 15000);
    return () => clearInterval(interval);
  }, [refreshProductData]);

  useEffect(() => {
    const stream = new EventSource('/api/activity/stream');
    stream.addEventListener('activity', event => {
      try {
        const activity = JSON.parse(event.data);
        if (activity.action === 'signup') {
          setLatestSignup(activity);
          void refreshUsers();
        }
      } catch {
        setDataError("We couldn't read a live signup update.");
      }
    });
    return () => stream.close();
  }, [refreshUsers]);

  const Page = pages[activePage] ?? DashboardOverview;
  const pendingPrices = prices.filter(price => isPending(price?.status)).length;
  const pendingProducts = productSubmissions.filter(submission => isPending(submission.status)).length;
  const adminName = admin.fullName || admin.username;
  const adminInitials = adminName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0])
    .join('')
    .toUpperCase();

  function navigate(page) {
    setActivePage(page);
    setSidebarOpen(false);
  }

  return (
    <div className="admin-app">
      <AdminSidebar
        activePage={activePage}
        isOpen={sidebarOpen}
        pendingPriceCount={pendingPrices}
        pendingProductCount={pendingProducts}
        adminName={adminName}
        adminInitials={adminInitials}
        onNavigate={navigate}
        onClose={() => setSidebarOpen(false)}
      />
      <main className="admin-main">
        <AdminNavbar
          search={search}
          onSearchChange={setSearch}
          onMenuClick={() => setSidebarOpen(true)}
          adminName={adminName}
          adminInitials={adminInitials}
        />
        <div className="dashboard-content">
          {latestSignup && (
            <div className="new-signup-notice" role="status">
              <span><strong>New account created:</strong> {latestSignup.userName}</span>
              <button type="button" onClick={() => setLatestSignup(null)}>Got it</button>
            </div>
          )}
          {dataError && <p className="form-error" role="alert">{dataError}</p>}
          {loading && <p className="empty-state">Loading your dashboard…</p>}
          <Page
            search={search}
            onNavigate={navigate}
            products={products}
            productSubmissions={productSubmissions}
            pendingProductCount={pendingProducts}
            prices={prices}
            users={users}
            onRefresh={loadData}
          />
        </div>
      </main>
    </div>
  );
}
