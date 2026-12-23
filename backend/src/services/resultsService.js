// SmartLibrary — Kết quả Hadoop/Spark: đọc danh sách, chi tiết,
// và nạp lại JSON output vào MongoDB (bản Node.js của load_results.py).
import fs from 'node:fs/promises';
import path from 'node:path';
import { getDb, pingDb } from '../database/mongo.js';
import { HADOOP_OUTPUT_DIR, SPARK_OUTPUT_DIR } from '../config.js';

/** Trả về danh sách rút gọn các job theo nguồn ('hadoop' | 'spark'). */
export async function danhSach(source) {
  const cacDong = await getDb().collection('analytics_results')
    .find({ source }, { projection: { _id: 0 } })
    .sort({ generated_at: 1 })
    .toArray();
  const khoa = source === 'hadoop' ? 'jobs' : 'analyses';
  return {
    [khoa]: cacDong.map((d) => ({
      job_id: d.job_id,
      title: d.title || '',
      rows: (d.rows || []).length,
      generated_at: d.generated_at || '',
      source,
    })),
  };
}

/** Trả về đầy đủ 1 kết quả, đã bỏ _id. */
export async function chiTiet(source, jobId) {
  return getDb().collection('analytics_results')
    .findOne({ source, job_id: jobId }, { projection: { _id: 0 } });
}

async function docJsonTrongThuMuc(thuMuc) {
  let cacFile;
  try {
    cacFile = (await fs.readdir(thuMuc))
      .filter((name) => name.endsWith('.json'))
      .sort();
  } catch {
    return [];
  }
  const ketQua = [];
  for (const name of cacFile) {
    try {
      const duLieu = JSON.parse(await fs.readFile(path.join(thuMuc, name), 'utf8'));
      // Chỉ nhận đúng cấu trúc quy chuẩn
      if (['source', 'job_id', 'columns', 'rows'].every((k) => k in duLieu)) {
        ketQua.push(duLieu);
      } else {
        console.warn('⚠️  Bỏ qua file sai cấu trúc:', name);
      }
    } catch (err) {
      console.warn('⚠️  Lỗi đọc file', name, ':', err.message);
    }
  }
  return ketQua;
}

/**
 * Nạp mọi file JSON trong các thư mục output của Hadoop/Spark vào
 * analytics_results, upsert theo khóa (source, job_id) — chạy lại không nhân bản.
 * Trả về số kết quả đã nạp.
 */
export async function loadResults() {
  const [ok, thongBao] = await pingDb();
  if (!ok) throw new Error(`Không kết nối được MongoDB: ${thongBao}`);

  const db = getDb();
  const col = db.collection('analytics_results');
  await col.createIndex({ source: 1, job_id: 1 }, { unique: true });

  const tatCa = [
    ...(await docJsonTrongThuMuc(HADOOP_OUTPUT_DIR)),
    ...(await docJsonTrongThuMuc(SPARK_OUTPUT_DIR)),
  ];

  let soDaNap = 0;
  for (const item of tatCa) {
    // Lưu toàn bộ file JSON (gồm runtime_seconds nếu có) để frontend hiển thị.
    await col.updateOne(
      { source: item.source, job_id: item.job_id },
      { $set: { ...item } },
      { upsert: true },
    );
    soDaNap += 1;
  }

  await db.collection('system_logs').insertOne({
    time: new Date(), level: 'INFO', component: 'load_results',
    message: `Đã nạp/cập nhật ${soDaNap} kết quả phân tích`,
  });

  return soDaNap;
}

/** Nạp lại kết quả từ JSON output (dùng cho API POST /api/results/reload). */
export async function napLai() {
  const so = await loadResults();
  const db = getDb();
  await db.collection('system_logs').insertOne({
    time: new Date(), level: 'INFO', component: 'api',
    message: `API POST /api/results/reload — nạp ${so} kết quả`,
  });
  return {
    success: true,
    loaded: so,
    message: `Đã nạp ${so} kết quả vào MongoDB`,
  };
}
