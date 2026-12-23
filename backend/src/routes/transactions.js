// SmartLibrary — Route quản lý giao dịch.
import { Router } from 'express';
import * as transactionService from '../services/transactionService.js';
import { asyncHandler, httpError } from '../utils/http.js';

const router = Router();

// POST /import phải khai trước GET /:transaction_id để không bị bắt nhầm là id
router.post('/import', asyncHandler(async (req, res) => {
  try {
    res.json(await transactionService.importLai());
  } catch {
    throw httpError(500, 'Import thất bại, kiểm tra CSV/MongoDB');
  }
}));

router.get('/', asyncHandler(async (req, res) => {
  res.json(await transactionService.danhSach({
    page: req.query.page,
    page_size: req.query.page_size,
    search: req.query.search || '',
    category: req.query.category || '',
    return_status: req.query.return_status || '',
    reader_type: req.query.reader_type || '',
  }));
}));

router.get('/:transaction_id', asyncHandler(async (req, res) => {
  const ketQua = await transactionService.chiTiet(req.params.transaction_id);
  if (!ketQua) throw httpError(404, 'Không tìm thấy giao dịch');
  res.json(ketQua);
}));

export default router;
