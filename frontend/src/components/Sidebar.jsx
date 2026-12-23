// Sidebar — điều hướng chính, có logo SmartLibrary có sẵn trong workspace.
const MENU = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'data', label: 'Quản lý dữ liệu' },
  { id: 'behavior', label: 'Phân tích hành vi' },
  { id: 'hadoop', label: 'Hadoop MapReduce' },
  { id: 'spark', label: 'Apache Spark' },
  { id: 'reports', label: 'Báo cáo thống kê' },
  { id: 'settings', label: 'Cài đặt' },
]

export default function Sidebar({ current, onNavigate }) {
  return (
    <aside className="flex w-64 shrink-0 flex-col bg-navy text-white">
      {/* Logo có sẵn trong workspace (copy từ thư mục LOGO gốc) */}
      <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
        <img
          src="/PENGUIN.png"
          alt="SmartLibrary"
          className="h-11 w-11 rounded-xl bg-white/10 object-contain p-1"
        />
        <div>
          <div className="text-lg font-bold tracking-wide">SmartLibrary</div>
          <div className="text-xs text-pastel">Hệ thống phân tích thư viện</div>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto scroll-thin px-3 py-4">
        {MENU.map((item) => {
          const active = current === item.id
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-left text-sm transition
                ${active
                  ? 'bg-accent font-semibold text-navy'
                  : 'text-slate-200 hover:bg-white/10'}`}
            >
              <span>{item.label}</span>
            </button>
          )
        })}
      </nav>

      <div className="border-t border-white/10 px-5 py-4 text-xs text-slate-400">
        Đồ án Big Data — MongoDB · Hadoop · Spark
      </div>
    </aside>
  )
}
