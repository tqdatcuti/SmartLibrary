// SmartLibrary — Nghiệp vụ giao dịch & import CSV (Node.js).
import { getDb } from '../database/mongo.js';
import { importCsv } from './importService.js';

function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function danhSach({
  page = 1, page_size = 20, search = '', category = '',
  return_status = '', reader_type = '',
} = {}) {
  const dieuKien = {};
  if (category) dieuKien.category = category;
  if (return_status) dieuKien.return_status = return_status;
  if (reader_type) dieuKien.reader_type = reader_type;
  if (search) {
    // search là chuỗi số hoặc mã DG/BK -> khớp một trong ba cột
    const laSo = /^\d+$/.test(String(search));
    dieuKien.$or = [
      { reader_id: { $regex: escapeRegex(search), $options: 'i' } },
      { book_id: { $regex: escapeRegex(search), $options: 'i' } },
      { transaction_id: laSo ? Number.parseInt(search, 10) : -1 },
    ];
  }

  const trang = Math.max(1, Number.parseInt(page, 10) || 1);
  const kichCo = Math.max(1, Math.min(Number.parseInt(page_size, 10) || 20, 100));
  const col = getDb().collection('transactions');

  const [tong, cacDong] = await Promise.all([
    col.countDocuments(dieuKien),
    col.find(dieuKien, { projection: { _id: 0 } })
      .sort({ transaction_id: 1 })
      .skip((trang - 1) * kichCo)
      .limit(kichCo)
      .toArray(),
  ]);

  return {
    items: cacDong,
    total: tong,
    page: trang,
    page_size: kichCo,
    total_pages: Math.ceil(tong / kichCo),
  };
}

export async function chiTiet(transactionId) {
  const id = Number.parseInt(transactionId, 10);
  if (Number.isNaN(id)) return null;
  return getDb().collection('transactions')
    .findOne({ transaction_id: id }, { projection: { _id: 0 } });
}

/** Import lại toàn bộ từ CSV thật, ghi log hệ thống giống bản Python. */
export async function importLai() {
  const db = getDb();
  let ketQua;
  try {
    ketQua = await importCsv();
  } catch (err) {
    await db.collection('system_logs').insertOne({
      time: new Date(), level: 'ERROR', component: 'api',
      message: `API POST /api/transactions/import — thất bại: ${err.message}`,
    }).catch(() => {});
    throw err;
  }
  await db.collection('system_logs').insertOne({
    time: new Date(), level: 'INFO', component: 'api',
    message: 'API POST /api/transactions/import — thành công',
  });
  return {
    success: true,
    imported: ketQua.imported,
    readers: ketQua.readers,
    books: ketQua.books,
    message: 'Đã import lại dữ liệu từ file CSV gốc',
  };
}
