// Cài đặt — trạng thái hệ thống, thông tin kết nối, nút nạp lại kết quả.
import { useState } from 'react'
import { api, useApi } from '../api/client.js'
import { Loading } from '../components/StateBlocks.jsx'

export default function Settings() {
  const health = useApi(api.health, [])
  const [reloadMsg, setReloadMsg] = useState(null)
  const [reloading, setReloading] = useState(false)

  async function reloadResults() {
    setReloading(true)
    setReloadMsg(null)
    try {
      const r = await api.reloadResults()
      setReloadMsg(`✅ ${r.message}`)
    } catch (e) {
      setReloadMsg(`❌ ${e.message}`)
    } finally {
      setReloading(false)
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-navy">Cài đặt</h1>
        <p className="text-sm text-slate-500">Trạng thái hệ thống và các thao tác bảo trì.</p>
      </div>

      {/* Trạng thái hệ thống */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-navy">Trạng thái hệ thống</h2>
        {health.loading ? <Loading /> : (
          <dl className="mt-3 space-y-2 text-sm">
            <Row k="API Backend" v={health.error ? `❌ ${health.error}` : '🟢 Online'} />
            <Row k="MongoDB" v={health.data?.mongodb || '—'} />
            <Row k="Số giao dịch" v={health.data?.transactions != null ? health.data.transactions.toLocaleString('vi-VN') : '—'} />
            <Row k="Server time" v={health.data?.time || '—'} />
          </dl>
        )}
      </div>

      {/* Thông tin pipeline */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-navy">Pipeline dữ liệu</h2>
        <ol className="mt-3 space-y-2 text-sm text-slate-600 list-decimal list-inside">
          <li><b>CSV gốc</b> — <code className="rounded bg-slate-100 px-1">data/23_library.csv</code> (600 giao dịch, 2025)</li>
          <li><b>MongoDB</b> — <code className="rounded bg-slate-100 px-1">node scripts/import_data.mjs</code> → collections transactions/readers/books</li>
          <li><b>Hadoop MapReduce</b> — <code className="rounded bg-slate-100 px-1">python bigdata/hadoop/jobs/run_all.py</code> → 4 job streaming</li>
          <li><b>Apache Spark</b> — <code className="rounded bg-slate-100 px-1">python bigdata/spark/jobs/run_all.py</code> → 7 bài PySpark</li>
          <li><b>Nạp kết quả</b> — <code className="rounded bg-slate-100 px-1">node scripts/load_results.mjs</code> (hoặc nút bên dưới)</li>
        </ol>
      </div>

      {/* Thao tác */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-navy">Thao tác</h2>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            onClick={reloadResults}
            disabled={reloading}
            className="rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-navy hover:brightness-95 disabled:opacity-50"
          >
            {reloading ? 'Đang nạp…' : '📥 Nạp lại kết quả Hadoop/Spark từ JSON'}
          </button>
          {reloadMsg && <span className="text-sm">{reloadMsg}</span>}
        </div>
      </div>

      {/*Versions */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500 shadow-sm">
        <h2 className="font-semibold text-navy">Công nghệ</h2>
        <ul className="mt-2 grid gap-1 sm:grid-cols-2">
          <li>⚛️ React 19 + Vite 6 + Tailwind CSS 4</li>
          <li>📊 Recharts 2</li>
          <li>🟢 Node.js + Express + MongoDB driver</li>
          <li>🍃 MongoDB 7</li>
          <li>🐘 Hadoop 3.3.5 (Streaming)</li>
          <li>⚡ Apache Spark (PySpark)</li>
        </ul>
      </div>
    </div>
  )
}

function Row({ k, v }) {
  return (
    <div className="flex justify-between border-b border-slate-100 py-1.5">
      <dt className="text-slate-500">{k}</dt>
      <dd className="font-medium text-navy">{v}</dd>
    </div>
  )
}