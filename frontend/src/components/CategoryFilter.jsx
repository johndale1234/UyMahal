function CategoryFilter({ category, setCategory, categories = [] }) {
  const availableCategories = ["All", ...categories];

  return (
    <div className="category-filter">
      <label>Category</label>

      <select
        value={category}
        onChange={(e) => setCategory(e.target.value)}
      >
        {availableCategories.map((item) => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
      </select>
    </div>
  );
}

export default CategoryFilter;
