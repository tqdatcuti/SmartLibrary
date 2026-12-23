// Quản lý dữ liệu — bảng giao dịch phân trang từ MongoDB + nút import lại CSV.
import { useState } from 'react'
import { api, useApi } from '../api/client.js'
import { Loading, ErrorBlock, Empty } from '../components/StateBlocks.jsx'

const PAGE_SIZE = 20

export default function DataManagement() {
  const [page, setPage] = useState(1)
  const [importing, setImporting] = useState(false)
  const [importMsg, setImportMsg] = useState(null)
  const tx = useApi(() => api.transactions({ page, page_size: PAGE_SIZE }), [page])

  async function importCsv() {
    setImporting(true)
    setImportMsg(null)
    try {
      const r = await api.importCsv()
      setImportMsg(`✅ Import thành công — ${r.inserted ?? r.transactions ?? '?'} giao dịch, ${r.readers ?? '?'} độc giả, ${r.books ?? '?'} đầu sách.`)
      tx.reload()
    } catch (e) {
      setImportMsg(`❌ Import lỗi: ${e.message}`)
    } finally {
      setImporting(false)
    }
  }

  if (tx.loading) return <Loading />
  if (tx.error) return <ErrorBlock message={tx.error} onRetry={tx.reload} />

  const { items, total } = tx.data
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const cols = ['transaction_id', 'reader_id', 'book_id', 'category', 'borrow_date', 'loan_days', 'return_status', 'fine_amount', 'reader_type', 'rating']

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy">Quản lý dữ liệu</h1>
          <p className="text-sm text-slate-500">{total.toLocaleString('vi-VN')} giao dịch trong MongoDB (collections: transactions, readers, books).</p>
        </div>
        <div className="flex items-center gap-3">
          {importMsg && <span className="text-sm">{importMsg}</span>}
          <button
            onClick={importCsv}
            disabled={importing}
            className="rounded-xl bg-navy px-4 py-2 text-sm font-medium text-white hover:bg-navy-light disabled:opacity-50"
          >
            {importing ? 'Đang import…' : 'Import lại CSV'}
          </button>
        </div>
      </div>

      {items.length === 0 ? <Empty /> : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm scroll-thin">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-navy text-white">
                {cols.map((c) => (
                  <th key={c} className="px-3 py-2.5 text-left font-medium capitalize whitespace-nowrap">{c.replaceAll('_', ' ')}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((r, i) => (
                <tr key={r.transaction_id} className={i % 2 ? 'bg-slate-50' : 'bg-white'}>
                  {cols.map((c) => (
                    <td key={c} className="px-3 py-2 text-slate-700 whitespace-nowrap">
                      {c === 'return_status'
                        ? <StatusBadge value={r[c]} />
                        : c === 'borrow_date'
                          ? String(r[c]).slice(0, 10)
                          : typeof r[c] === 'number' ? r[c].toLocaleString('vi-VN') : String(r[c])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Phân trang */}
      <div className="flex items-center justify-between text-sm">
        <span className="text-slate-500">Trang {page}/{totalPages}</span>
        <div className="flex gap-2">
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}
            className="rounded-xl border border-slate-300 px-4 py-1.5 hover:bg-slate-100 disabled:opacity-40">← Trước</button>
          <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages}
            className="rounded-xl border border-slate-300 px-4 py-1.5 hover:bg-slate-100 disabled:opacity-40">Sau →</button>
        </div>
      </div>
    </div>
  )
}

function StatusBadge({ value }) {
  const styles = {
    On_time: 'bg-emerald-100 text-emerald-700',
    Late: 'bg-amber-100 text-amber-700',
    Not_returned: 'bg-red-100 text-red-700',
  }
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[value] || 'bg-slate-100'}`}>{value}</span>
}