import { useState } from "react";
import SearchFilter from "./SearchFilter";

function PriceComparison({ products = [] }) {
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("product");
  const [category, setCategory] = useState("All");
  const categories = ["All", ...Array.from(
    new Set(products.map((product) => product.category).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b))];
  const comparisons = products.flatMap((product) => {
    const offers = (product.offers?.length
      ? product.offers
      : [{ store: product.store, price: product.price }]
    ).map((offer) => ({
      ...offer,
      numericPrice: Number(offer.price)
    }));
    const lowestPrice = Math.min(...offers.map((offer) => offer.numericPrice));

    return offers
      .sort((a, b) => a.numericPrice - b.numericPrice)
      .map((offer) => ({
        ...offer,
        product,
        lowestPrice,
        isCheapest: offer.numericPrice === lowestPrice
      }));
  });
  const searchTerm = search.trim().toLocaleLowerCase();
  const filteredComparisons = comparisons.filter((offer) =>
    (category === "All" || offer.product.category === category) &&
    [
      offer.product.name,
      offer.product.category,
      offer.store
    ].some((value) => String(value || "").toLocaleLowerCase().includes(searchTerm))
  );

  const groupedProducts = products
    .filter((product) =>
      (category === "All" || product.category === category) &&
      [product.name, product.category, product.store]
        .some((value) => String(value || "").toLocaleLowerCase().includes(searchTerm))
    )
    .map((product) => {
      const offers = (product.offers?.length
        ? product.offers
        : [{ store: product.store, price: product.price }]
      )
        .map((offer) => ({ ...offer, numericPrice: Number(offer.price) }))
        .filter((offer) => Number.isFinite(offer.numericPrice))
        .sort((a, b) => a.numericPrice - b.numericPrice);
      const lowest = offers[0];
      return { product, offers, lowest };
    })
    .sort((a, b) => {
      if (sortBy === "savings") {
        const aSavings = a.offers.length > 1
          ? a.offers[a.offers.length - 1].numericPrice - a.lowest.numericPrice
          : 0;
        const bSavings = b.offers.length > 1
          ? b.offers[b.offers.length - 1].numericPrice - b.lowest.numericPrice
          : 0;
        return bSavings - aSavings;
      }
      if (sortBy === "price") {
        return (a.lowest?.numericPrice || 0) - (b.lowest?.numericPrice || 0);
      }
      return a.product.name.localeCompare(b.product.name);
    });

  return (
    <div className="price-comparison">
      <header className="comparison-heading">
        <p className="eyebrow">PRICE COMPARISON</p>
        <h1>Compare Prices</h1>
        <p>See how prices compare at nearby stores and find the lowest option.</p>
      </header>

      <div className="comparison-summary" aria-label="Comparison summary">
        <article>
          <span>Products compared</span>
          <strong>{groupedProducts.length}</strong>
        </article>
        <article>
          <span>Store prices</span>
          <strong>{comparisons.length}</strong>
        </article>
      </div>

      <div className="comparison-controls">
        <SearchFilter
          search={search}
          setSearch={setSearch}
          ariaLabel="Search price comparisons"
          placeholder="Search for a product or store..."
        />
        <label>
          Category
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            {categories.map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
        </label>
        <label>
          Sort by
          <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
            <option value="product">Product name</option>
            <option value="price">Lowest price</option>
            <option value="savings">Largest savings</option>
          </select>
        </label>
      </div>

      {groupedProducts.length > 0 ? (
        <div className="comparison-grid">
          {groupedProducts.map(({ product, offers, lowest }) => {
            const highest = offers[offers.length - 1];
            const savings = highest && lowest
              ? highest.numericPrice - lowest.numericPrice
              : 0;
            const percentage = lowest?.numericPrice
              ? (savings / highest.numericPrice) * 100
              : 0;

            return (
              <article className="comparison-card" key={product.id}>
                {product.image && (
                  <img src={product.image} alt="" className="comparison-card-image" />
                )}
                <div className="comparison-card-heading">
                  <div>
                    <span>{product.category}</span>
                    <h2>{product.name}</h2>
                  </div>
                  {savings > 0 && (
                    <strong className="savings-badge">Save ₱{savings.toFixed(2)}</strong>
                  )}
                </div>
                {lowest && (
                  <p className="comparison-lowest">
                    Lowest price: <strong>₱{lowest.numericPrice.toFixed(2)}</strong>
                    {percentage > 0 && <span> · {percentage.toFixed(1)}% cheaper</span>}
                  </p>
                )}
                <div className="comparison-offers">
                  {offers.map((offer) => {
                    const difference = offer.numericPrice - lowest.numericPrice;
                    return (
                      <div className={difference === 0 ? "comparison-offer is-lowest" : "comparison-offer"} key={offer.store}>
                        <span>
                          {offer.store}
                          {difference === 0 && <small>Lowest</small>}
                        </span>
                        <strong>₱{offer.numericPrice.toFixed(2)}</strong>
                        {difference > 0 && <small>+₱{difference.toFixed(2)}</small>}
                      </div>
                    );
                  })}
                </div>
                <a className="comparison-details-link" href={`/product/${product.id}`}>
                  See product details →
                </a>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="comparison-empty">
          <h2>No prices found</h2>
          <p>Try changing your search or filters.</p>
        </div>
      )}
    </div>
  );
}

export default PriceComparison;
