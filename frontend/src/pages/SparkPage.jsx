// Apache Spark — 7 bài phân tích PySpark (5 DataFrame API + 2 Spark SQL).
import { api } from '../api/client.js'
import BigDataResults from '../components/BigDataResults.jsx'

export default function SparkPage() {
  return (
    <BigDataResults
      title="Apache Spark"
      subtitle="7 bài phân tích PySpark 4.x trên cùng bộ dữ liệu: 5 bài DataFrame API (monthly trend, top categories, avg rating, avg loan days, reader behavior) và 2 bài Spark SQL (return status, reader segments). Chạy lại bằng: python bigdata/spark/jobs/run_all.py"
      fetchList={api.sparkAnalyses}
      fetchResult={api.sparkResult}
      jobIdKey="job_id"
      emptyHint='Chạy "python bigdata/spark/jobs/run_all.py" rồi bấm tải lại'
    />
  )
}