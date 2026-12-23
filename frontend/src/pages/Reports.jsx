// Báo cáo thống kê — tổng hợp số liệu chính + xuất CSV từ dữ liệu API.
import { api, useApi } from '../api/client.js'
import { Loading, ErrorBlock } from '../components/StateBlocks.jsx'

export default function Reports() {
  const overview = useApi(api.overview, [])
  const category = useApi(api.category, [])
  const readerType = useApi(api.readerType, [])
  const status = useApi(api.returnStatus, [])
  const fines = useApi(api.fines, [])
  const monthly = useApi(api.monthly, [])

  if (overview.loading) return <Loading />
  if (overview.error) return <ErrorBlock message={overview.error} onRetry={overview.reload} />

  const o = overview.data

  function downloadCsv(filename, rows) {
    if (!rows || rows.length === 0) return
    const cols = Object.keys(rows[0])
    const escape = (v) => {
      const s = String(v ?? '')
      return /[",\n]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s
    }
    const csv = [cols.join(',')].concat(rows.map((r) => cols.map((c) => escape(r[c])).join(','))).join('\n')
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = filename
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy">Báo cáo thống kê</h1>
        <p className="text-sm text-slate-500">Tổng hợp số liệu chính thức — tải CSV được từ chính dữ liệu API đang hiển thị.</p>
      </div>

      {/* Tóm tắt */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard label="Tổng lượt mượn" value={o.total_borrows} />
        <SummaryCard label="Tổng tiền phạt" value={o.total_fines} />
        <SummaryCard label="Rating trung bình" value={o.avg_rating} decimals={2} />
        <SummaryCard label="Loan days trung bình" value={o.avg_loan_days} decimals={2} />
      </div>

      {/* Bảng + nút tải */}
      <ReportTable title="Lượt mượn theo thể loại" rows={category.data?.rows} onDownload={() => downloadCsv('theo_the_loai.csv', category.data?.rows)} />
      <ReportTable title="Thống kê theo loại độc giả" rows={readerType.data?.rows} onDownload={() => downloadCsv('theo_loai_doc_gia.csv', readerType.data?.rows)} />
      <ReportTable title="Trạng thái trả sách" rows={status.data?.rows} onDownload={() => downloadCsv('trang_thai_tra.csv', status.data?.rows)} />
      <ReportTable title="Xu hướng theo tháng" rows={monthly.data?.rows} onDownload={() => downloadCsv('theo_thang.csv', monthly.data?.rows)} />

      {/* Tiền phạt tổng hợp */}
      {fines.data && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-navy">Tiền phạt</h2>
          <div className="mt-2 grid gap-3 text-sm sm:grid-cols-3">
            <div><span className="text-slate-500">Tổng tiền phạt:</span> <b>{fines.data.total_fines?.toLocaleString('vi-VN')}</b></div>
            <div><span className="text-slate-500">Giao dịch có phạt:</span> <b>{fines.data.fined_transactions?.toLocaleString('vi-VN')}</b></div>
            <div><span className="text-slate-500">Phạt trung bình:</span> <b>{fines.data.avg_fine?.toLocaleString('vi-VN')}</b></div>
          </div>
          <button
            onClick={() => downloadCsv('tien_phat_theo_trang_thai.csv', fines.data.by_status)}
            className="mt-3 rounded-xl bg-navy px-4 py-2 text-sm font-medium text-white hover:bg-navy-light"
          >
            ⬇️ Tải CSV tiền phạt theo trạng thái
          </button>
        </div>
      )}
    </div>
  )
}

function SummaryCard({ label, value, decimals = 0 }) {
  const shown = value == null ? '…'
    : decimals ? Number(value).toFixed(decimals)
    : Number(value).toLocaleString('vi-VN')
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="text-sm text-slate-500">{label}</div>
      <div className="mt-1 text-2xl font-bold text-navy">{shown}</div>
    </div>
  )
}

function ReportTable({ title, rows, onDownload }) {
  if (!rows || rows.length === 0) return null
  const cols = Object.keys(rows[0])
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-semibold text-navy">{title}</h2>
        <button onClick={onDownload} className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-medium hover:bg-slate-100">
          ⬇️ CSV
        </button>
      </div>
      <div className="overflow-x-auto scroll-thin">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-100 text-slate-600">
              {cols.map((c) => (
                <th key={c} className="px-3 py-2 text-left font-medium capitalize">{c.replaceAll('_', ' ')}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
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
      </div>
    </div>
  )
}