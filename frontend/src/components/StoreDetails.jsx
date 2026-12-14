function StoreDetails({ products = [], basket = [] }) {
  const basketMap = new Map(
    basket.map((item) => [item.id, Number(item.quantity) || 1])
  );
  const basketProducts = basket.length > 0
    ? basket
    : products.map((product) => ({ ...product, quantity: 1 }));
  const stores = new Map();

  basketProducts.forEach((item) => {
    const product = products.find((candidate) =>
      candidate.id === item.id || candidate.name === item.name
    ) || item;
    if (!product) return;

    const offers = Array.isArray(product.offers) && product.offers.length > 0
      ? product.offers
      : [{ store: product.store, price: product.price }];

    offers.forEach((offer) => {
      const storeName = typeof offer?.store === "string"
        ? offer.store.trim()
        : "";
      const rawPrice = offer?.price;
      const price = Number(rawPrice);

      if (!storeName || rawPrice === "" || rawPrice == null || !Number.isFinite(price)) {
        return;
      }

      const storeKey = storeName.toLowerCase();
      if (!stores.has(storeKey)) {
        stores.set(storeKey, {
          name: storeName,
          locations: new Set(),
          products: new Map(),
        });
      }

      const store = stores.get(storeKey);
      const location = typeof offer.location === "string"
        ? offer.location.trim()
        : typeof product.location === "string"
          ? product.location.trim()
          : "";
      if (location) store.locations.add(location);
      const quantity = Number(basketMap.get(product.id) ?? item.quantity ?? 1);
      const productKey = product.id ?? product.name;
      const currentOffer = store.products.get(productKey);
      const basketPrice = price * quantity;

      if (!currentOffer || basketPrice < currentOffer.basketPrice) {
        store.products.set(productKey, { product, price, quantity, basketPrice });
      }
    });
  });

  const storeList = Array.from(stores.values())
    .map((store) => {
      const storeProducts = Array.from(store.products.values())
        .sort((a, b) =>
          String(a.product.name || "").localeCompare(String(b.product.name || ""))
        );

      return {
        name: store.name,
        location: Array.from(store.locations).join(" · "),
        products: storeProducts,
        productCount: storeProducts.length,
        total: storeProducts.reduce((sum, item) => sum + item.basketPrice, 0)
      };
    });

  const completeStores = storeList
    .filter((store) => basketProducts.length > 0 && store.productCount === basketProducts.length)
    .sort((a, b) => a.total - b.total || a.name.localeCompare(b.name));
  const incompleteStores = storeList
    .filter((store) => store.productCount < basketProducts.length)
    .sort((a, b) => b.productCount - a.productCount || a.name.localeCompare(b.name));
  const sortedStores = [...completeStores, ...incompleteStores];
  const storeRanks = new Map(
    completeStores.map((store, index) => [store.name, index + 1])
  );
  const cheapestBasket = completeStores[0];
  const expensiveBasket = completeStores[completeStores.length - 1];
  const basketSavings = cheapestBasket && expensiveBasket
    ? expensiveBasket.total - cheapestBasket.total
    : 0;

  return (
    <section className="store-directory">
      <header className="store-directory-heading">
        <p className="eyebrow">YOUR LOCAL STORES</p>
        <h1>Stores &amp; Prices</h1>
        <p>
          {basket.length > 0
            ? `Here's the total for ${basket.length} ${basket.length === 1 ? "item" : "items"} in your basket, including quantities.`
            : "Compare what your basket could cost at each store."}
        </p>
      </header>

      {completeStores.length > 0 && (
        <div className="store-basket-summary" aria-label="Basket summary">
          <article>
            <span>Cheapest basket</span>
            <strong>₱{cheapestBasket.total.toFixed(2)}</strong>
            <small>{cheapestBasket.name}</small>
          </article>
          {basketSavings > 0 && (
            <article>
              <span>You could save</span>
              <strong>₱{basketSavings.toFixed(2)}</strong>
              <small>compared with the highest full basket</small>
            </article>
          )}
          <article>
            <span>Complete baskets</span>
            <strong>{completeStores.length}</strong>
            <small>of {sortedStores.length} stores</small>
          </article>
        </div>
      )}

      {sortedStores.length > 0 ? (
        <>
          <p className="store-directory-summary">
            {sortedStores.length} {sortedStores.length === 1 ? "store" : "stores"} to compare
            {" · "}
            {completeStores.length} complete {completeStores.length === 1 ? "basket" : "baskets"}
          </p>

          {completeStores.length === 0 && basketProducts.length > 0 && (
            <p className="store-directory-note">
              Not every store has a price for every product, so partial totals aren't directly comparable.
            </p>
          )}

          <div className="store-rank-list">
            {sortedStores.map((store) => {
              const rank = storeRanks.get(store.name);
              const isComplete = rank !== undefined;

              return (
                <article
                  className={`store-card store-directory-card${rank === 1 ? " is-cheapest" : ""}${isComplete ? "" : " is-incomplete"}`}
                  key={store.name}
                >
                  <span className="store-rank">
                    {rank === 1
                      ? "CHEAPEST COMPLETE BASKET"
                      : isComplete
                        ? `RANK #${rank}`
                        : "INCOMPLETE PRICE LIST"}
                  </span>
                  <h2>{store.name}</h2>
                  {store.location && (
                    <p className="store-directory-location">
                      <span aria-hidden="true">⌖</span> {store.location}
                    </p>
                  )}
                  <p className="store-coverage">
                    {isComplete
                      ? `Full basket (${store.productCount} products): `
                      : `Partial subtotal (${store.productCount} of ${basketProducts.length} products): `}
                    <strong>₱{store.total.toFixed(2)}</strong>
                  </p>
                  <ul className="store-offer-list">
                    {store.products.map(({ product, price, quantity, basketPrice }) => (
                      <li key={`${product.id ?? product.name}-${store.name}`}>
                        <span>
                          {quantity > 1 ? `${quantity} × ` : ""}{product.name || "Unnamed product"}
                          {quantity > 1 && <small> ₱{price.toFixed(2)} each</small>}
                        </span>
                        <strong>₱{basketPrice.toFixed(2)}</strong>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </>
      ) : (
        <p className="store-directory-empty">
          No store prices yet. Add a price to a product and stores will show up here.
        </p>
      )}
    </section>
  );
}

export default StoreDetails;
