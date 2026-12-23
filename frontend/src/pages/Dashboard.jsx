// Dashboard — tổng quan: 6 thẻ thống kê + 4 biểu đồ từ API thật.
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { api, useApi } from '../api/client.js'
import StatCard from '../components/StatCard.jsx'
import { Loading, ErrorBlock, Empty } from '../components/StateBlocks.jsx'
import { ChartCard, COLORS } from '../components/ChartCard.jsx'

export default function Dashboard() {
  const overview = useApi(api.overview, [])
  const monthly = useApi(api.monthly, [])
  const category = useApi(api.category, [])
  const status = useApi(api.returnStatus, [])
  const topBooks = useApi(() => api.topBooks(8), [])

  if (overview.loading) return <Loading />
  if (overview.error) return <ErrorBlock message={overview.error} onRetry={overview.reload} />

  const o = overview.data
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy">Dashboard</h1>
        <p className="text-sm text-slate-500">Tổng quan hoạt động thư viện — số liệu từ MongoDB, Hadoop và Spark.</p>
      </div>

      {/* 6 thẻ thống kê chính */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Lượt mượn" value={o.total_borrows} tone="accent" />
        <StatCard label="Độc giả" value={o.total_readers} tone="pastel" />
        <StatCard label="Đầu sách" value={o.total_books} />
        <StatCard label="Tổng tiền phạt" value={o.total_fines} tone="accent" />
        <StatCard label="Đúng hạn" value={o.on_time} tone="pastel" />
        <StatCard label="Trễ hạn" value={o.late + o.not_returned} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Xu hướng mượn theo tháng — đường */}
        <ChartCard title="Xu hướng mượn theo tháng" subtitle="2025-01 → 2025-12">
          {monthly.loading ? <Loading /> : monthly.error ? <ErrorBlock message={monthly.error} /> :
            monthly.data.rows.length === 0 ? <Empty /> : (
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={monthly.data.rows} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                  <Tooltip />
                  <Line type="monotone" dataKey="count" name="Lượt mượn" stroke="#0b2341" strokeWidth={2.5}
                    dot={{ r: 4, fill: '#ffb703' }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
        </ChartCard>

        {/* Mượn theo thể loại — cột ngang */}
        <ChartCard title="Lượt mượn theo thể loại" subtitle="Đối chiếu với kết quả Hadoop MapReduce">
          {category.loading ? <Loading /> : category.error ? <ErrorBlock message={category.error} /> :
            category.data.rows.length === 0 ? <Empty /> : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={category.data.rows} layout="vertical" margin={{ top: 5, right: 25, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
                  <YAxis type="category" dataKey="category" tick={{ fontSize: 12 }} width={85} />
                  <Tooltip />
                  <Bar dataKey="count" name="Lượt mượn" fill="#a9d6e5" radius={[0, 6, 6, 0]} barSize={20} />
                </BarChart>
              </ResponsiveContainer>
            )}
        </ChartCard>

        {/* Trạng thái trả —donut */}
        <ChartCard title="Trạng thái trả sách" subtitle="On_time / Late / Not_returned">
          {status.loading ? <Loading /> : status.error ? <ErrorBlock message={status.error} /> :
            status.data.rows.length === 0 ? <Empty /> : (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie data={status.data.rows} dataKey="count" nameKey="status"
                    innerRadius={55} outerRadius={90} paddingAngle={3}>
                    {status.data.rows.map((entry, i) => (
                      <Cell key={entry.status} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v, n, p) => [`${v} (${p.payload.ratio}%)`, p.payload.status]} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
        </ChartCard>

        {/* Sách mượn nhiều nhất */}
        <ChartCard title="Sách được mượn nhiều nhất" subtitle="Top 8 theo số lượt mượn">
          {topBooks.loading ? <Loading /> : topBooks.error ? <ErrorBlock message={topBooks.error} /> :
            topBooks.data.rows.length === 0 ? <Empty /> : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={topBooks.data.rows} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="book_id" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" name="Lượt mượn" fill="#ffb703" radius={[6, 6, 0, 0]} barSize={28} />
                </BarChart>
              </ResponsiveContainer>
            )}
        </ChartCard>
      </div>
    </div>
  )
}