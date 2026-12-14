function SearchFilter({
  search,
  setSearch,
  ariaLabel = "Search products",
  placeholder = "Search products, categories, or stores..."
}) {
  return (
    <div className="search-filter">
      <span className="search-icon" aria-hidden="true">⌕</span>
      <input
        type="search"
        aria-label={ariaLabel}
        placeholder={placeholder}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
    </div>
  );
}

export default SearchFilter;