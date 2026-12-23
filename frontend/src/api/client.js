// SmartLibrary — API client
// Tất cả gọi Backend Node.js Express qua proxy Vite (/api → localhost:8000).
// Không có mock data: mọi số liệu trên màn hình đều từ API thật.

const BASE = '/api'

async function request(path, options = {}) {
  const res = await fetch(BASE + path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) {
    let detail = `HTTP ${res.status}`
    try {
      const body = await res.json()
      if (body.detail) detail = body.detail
    } catch { /* giữ detail mặc định */ }
    throw new Error(detail)
  }
  return res.json()
}

export const api = {
  health: () => request('/health'),
  overview: () => request('/stats/overview'),
  monthly: () => request('/stats/monthly'),
  category: () => request('/stats/category'),
  readerType: () => request('/stats/reader-type'),
  returnStatus: () => request('/stats/return-status'),
  fines: () => request('/stats/fines'),
  topBooks: (limit = 10) => request(`/stats/top-books?limit=${limit}`),
  transactions: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== '' && v != null)
    ).toString()
    return request('/transactions' + (qs ? '?' + qs : ''))
  },
  importCsv: () => request('/transactions/import', { method: 'POST' }),
  hadoopJobs: () => request('/hadoop/jobs'),
  hadoopResult: (jobId) => request(`/hadoop/results/${jobId}`),
  sparkAnalyses: () => request('/spark/analyses'),
  sparkResult: (jobId) => request(`/spark/results/${jobId}`),
  reloadResults: () => request('/results/reload', { method: 'POST' }),
}

// Hook nhỏ: gọi API khi component mount, có loading/error/empty state
import { useEffect, useState, useCallback } from 'react'

export function useApi(fetcher, deps = []) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const reload = useCallback(() => {
    setLoading(true)
    setError(null)
    fetcher()
      .then((d) => setData(d))
      .catch((e) => setError(e.message || String(e)))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  useEffect(reload, [reload])
  return { data, loading, error, reload }
}
