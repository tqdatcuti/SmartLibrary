// Phân tích hành vi — nhóm độc giả, trạng thái trả, tiền phạt theo loại độc giả.
import {
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts'
import { api, useApi } from '../api/client.js'
import { Loading, ErrorBlock, Empty } from '../components/StateBlocks.jsx'
import { ChartCard, COLORS } from '../components/ChartCard.jsx'

export default function Behavior() {
  const readerType = useApi(api.readerType, [])
  const status = useApi(api.returnStatus, [])
  const fines = useApi(api.fines, [])
  const segments = useApi(() => api.sparkResult('spark_reader_segments'), [])

  if (readerType.loading) return <Loading />
  if (readerType.error) return <ErrorBlock message={readerType.error} onRetry={readerType.reload} />

  const rtRows = readerType.data.rows
  const stRows = status.data?.rows || []
  const fRows = fines.data?.by_status || []
  const segRows = segments.data?.rows || []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy">Phân tích hành vi</h1>
        <p className="text-sm text-slate-500">Hành vi mượn trả theo loại độc giả, trạng thái và tần suất — số liệu tính từ MongoDB + Spark.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Theo loại độc giả: lượt mượn + phạt + đánh giá */}
        <ChartCard title="Theo loại độc giả" subtitle="Lượt mượn, tỉ lệ trễ hạn, điểm đánh giá trung bình">
          {rtRows.length === 0 ? <Empty /> : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={rtRows} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="reader_type" tick={{ fontSize: 12 }} />
                <YAxis yAxisId="left" tick={{ fontSize: 11 }} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} domain={[0, 5]} />
                <Tooltip />
                <Legend />
                <Bar yAxisId="left" dataKey="borrows" name="Lượt mượn" fill="#0b2341" radius={[6, 6, 0, 0]} barSize={36} />
                <Bar yAxisId="left" dataKey="total_fines" name="Tổng tiền phạt" fill="#a9d6e5" radius={[6, 6, 0, 0]} barSize={36} />
                <Bar yAxisId="right" dataKey="avg_rating" name="Rating TB" fill="#ffb703" radius={[6, 6, 0, 0]} barSize={36} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Trạng thái trả —donut */}
        <ChartCard title="Tỉ lệ trạng thái trả" subtitle="On_time / Late / Not_returned">
          {stRows.length === 0 ? <Empty /> : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={stRows} dataKey="count" nameKey="status" innerRadius={55} outerRadius={90} paddingAngle={3}>
                  {stRows.map((e, i) => <Cell key={e.status} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v, n, p) => [`${v} (${p.payload.ratio}%)`, p.payload.status]} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Tiền phạt theo trạng thái */}
        <ChartCard title="Tiền phạt theo trạng thái trả" subtitle="Tổng fine_amount theo từng trạng thái">
          {fRows.length === 0 ? <Empty /> : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={fRows} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="status" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => (v >= 1e6 ? v / 1e6 + 'tr' : v >= 1e3 ? v / 1e3 + 'k' : v)} />
                <Tooltip formatter={(v) => v.toLocaleString('vi-VN')} />
                <Bar dataKey="total" name="Tiền phạt" fill="#ffb703" radius={[6, 6, 0, 0]} barSize={44} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Phân khúc độc giả theo tần suất (Spark SQL) */}
        <ChartCard title="Phân khúc độc giả theo tần suất" subtitle="Spark SQL — CASE WHEN: ≤1 mượn / 2–5 / >5">
          {segments.loading ? <Loading /> : segments.error ? <ErrorBlock message={segments.error} /> :
            segRows.length === 0 ? <Empty hint='Chạy "python bigdata/spark/jobs/run_all.py" rồi reload' /> : (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie data={segRows} dataKey="value" nameKey="segment" innerRadius={55} outerRadius={90} paddingAngle={3}>
                    {segRows.map((e, i) => <Cell key={e.segment} fill={COLORS[(i + 2) % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
        </ChartCard>
      </div>
    </div>
  )
}