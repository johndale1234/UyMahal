import { useState } from 'react';
import SearchFilter from './SearchFilter';

const moneyFormatter = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
});

function formatPrice(price) {
  return Number.isFinite(price) ? moneyFormatter.format(price) : '—';
}

function formatRecordDate(date) {
  if (!date) return 'Date not recorded';

  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return 'Date not recorded';

  return parsedDate.toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function normalizeHistory(history) {
  if (!Array.isArray(history)) return [];

  return history
    .map((record, index) => {
      const entry = record && typeof record === 'object'
        ? record
        : { price: record };
      return {
        ...entry,
        price: Number(entry.price),
        originalIndex: index,
      };
    })
    .filter(entry => Number.isFinite(entry.price) && entry.price > 0)
    .sort((a, b) => {
      const dateDifference = new Date(a.date || 0) - new Date(b.date || 0);
      return Number.isNaN(dateDifference) || dateDifference === 0
        ? a.originalIndex - b.originalIndex
        : dateDifference;
    });
}

function getStoreKey(record) {
  return `${record.store || ''}|${record.location || ''}`.toLocaleLowerCase();
}

function getTrendSeries(history) {
  if (history.length === 0) return [];
  const latest = history[history.length - 1];
  return history.filter(record => getStoreKey(record) === getStoreKey(latest));
}

function formatShortDate(date) {
  if (!date) return '';
  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return '';
  return parsedDate.toLocaleDateString('en-PH', {
    month: 'short',
    day: 'numeric',
  });
}

function PriceTrendChart({ history, productName }) {
  if (history.length === 0) return null;

  const prices = history.map(record => record.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const padding = (max - min) * 0.16 || Math.max(max * 0.06, 0.5);
  const chartMin = min - padding;
  const chartMax = max + padding;
  const chartRange = chartMax - chartMin;
  const chart = { left: 58, right: 8, top: 8, bottom: 23, width: 280, height: 112 };
  const graphWidth = chart.width - chart.left - chart.right;
  const graphHeight = chart.height - chart.top - chart.bottom;
  const coordinates = prices.map((price, index) => ({
    x: chart.left + (prices.length === 1 ? graphWidth / 2 : (index / (prices.length - 1)) * graphWidth),
    y: chart.top + ((chartMax - price) / chartRange) * graphHeight,
  }));
  const points = coordinates.map(point => `${point.x},${point.y}`).join(' ');
  const gridLines = [0, 0.5, 1].map(position => ({
    y: chart.top + position * graphHeight,
    price: chartMax - position * chartRange,
  }));
  const firstDate = formatShortDate(history[0].date);
  const lastDate = formatShortDate(history[history.length - 1].date);

  return (
    <svg
      className="price-history-chart"
      viewBox={`0 0 ${chart.width} ${chart.height}`}
      role="img"
      aria-label={`Price history graph for ${productName}`}
    >
      {gridLines.map(line => (
        <g key={line.y}>
          <line
            className="price-history-chart-grid"
            x1={chart.left}
            x2={chart.width - chart.right}
            y1={line.y}
            y2={line.y}
          />
          <text className="price-history-chart-label" x={chart.left - 5} y={line.y + 3} textAnchor="end">
            {formatPrice(line.price)}
          </text>
        </g>
      ))}
      <polyline className="price-history-chart-line" points={points} />
      {coordinates.map((point, index) => (
        <circle
          className="price-history-chart-point"
          key={`${prices[index]}-${index}`}
          cx={point.x}
          cy={point.y}
          r="3"
        />
      ))}
      <text className="price-history-chart-label" x={chart.left} y={chart.height - 4}>
        {firstDate}
      </text>
      <text className="price-history-chart-label" x={chart.width - chart.right} y={chart.height - 4} textAnchor="end">
        {lastDate}
      </text>
    </svg>
  );
}

function PriceHistory({ products = [] }) {
  const [search, setSearch] = useState('');
  const searchTerm = search.trim().toLocaleLowerCase();
  const filteredProducts = products.filter(product => {
    const historyStores = Array.isArray(product.history)
      ? product.history.flatMap(record => (
        record && typeof record === 'object' ? [record.store, record.location] : []
      ))
      : [];
    return [
      product.name,
      product.category,
      product.store,
      ...historyStores,
    ].some(value => String(value || '').toLocaleLowerCase().includes(searchTerm));
  });
  const productsWithHistory = filteredProducts.map(product => ({
    product,
    history: normalizeHistory(product.history),
  }));
  const recordCount = productsWithHistory.reduce(
    (total, item) => total + item.history.length,
    0
  );
  const productsWithHistoryCount = productsWithHistory.filter(item => item.history.length > 0).length;

  return (
    <div className="price-history">
      <header className="price-history-heading">
        <div>
          <p className="eyebrow">PRICE WATCH</p>
          <h1>Price History</h1>
          <p>See how listed prices have changed over time.</p>
        </div>
      </header>

      <SearchFilter
        search={search}
        setSearch={setSearch}
        ariaLabel="Search price history"
        placeholder="Find a product, category, or store..."
      />

      <section className="price-history-stats" aria-label="Price history summary">
        <div className="price-history-stat">
          <span>Products</span>
          <strong>{filteredProducts.length}</strong>
        </div>
        <div className="price-history-stat">
          <span>Price updates</span>
          <strong>{recordCount}</strong>
        </div>
        <div className="price-history-stat">
          <span>With price history</span>
          <strong>{productsWithHistoryCount}</strong>
        </div>
      </section>

      <div className="price-history-list">
        {productsWithHistory.map(({ product, history }) => {
          const trendHistory = getTrendSeries(history);
          const currentPrice = product.price === null || product.price === undefined
            ? Number.NaN
            : Number(product.price);
          const previousPrices = new Map();

          return (
            <article className="product-card price-history-card" key={product.id}>
              <header className="price-history-card-heading">
                <div>
                  <p className="price-history-category">
                    {[product.category, product.unit].filter(Boolean).join(' · ')}
                  </p>
                  <h2>{product.name}</h2>
                </div>
              </header>

              <div className="price-history-overview">
                <div className="price-history-current">
                  <span>Lowest price listed</span>
                  <strong>{formatPrice(currentPrice)}</strong>
                  <small>{product.store ? `At ${product.store}` : 'Store not specified'}</small>
                </div>
                <div className="price-history-trend">
                  <span className="price-history-chart-title">
                    Price graph{trendHistory[0]?.store ? ` · ${trendHistory[0].store}` : ''}
                  </span>
                  <PriceTrendChart history={trendHistory} productName={product.name} />
                </div>
              </div>

              {history.length > 0 ? (
                <div className="table-wrap price-history-table-wrap" tabIndex={0}>
                  <table className="price-history-table">
                    <thead>
                      <tr>
                        <th scope="col">Date</th>
                        <th scope="col">Store</th>
                        <th scope="col">Price</th>
                        <th scope="col">Change at this store</th>
                      </tr>
                    </thead>
                    <tbody>
                      {history.map((record, index) => {
                        const storeKey = getStoreKey(record);
                        const previousPrice = previousPrices.get(storeKey);
                        const change = previousPrice === undefined
                          ? null
                          : record.price - previousPrice;
                        previousPrices.set(storeKey, record.price);

                        return (
                          <tr key={`${record.id || record.date || 'record'}-${index}`}>
                            <td>
                              <time dateTime={record.date || undefined}>
                                {formatRecordDate(record.date)}
                              </time>
                            </td>
                            <td>
                              <strong>{record.store || product.store || 'Not specified'}</strong>
                              <small>{record.location || product.location || ''}</small>
                            </td>
                            <td>{formatPrice(record.price)}</td>
                            <td className={
                              change > 0
                                ? 'price-history-change price-history-change-up'
                                : change < 0
                                  ? 'price-history-change price-history-change-down'
                                  : 'price-history-change'
                            }>
                              {change === null
                                ? 'First price'
                                : change > 0
                                  ? `+${formatPrice(change)}`
                                  : change < 0
                                    ? `-${formatPrice(Math.abs(change))}`
                                    : 'No change'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="price-history-no-records">
                  There's no price history for this product yet.
                </p>
              )}
            </article>
          );
        })}
      </div>

      {filteredProducts.length === 0 && (
        <p className="price-history-empty">
          {products.length === 0
            ? 'Price history will appear here once prices are added.'
            : 'No products match that search. Try another name or store.'}
        </p>
      )}
    </div>
  );
}

export default PriceHistory;
