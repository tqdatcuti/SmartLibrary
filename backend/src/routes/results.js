// SmartLibrary — Route kết quả Hadoop / Spark.
import { Router } from 'express';
import * as resultsService from '../services/resultsService.js';
import { asyncHandler, httpError } from '../utils/http.js';

const router = Router();

router.get('/hadoop/jobs', asyncHandler(async (req, res) => {
  res.json(await resultsService.danhSach('hadoop'));
}));

router.get('/hadoop/results/:job_id', asyncHandler(async (req, res) => {
  const ketQua = await resultsService.chiTiet('hadoop', req.params.job_id);
  if (!ketQua) throw httpError(404, 'Chưa có kết quả Hadoop cho job này');
  res.json(ketQua);
}));

router.get('/spark/analyses', asyncHandler(async (req, res) => {
  res.json(await resultsService.danhSach('spark'));
}));

router.get('/spark/results/:job_id', asyncHandler(async (req, res) => {
  const ketQua = await resultsService.chiTiet('spark', req.params.job_id);
  if (!ketQua) throw httpError(404, 'Chưa có kết quả Spark cho bài này');
  res.json(ketQua);
}));

router.post('/results/reload', asyncHandler(async (req, res) => {
  res.json(await resultsService.napLai());
}));

export default router;
