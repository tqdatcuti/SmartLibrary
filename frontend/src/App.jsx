// SmartLibrary — Khung ứng dụng: Sidebar + điều hướng giữa các trang.
// Điều hướng bằng state đơn giản (không cần react-router cho đồ án sinh viên).
import { useState } from 'react'
import Sidebar from './components/Sidebar.jsx'
import Dashboard from './pages/Dashboard.jsx'
import DataManagement from './pages/DataManagement.jsx'
import Behavior from './pages/Behavior.jsx'
import HadoopPage from './pages/HadoopPage.jsx'
import SparkPage from './pages/SparkPage.jsx'
import Reports from './pages/Reports.jsx'
import Settings from './pages/Settings.jsx'

const PAGES = {
  dashboard: { label: 'Dashboard', component: Dashboard },
  data: { label: 'Quản lý dữ liệu', component: DataManagement },
  behavior: { label: 'Phân tích hành vi', component: Behavior },
  hadoop: { label: 'Hadoop MapReduce', component: HadoopPage },
  spark: { label: 'Apache Spark', component: SparkPage },
  reports: { label: 'Báo cáo thống kê', component: Reports },
  settings: { label: 'Cài đặt', component: Settings },
}

export default function App() {
  const [page, setPage] = useState('dashboard')
  const Active = PAGES[page].component

  return (
    <div className="flex h-full">
      <Sidebar current={page} onNavigate={setPage} />
      <main className="flex-1 overflow-y-auto scroll-thin">
        <div className="mx-auto max-w-7xl p-6 lg:p-8">
          <Active onNavigate={setPage} />
        </div>
      </main>
    </div>
  )
}
