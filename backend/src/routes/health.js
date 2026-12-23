// SmartLibrary — Route kiểm tra trạng thái hệ thống.
import { Router } from 'express';
import { getDb, pingDb } from '../database/mongo.js';
import { asyncHandler, localIsoSeconds } from '../utils/http.js';

export const healthHandler = asyncHandler(async (req, res) => {
  const [ok, thongBao] = await pingDb();
  let soGiaoDich = null;
  if (ok) soGiaoDich = await getDb().collection('transactions').countDocuments({});
  res.json({
    status: ok ? 'ok' : 'error',
    mongodb: thongBao,
    transactions: soGiaoDich,
    time: localIsoSeconds(),
  });
});

const router = Router();
router.get('/health', healthHandler);

export default router;
