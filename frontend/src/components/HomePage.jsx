import { Link } from "react-router-dom";

function HomePage({ products = [] }) {
  const storeCount = new Set(
    products.flatMap((product) =>
      product.offers?.length
        ? product.offers.map((offer) => offer.store)
        : [product.store]
    ).filter(Boolean)
  ).size;
  const categoryCount = new Set(products.map((product) => product.category)).size;
  const featuredProducts = [...products]
    .sort((a, b) => Number(a.price) - Number(b.price))
    .slice(0, 4);

  return (
    <div className="homepage">
      <section className="hero home-hero">
        <div className="home-hero-copy">
          <p className="eyebrow">YOUR LOCAL PRICE GUIDE</p>
          <h1>Plan your groceries with confidence.</h1>
          <p>
            Compare everyday prices, plan your shopping list, and see where
            your money goes further.
          </p>
          <div className="home-actions">
            <Link to="/products" className="home-primary-action">
              Browse products <span aria-hidden="true">→</span>
            </Link>
            <Link to="/compare" className="home-secondary-action">
              Compare stores
            </Link>
          </div>
          <div className="home-trust-note">
            <span className="trust-dot" aria-hidden="true" />
            Here to make everyday shopping a little easier
          </div>
          <p className="home-demo-note">
            Prices can change, so check with the store before you buy.
          </p>
        </div>
        <div className="home-hero-art" aria-hidden="true">
          <div className="hero-orbit orbit-one" />
          <div className="hero-orbit orbit-two" />
          <img src="/uymahal-logo.svg" alt="" />
          <span className="hero-float hero-float-top">LOCAL STORES</span>
          <span className="hero-float hero-float-bottom">Spend wisely</span>
        </div>
      </section>

      <section className="home-stats" aria-label="Catalog summary">
        <article className="home-stat">
          <span className="stat-icon" aria-hidden="true">▦</span>
          <div><strong>{products.length}</strong><span>products listed</span></div>
        </article>
        <article className="home-stat">
          <span className="stat-icon" aria-hidden="true">⌂</span>
          <div><strong>{storeCount}</strong><span>local stores</span></div>
        </article>
        <article className="home-stat">
          <span className="stat-icon" aria-hidden="true">◈</span>
          <div><strong>{categoryCount}</strong><span>product categories</span></div>
        </article>
      </section>

      <section className="home-featured">
        <div className="home-section-heading">
          <div>
            <p className="eyebrow">READY FOR YOUR LIST</p>
            <h2>Everyday essentials</h2>
            <p>Start with a few familiar items and compare their prices.</p>
          </div>
          <Link to="/products" className="home-see-all">See all products <span aria-hidden="true">→</span></Link>
        </div>
        <div className="product-list">
          {featuredProducts.map((product) => (
            <div className="product-card" key={product.id}>
              {product.image && (
                <img src={product.image} alt={product.name} className="product-image" />
              )}
              {!product.image && (
                <div className="product-placeholder" aria-hidden="true">
                  <span>◈</span>
                </div>
              )}
              <span className="featured-category">{product.category}</span>
              <h3>{product.name}</h3>
              <p className="featured-store">At {product.store}</p>
              <div className="featured-card-bottom">
                <strong>₱{Number(product.price).toFixed(2)}</strong>
                <Link to={`/product/${product.id}`} aria-label={`View ${product.name}`}>
                  Details <span aria-hidden="true">→</span>
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default HomePage;
