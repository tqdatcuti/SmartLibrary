// Khối trạng thái chung: loading / error / empty — dùng cho mọi trang gọi API.
export function Loading({ text = 'Đang tải dữ liệu…' }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-6 text-slate-500">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-pastel border-t-navy" />
      {text}
    </div>
  )
}

export function ErrorBlock({ message, onRetry }) {
  return (
    <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700">
      <div className="font-semibold">Không tải được dữ liệu</div>
      <div className="mt-1 text-sm">{message}</div>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-3 rounded-xl bg-red-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-red-700"
        >
          Thử lại
        </button>
      )}
    </div>
  )
}

export function Empty({ title = 'Chưa có dữ liệu', hint }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">
      <div className="text-3xl">🐧</div>
      <div className="mt-2 font-medium">{title}</div>
      {hint && <div className="mt-1 text-sm text-slate-400">{hint}</div>}
    </div>
  )
}
