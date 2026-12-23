// Trang chi tiết job Big Data dùng chung cho Hadoop và Spark:
// danh sách job → bấm vào xem kết quả (bảng + biểu đồ cột).
import { useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { useApi } from '../api/client.js'
import { Loading, ErrorBlock, Empty } from '../components/StateBlocks.jsx'
import { ChartCard, ResultTable } from '../components/ChartCard.jsx'

export default function BigDataResults({ title, subtitle, fetchList, fetchResult, jobIdKey, emptyHint }) {
  const list = useApi(fetchList, [])
  const [selected, setSelected] = useState(null)
  const detail = useApi(selected ? () => fetchResult(selected) : async () => null, [selected])

  if (list.loading) return <Loading />
  if (list.error) return <ErrorBlock message={list.error} onRetry={list.reload} />

  const jobs = list.data.jobs || list.data.analyses || []

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy">{title}</h1>
          <p className="max-w-3xl text-sm text-slate-500">{subtitle}</p>
        </div>
        <button onClick={list.reload} className="rounded-xl border border-slate-300 px-4 py-2 text-sm hover:bg-slate-100">
          Tải lại danh sách
        </button>
      </div>

      {jobs.length === 0 ? (
        <Empty title="Chưa có kết quả" hint={emptyHint} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {jobs.map((j) => {
            const id = j.job_id
            const active = selected === id
            return (
              <button
                key={id}
                onClick={() => setSelected(active ? null : id)}
                className={`rounded-2xl border p-4 text-left shadow-sm transition
                  ${active ? 'border-accent bg-accent-soft' : 'border-slate-200 bg-white hover:border-pastel'}`}
              >
                <div className="text-sm font-semibold text-navy">{j.title || id}</div>
                <div className="mt-1 text-xs text-slate-400">{id}</div>
                <div className="mt-2 flex items-center gap-2 text-xs">
                  <span className="rounded-full bg-pastel-soft px-2 py-0.5 text-navy">{j.rows} dòng</span>
                  <span className="text-slate-400">{(j.generated_at || '').slice(0, 19).replace('T', ' ')}</span>
                </div>
              </button>
            )
          })}
        </div>
      )}

      {selected && (
        detail.loading ? <Loading text="Đang tải kết quả…" /> :
        detail.error ? <ErrorBlock message={detail.error} /> :
        detail.data ? (
          <div className="grid gap-4 lg:grid-cols-2">
            <ChartCard title={detail.data.title} subtitle={detail.data.description}>
              {detail.data.runtime_seconds != null && (
                <p className="mb-2 text-xs text-slate-400">
                  Thời gian chạy: {detail.data.runtime_seconds}s · {detail.data.rows.length} dòng kết quả
                </p>
              )}
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={detail.data.rows} layout="vertical" margin={{ top: 5, right: 30, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey={detail.data.columns?.[0]} tick={{ fontSize: 11 }} width={95} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#0b2341" radius={[0, 6, 6, 0]} barSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
            <ChartCard title="Bảng dữ liệu" subtitle="Kết quả thô từ engine">
              <ResultTable rows={detail.data.rows} columns={detail.data.columns} />
            </ChartCard>
          </div>
        ) : <Empty title="Chưa chọn job" />
      )}
    </div>
  )
}