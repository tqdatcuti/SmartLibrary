// Hadoop MapReduce — danh sách job + kết quả thật từ Hadoop Streaming.
import { api } from '../api/client.js'
import BigDataResults from '../components/BigDataResults.jsx'

export default function HadoopPage() {
  return (
    <BigDataResults
      title="Hadoop MapReduce"
      subtitle="4 job MapReduce thật chạy qua Hadoop Streaming 3.3.5 (mapper/reducer là tiến trình Python riêng, Hadoop quản lý split → map → shuffle → sort → reduce). Chạy lại bằng: python bigdata/hadoop/jobs/run_all.py"
      fetchList={api.hadoopJobs}
      fetchResult={api.hadoopResult}
      jobIdKey="job_id"
      emptyHint='Chạy "python bigdata/hadoop/jobs/run_all.py" rồi bấm tải lại'
    />
  )
}