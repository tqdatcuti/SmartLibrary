// SmartLibrary — Cấu hình chung cho Backend Node.js.
//
// Đọc cấu hình từ biến môi trường / file backend/.env,
// có giá trị mặc định để chạy demo ngay bằng `npm start`.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const SRC_DIR = path.dirname(__filename); // backend/src
export const BACKEND_DIR = path.resolve(SRC_DIR, '..'); // backend/
export const BASE_DIR = path.resolve(BACKEND_DIR, '..'); // thư mục dự án

// Nạp backend/.env nếu có (không bắt buộc)
dotenv.config({ path: path.join(BACKEND_DIR, '.env'), quiet: true });

// URI MongoDB — có thể đổi qua env MONGO_URI khi deploy bằng Docker
export const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017';

// Tên database
export const DB_NAME = process.env.DB_NAME || 'smartlibrary_db';

// Server lắng nghe
export const PORT = Number(process.env.PORT || 8000);
export const HOST = process.env.HOST || '127.0.0.1';

// Đường dẫn file CSV gốc và thư mục kết quả Hadoop / Spark
export const CSV_PATH = path.join(BASE_DIR, 'data', '23_library.csv');
export const HADOOP_OUTPUT_DIR = path.join(BASE_DIR, 'bigdata', 'hadoop', 'output');
export const SPARK_OUTPUT_DIR = path.join(BASE_DIR, 'bigdata', 'spark', 'output');
