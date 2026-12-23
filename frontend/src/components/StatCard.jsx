// Thẻ thống kê nhỏ dùng trên Dashboard
export default function StatCard({ label, value, tone = 'default' }) {
  const tones = {
    default: 'bg-white border-slate-200',
    accent: 'bg-accent-soft border-accent/40',
    pastel: 'bg-pastel-soft border-pastel/60',
  }
  return (
    <div className={`rounded-2xl border p-4 shadow-sm ${tones[tone] || tones.default}`}>
      <div className="flex items-center justify-between">
        <span className="text-sm text-slate-500">{label}</span>
      </div>
      <div className="mt-2 text-2xl font-bold text-navy">
        {value == null ? '…' : typeof value === 'number' ? value.toLocaleString('vi-VN') : value}
      </div>
    </div>
  )
}
