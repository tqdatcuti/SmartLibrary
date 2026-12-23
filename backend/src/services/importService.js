// SmartLibrary — Import dữ liệu CSV vào MongoDB (bản Node.js).
//
// Dữ liệu gốc data/23_library.csv được bảo toàn, chỉ đọc.
// Tương đương scripts/import_data.py bản Python.
import fs from 'node:fs/promises';
import { getDb, pingDb } from '../database/mongo.js';
import { CSV_PATH } from '../config.js';
import { roundTo } from '../utils/http.js';

/**
 * Parser CSV nhỏ gọn, hỗ trợ field có dấu nháy kép (") và dấu phẩy trong nháy.
 * Trả về mảng object theo header của file.
 */
function parseCsv(text) {
  const content = text.replace(/^\uFEFF/, ''); // bỏ BOM nếu có (utf-8-sig)
  const records = [];
  let field = '';
  let row = [];
  let inQuotes = false;

  for (let i = 0; i < content.length; i += 1) {
    const ch = content[i];
    if (inQuotes) {
      if (ch === '"') {
        if (content[i + 1] === '"') { field += '"'; i += 1; } // "" -> "
        else inQuotes = false;
      } else field += ch;
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field); field = '';
    } else if (ch === '\n') {
      row.push(field); field = '';
      records.push(row); row = [];
    } else if (ch !== '\r') {
      field += ch;
    }
  }
  if (field !== '' || row.length > 0) { row.push(field); records.push(row); }

  const clean = records.filter((r) => !(r.length === 1 && r[0] === ''));
  if (clean.length === 0) return [];
  const headers = clean[0];
  return clean.slice(1).map((cols) => {
    const obj = {};
    headers.forEach((h, idx) => { obj[h] = cols[idx] ?? ''; });
    return obj;
  });
}

export async function readCsvTransactions() {
  const text = await fs.readFile(CSV_PATH, 'utf8');
  return parseCsv(text).map((dong) => ({
    ...dong,
    transaction_id: Number.parseInt(dong.transaction_id, 10),
    loan_days: Number.parseInt(dong.loan_days, 10),
    fine_amount: Number.parseInt(dong.fine_amount, 10),
    rating: Number.parseInt(dong.rating, 10),
  }));
}

async function ghiLog(db, level, message) {
  await db.collection('system_logs').insertOne({
    time: new Date(), level, component: 'import', message,
  });
}

async function taoIndex(db) {
  const col = db.collection('transactions');
  await col.createIndex({ transaction_id: 1 }, { unique: true });
  for (const cot of ['category', 'reader_id', 'return_status', 'reader_type', 'borrow_date']) {
    await col.createIndex({ [cot]: 1 });
  }
}

/** Sinh collection readers TỪ DỮ LIỆU THẬT, không bịa thông tin. */
async function dongBoReaders(db, transactions) {
  const thongKe = new Map();
  for (const d of transactions) {
    if (!thongKe.has(d.reader_id)) {
      thongKe.set(d.reader_id, {
        reader_id: d.reader_id, reader_type: d.reader_type, total_borrows: 0, total_fines: 0,
      });
    }
    const info = thongKe.get(d.reader_id);
    info.total_borrows += 1;
    info.total_fines += d.fine_amount;
  }
  const col = db.collection('readers');
  await col.deleteMany({});
  if (thongKe.size > 0) await col.insertMany([...thongKe.values()]);
  return thongKe.size;
}

/** Sinh collection books TỪ DỮ LIỆU THẬT, không có tên sách/tác giả. */
async function dongBoBooks(db, transactions) {
  const thongKe = new Map();
  for (const d of transactions) {
    if (!thongKe.has(d.book_id)) {
      thongKe.set(d.book_id, {
        book_id: d.book_id, category: d.category, total_borrows: 0, _tong_rating: 0,
      });
    }
    const info = thongKe.get(d.book_id);
    info.total_borrows += 1;
    info._tong_rating += d.rating;
  }
  const danhSach = [...thongKe.values()].map((info) => ({
    book_id: info.book_id,
    category: info.category,
    total_borrows: info.total_borrows,
    avg_rating: roundTo(info._tong_rating / info.total_borrows, 2),
  }));
  const col = db.collection('books');
  await col.deleteMany({});
  if (danhSach.length > 0) await col.insertMany(danhSach);
  return danhSach.length;
}

/**
 * Import toàn bộ CSV vào MongoDB (drop + insert lại, giống bản Python).
 * Trả về { imported, readers, books }.
 */
export async function importCsv() {
  const [ok, thongBao] = await pingDb();
  if (!ok) throw new Error(`Không kết nối được MongoDB: ${thongBao}`);

  const duLieu = await readCsvTransactions();
  if (duLieu.length === 0) throw new Error(`CSV rỗng hoặc không tìm thấy file: ${CSV_PATH}`);

  const db = getDb();
  const col = db.collection('transactions');
  await col.drop().catch(() => {}); // collection chưa tồn tại thì bỏ qua
  await col.insertMany(duLieu);
  await taoIndex(db);

  const soDocGia = await dongBoReaders(db, duLieu);
  const soSach = await dongBoBooks(db, duLieu);

  await ghiLog(db, 'INFO',
    `Đã import ${duLieu.length} giao dịch, ${soDocGia} độc giả, ${soSach} mã sách từ CSV`);

  return { imported: duLieu.length, readers: soDocGia, books: soSach };
}
