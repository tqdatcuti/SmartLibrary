// Khung biểu đồ dùng chung (Recharts) + bảng màu pastel nhất quán.
export const COLORS = ['#0b2341', '#a9d6e5', '#ffb703', '#16345c', '#7fb8cc', '#e9c46a']

export function ChartCard({ title, subtitle, children }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-3">
        <h2 className="font-semibold text-navy">{title}</h2>
        {subtitle && <p className="text-xs text-slate-400">{subtitle}</p>}
      </div>
      {children}
    </div>
  )
}

// Bảng nhỏ hiển thị kết quả dạng rows + columns (dùng cho trang Hadoop/Spark)
export function ResultTable({ rows, columns, maxRows = 20 }) {
  if (!rows || rows.length === 0) return null
  const shown = rows.slice(0, maxRows)
  const cols = columns || Object.keys(shown[0])
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 scroll-thin">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-navy text-white">
            {cols.map((c) => (
              <th key={c} className="px-3 py-2 text-left font-medium capitalize">{c.replaceAll('_', ' ')}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {shown.map((r, i) => (
            <tr key={i} className={i % 2 ? 'bg-slate-50' : 'bg-white'}>
              {cols.map((c) => (
                <td key={c} className="px-3 py-1.5 text-slate-700">
                  {typeof r[c] === 'number' ? r[c].toLocaleString('vi-VN') : String(r[c])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length > maxRows && (
        <div className="border-t border-slate-200 px-3 py-2 text-xs text-slate-400">
          Hiển thị {maxRows}/{rows.length} dòng
        </div>
      )}
    </div>
  )
}