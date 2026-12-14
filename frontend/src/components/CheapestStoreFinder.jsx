import React from "react";

function CheapestStoreFinder({ product }) {
  if (!product || product.prices.length === 0) return null;

  const cheapest = product.prices.reduce(
    (best, price) => price.price < best.price ? price : best,
  );

  return (
    <section className="section">
      <div className="cheapest-box">
        <div>
          <span className="hero-label">LOWEST PRICE FOUND</span>
          <h2>Best price for {product.name}</h2>
        </div>
        <div className="cheapest-result">
          <span>🏷️</span>
          <h3>{cheapest.store}</h3>
          <p>{cheapest.location || 'Store location not listed yet.'}</p>
          <h2>₱{cheapest.price.toFixed(2)}</h2>
        </div>
      </div>
    </section>
  );
}

export default CheapestStoreFinder;
