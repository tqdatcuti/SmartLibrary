// SmartLibrary — Kiểm thử thật các API endpoint trên HTTP thật
// (mở server ở cổng ngẫu nhiên rồi gọi fetch — không phải log giả).
//
// Chạy: npm test    (từ thư mục backend/) — cần MongoDB đang chạy.
import { createApp } from './src/app.js';
import { connectDb, closeDb } from './src/database/mongo.js';

await connectDb();
const server = createApp().listen(0, '127.0.0.1');
await new Promise((resolve) => server.once('listening', resolve));
const base = `http://127.0.0.1:${server.address().port}`;

const endpoints = [
  ['GET', '/api/health'],
  ['GET', '/health'],
  ['GET', '/api/stats/overview'],
  ['GET', '/api/stats/monthly'],
  ['GET', '/api/stats/category'],
  ['GET', '/api/stats/reader-type'],
  ['GET', '/api/stats/return-status'],
  ['GET', '/api/stats/fines'],
  ['GET', '/api/stats/top-books?limit=10'],
  ['GET', '/api/transactions?page=1&page_size=5'],
  ['GET', '/api/transactions/1'],
  ['GET', '/api/hadoop/jobs'],
  ['GET', '/api/spark/analyses'],
  ['GET', '/api/hadoop/results/hadoop_category_borrows'],
  ['GET', '/api/hadoop/results/hadoop_fines'],
  ['GET', '/api/spark/results/spark_monthly_trend'],
  ['GET', '/api/spark/results/spark_reader_segments'],
  ['POST', '/api/results/reload'],
];

let soLoi = 0;
let overview = null;
try {
  for (const [method, path] of endpoints) {
    const res = await fetch(base + path, { method });
    const body = await res.json().catch(() => ({}));
    if (path === '/api/stats/overview') overview = body;
    if (!res.ok) soLoi += 1;
    console.log(`${method.padEnd(4)} ${path.padEnd(45)} -> ${res.status} | ${JSON.stringify(body).slice(0, 120)}`);
  }

  const rootRes = await fetch(base + '/');
  console.log('GET  /'.padEnd(50), '->', rootRes.status, await rootRes.text());

  // Đối chiếu baseline đã tính trực tiếp từ CSV gốc (600 giao dịch 2025)
  const checks = [
    ['total_borrows=600', overview?.total_borrows === 600],
    ['total_readers=205', overview?.total_readers === 205],
    ['total_books=323', overview?.total_books === 323],
    ['total_fines=15900000', overview?.total_fines === 15900000],
    ['on_time=393', overview?.on_time === 393],
    ['late=156', overview?.late === 156],
    ['not_returned=51', overview?.not_returned === 51],
    ['avg_rating=3.11', overview?.avg_rating === 3.11],
    ['avg_loan_days=25.92', overview?.avg_loan_days === 25.92],
  ];
  for (const [label, passed] of checks) {
    if (!passed) soLoi += 1;
    console.log(`${passed ? '✅' : '❌'} baseline ${label}`);
  }
} finally {
  server.close();
  await closeDb();
}

console.log(soLoi === 0 ? '\n✅ TẤT CẢ TEST PASS' : `\n❌ CÓ ${soLoi} TEST FAIL`);
process.exit(soLoi === 0 ? 0 : 1);
