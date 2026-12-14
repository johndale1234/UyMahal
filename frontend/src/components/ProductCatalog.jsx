import { useState } from "react";
import { Link } from "react-router-dom";

function ProductCatalog({ products = [], onAdd, onClearFilters }) {
  const [sortBy, setSortBy] = useState("category");
  const sortedProducts = [...products].sort((a, b) => {
    if (sortBy === "price-low") {
      return Number(a.price) - Number(b.price) || a.name.localeCompare(b.name);
    }

    if (sortBy === "price-high") {
      return Number(b.price) - Number(a.price) || a.name.localeCompare(b.name);
    }

    if (sortBy === "name") {
      return a.name.localeCompare(b.name);
    }

    return a.category.localeCompare(b.category) || a.name.localeCompare(b.name);
  });

  return (
    <div className="catalog">
      <div className="catalog-heading">
        <div>
          <p className="eyebrow">SHOP LOCAL</p>
          <h1>Browse products</h1>
          <p>Find everyday essentials and compare prices at nearby stores.</p>
        </div>
        <div className="catalog-controls">
          <label htmlFor="product-sort">Sort by</label>
          <select
            id="product-sort"
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
          >
            <option value="category">By category</option>
            <option value="name">Name (A–Z)</option>
            <option value="price-low">Price: low to high</option>
            <option value="price-high">Price: high to low</option>
          </select>
          <span className="product-count">
            {products.length} {products.length === 1 ? "product" : "products"}
          </span>
        </div>
      </div>

      <div className="product-list">
        {sortedProducts.map((product) => (
          <div className="product-card" key={product.id}>
            {product.image && (
              <img
                src={product.image}
                alt={product.name}
                className="product-image"
              />
            )}
            <h3>{product.name}</h3>

            <div className="product-card-meta">
              {product.category && (
                <span>{product.category}</span>
              )}
              {product.store && (
                <span>At {product.store}</span>
              )}
            </div>
            {product.description && (
              <p className="product-description">{product.description}</p>
            )}

            <strong className="product-card-price">
              ₱{Number(product.price).toFixed(2)}
            </strong>

            <div className="product-card-actions">
              <Link to={`/product/${product.id}`}>
                See details
              </Link>
              <button type="button" onClick={() => onAdd(product)}>
                Add to basket
              </button>
            </div>
          </div>
        ))}
      </div>

      {products.length === 0 && (
        <div className="catalog-empty" role="status">
          <span aria-hidden="true">⌕</span>
          <h2>No products found</h2>
          <p>Try a different search or choose another category.</p>
          {onClearFilters && (
            <button type="button" onClick={onClearFilters}>
              Clear filters
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default ProductCatalog;
