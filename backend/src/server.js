// SmartLibrary — Điểm khởi động Backend Node.js.
//
// Chạy: npm start          (node src/server.js)
//       npm run dev        (node --watch src/server.js — tự khởi động lại khi sửa)
import { createApp } from './app.js';
import { PORT, HOST } from './config.js';
import { pingDb, closeDb } from './database/mongo.js';

const app = createApp();

const [ok, thongBao] = await pingDb();
console.log('SmartLibrary API (Node.js) — MongoDB:', ok ? 'OK' : thongBao);

const server = app.listen(PORT, HOST, () => {
  console.log(`🚀 Server chạy tại http://${HOST}:${PORT}  (API docs: /api/health)`);
});

async function shutdown(signal) {
  console.log(`\nĐang tắt server (${signal})...`);
  server.close(async () => {
    await closeDb();
    process.exit(0);
  });
  // Phòng trường hợp còn kết nối treo
  setTimeout(() => process.exit(0), 5000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
