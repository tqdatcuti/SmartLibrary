// SmartLibrary — Kết nối MongoDB.
//
// Dùng MỘT MongoClient dùng chung cho toàn bộ ứng dụng (singleton đơn giản).
import { MongoClient } from 'mongodb';
import { MONGO_URI, DB_NAME } from '../config.js';

let client = null;
let db = null;

/** Kết nối MongoDB (chỉ tạo client 1 lần). Trả về đối tượng Database. */
export async function connectDb() {
  if (db) return db;
  client = new MongoClient(MONGO_URI, { serverSelectionTimeoutMS: 5000 });
  await client.connect();
  db = client.db(DB_NAME);
  return db;
}

/** Trả về database smartlibrary_db. Phải gọi connectDb() trước. */
export function getDb() {
  if (!db) throw new Error('Chưa kết nối MongoDB — hãy gọi connectDb() trước');
  return db;
}

/** Kiểm tra MongoDB có phản hồi không. Trả về [ok, message]. */
export async function pingDb() {
  try {
    await connectDb();
    await db.admin().ping();
    return [true, 'MongoDB OK'];
  } catch (err) {
    return [false, err.message];
  }
}

/** Đóng kết nối (dùng khi tắt server / kết thúc test). */
export async function closeDb() {
  if (client) await client.close().catch(() => {});
  client = null;
  db = null;
}
