export default function AdminDataTable({ columns, rows, search = '' }) {
  const query = String(search ?? '').trim().toLowerCase();
  const safeRows = Array.isArray(rows) ? rows.filter(row => row && typeof row === 'object') : [];
  const visibleRows = safeRows.filter(row => Object.values(row).some(value => String(value ?? '').toLowerCase().includes(query)));

  return (
    <div className="table-wrap">
      <table className="admin-table">
        <thead><tr>{columns.map(column => <th key={column.key}>{column.label}</th>)}</tr></thead>
        <tbody>
          {visibleRows.map((row, index) => (
            <tr key={`${row.name ?? row.product ?? row.email}-${index}`}>
              {columns.map(column => <td key={column.key}>{column.render ? column.render(row[column.key], row) : row[column.key]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      {visibleRows.length === 0 && <p className="empty-state">No records match your search.</p>}
    </div>
  );
}
