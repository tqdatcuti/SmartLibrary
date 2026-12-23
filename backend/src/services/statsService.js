// SmartLibrary — Các truy vấn thống kê bằng MongoDB aggregation.
//
// MỌI con số được tính từ collection transactions.
// Không hardcode bất kỳ kết quả nào.
import { getDb } from '../database/mongo.js';
import { roundTo } from '../utils/http.js';

const STATUS = ['On_time', 'Late', 'Not_returned'];

export async function overview() {
  const db = getDb();
  const pipeline = [
    {
      $group: {
        _id: null,
        total_borrows: { $sum: 1 },
        total_fines: { $sum: '$fine_amount' },
        on_time: { $sum: { $cond: [{ $eq: ['$return_status', 'On_time'] }, 1, 0] } },
        late: { $sum: { $cond: [{ $eq: ['$return_status', 'Late'] }, 1, 0] } },
        not_returned: { $sum: { $cond: [{ $eq: ['$return_status', 'Not_returned'] }, 1, 0] } },
        tong_rating: { $sum: '$rating' },
        tong_loan_days: { $sum: '$loan_days' },
      },
    },
  ];
  const results = await db.collection('transactions').aggregate(pipeline).toArray();
  if (results.length === 0) {
    return {
      total_borrows: 0, total_readers: 0, total_books: 0, total_fines: 0,
      on_time: 0, late: 0, not_returned: 0, avg_rating: 0, avg_loan_days: 0,
    };
  }
  const r = results[0];
  const n = r.total_borrows || 1;
  return {
    total_borrows: r.total_borrows,
    total_readers: await db.collection('readers').countDocuments({}),
    total_books: await db.collection('books').countDocuments({}),
    total_fines: r.total_fines,
    on_time: r.on_time,
    late: r.late,
    not_returned: r.not_returned,
    avg_rating: roundTo(r.tong_rating / n, 2),
    avg_loan_days: roundTo(r.tong_loan_days / n, 2),
  };
}

export async function monthly() {
  const pipeline = [
    { $project: { month: { $substrBytes: ['$borrow_date', 0, 7] } } },
    { $group: { _id: '$month', count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
    { $project: { _id: 0, month: '$_id', count: 1 } },
  ];
  const rows = await getDb().collection('transactions').aggregate(pipeline).toArray();
  return { rows };
}

export async function category() {
  const pipeline = [
    { $group: { _id: '$category', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $project: { _id: 0, category: '$_id', count: 1 } },
  ];
  const rows = await getDb().collection('transactions').aggregate(pipeline).toArray();
  return { rows };
}

export async function readerType() {
  const pipeline = [
    {
      $group: {
        _id: '$reader_type',
        borrows: { $sum: 1 },
        tong_rating: { $sum: '$rating' },
        khong_dung_han: {
          $sum: { $cond: [{ $ne: ['$return_status', 'On_time'] }, 1, 0] },
        },
        total_fines: { $sum: '$fine_amount' },
      },
    },
    {
      $project: {
        _id: 0,
        reader_type: '$_id',
        borrows: 1,
        avg_rating: { $round: [{ $divide: ['$tong_rating', '$borrows'] }, 2] },
        late_rate: {
          $round: [{ $multiply: [{ $divide: ['$khong_dung_han', '$borrows'] }, 100] }, 1],
        },
        total_fines: 1,
      },
    },
    { $sort: { borrows: -1 } },
  ];
  const rows = await getDb().collection('transactions').aggregate(pipeline).toArray();
  return { rows };
}

export async function returnStatus() {
  const col = getDb().collection('transactions');
  const total = (await col.countDocuments({})) || 1;
  const pipeline = [
    { $group: { _id: '$return_status', count: { $sum: 1 } } },
    {
      $project: {
        _id: 0,
        status: '$_id',
        count: 1,
        ratio: { $round: [{ $multiply: [{ $divide: ['$count', total] }, 100] }, 1] },
      },
    },
    { $sort: { count: -1 } },
  ];
  const rows = await col.aggregate(pipeline).toArray();
  return { rows };
}

export async function fines() {
  const col = getDb().collection('transactions');
  const pipeline = [
    {
      $group: {
        _id: null,
        total_fines: { $sum: '$fine_amount' },
        fined_transactions: { $sum: { $cond: [{ $gt: ['$fine_amount', 0] }, 1, 0] } },
      },
    },
  ];
  const results = await col.aggregate(pipeline).toArray();
  const r = results[0] || { total_fines: 0, fined_transactions: 0 };
  const byStatus = await col.aggregate([
    { $group: { _id: '$return_status', total: { $sum: '$fine_amount' } } },
    { $project: { _id: 0, status: '$_id', total: 1 } },
    { $sort: { total: -1 } },
  ]).toArray();
  return {
    total_fines: r.total_fines,
    fined_transactions: r.fined_transactions,
    avg_fine: r.fined_transactions ? roundTo(r.total_fines / r.fined_transactions, 2) : 0,
    by_status: byStatus,
  };
}

export async function topBooks(limit = 10) {
  const parsed = Number.parseInt(limit, 10);
  const gioi_han = Math.max(1, Math.min(Number.isNaN(parsed) ? 10 : parsed, 50));
  const pipeline = [
    { $group: { _id: '$book_id', count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } },
    { $limit: gioi_han },
    { $project: { _id: 0, book_id: '$_id', count: 1 } },
  ];
  const rows = await getDb().collection('transactions').aggregate(pipeline).toArray();
  return { rows };
}

export { STATUS };
