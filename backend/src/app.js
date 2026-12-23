// SmartLibrary — Ứng dụng Express chính (Node.js).
//
// Chạy: npm start   (từ thư mục backend/)  -> http://localhost:8000
import express from 'express';
import cors from 'cors';
import healthRouter, { healthHandler } from './routes/health.js';
import statsRouter from './routes/stats.js';
import transactionsRouter from './routes/transactions.js';
import resultsRouter from './routes/results.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');

  // CORS cho Frontend chạy ở Vite (5173) hoặc CRA (3000).
  // Phản chiếu Origin của request để dev qua proxy hay gọi trực tiếp đều được.
  app.use(cors({ origin: true }));
  app.use(express.json());

  app.get('/', (req, res) => {
    res.json({
      brand: 'SmartLibrary',
      runtime: 'Node.js + Express',
      api: '/api',
    });
  });

  // Alias: một số công cụ gọi thẳng :8000/health (thiếu tiền tố /api)
  app.get('/health', healthHandler);

  app.use('/api', healthRouter);
  app.use('/api/stats', statsRouter);
  app.use('/api/transactions', transactionsRouter);
  app.use('/api', resultsRouter);

  // Route không tồn tại
  app.use((req, res) => {
    res.status(404).json({ detail: 'Không tìm thấy đường dẫn' });
  });

  // Xử lỗi tập trung — frontend đọc message trong field `detail`
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    const status = err.status || 500;
    if (status >= 500) console.error('❌ Lỗi API:', err.message);
    res.status(status).json({ detail: err.message || 'Lỗi máy chủ nội bộ' });
  });

  return app;
}
