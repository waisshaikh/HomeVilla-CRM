export default function DataTable({
  columns = [],
  rows = [],
  keyField = 'id',
  onRowClick = null,
  empty = null,
}) {
  if (!rows.length && empty) return empty;

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--hv-border)] bg-[var(--hv-card)]">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[var(--hv-border)] bg-[var(--hv-surface-subtle)]/60">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-3.5 py-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--hv-text-muted)] whitespace-nowrap ${col.headerClassName || ''}`}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--hv-border)]">
            {rows.map((row) => (
              <tr
                key={row[keyField]}
                onClick={() => onRowClick?.(row)}
                className={`${onRowClick ? 'cursor-pointer hover:bg-[var(--hv-surface-subtle)]/50' : ''} transition-colors`}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`px-3.5 py-2.5 text-sm text-[var(--hv-text)] align-middle ${col.cellClassName || ''}`}
                  >
                    {col.render ? col.render(row) : row[col.key] ?? '—'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
