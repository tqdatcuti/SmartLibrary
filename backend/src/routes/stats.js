// SmartLibrary — Các route thống kê Dashboard.
import { Router } from 'express';
import * as statsService from '../services/statsService.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

router.get('/overview', asyncHandler(async (req, res) => res.json(await statsService.overview())));
router.get('/monthly', asyncHandler(async (req, res) => res.json(await statsService.monthly())));
router.get('/category', asyncHandler(async (req, res) => res.json(await statsService.category())));
router.get('/reader-type', asyncHandler(async (req, res) => res.json(await statsService.readerType())));
router.get('/return-status', asyncHandler(async (req, res) => res.json(await statsService.returnStatus())));
router.get('/fines', asyncHandler(async (req, res) => res.json(await statsService.fines())));
router.get('/top-books', asyncHandler(async (req, res) => res.json(await statsService.topBooks(req.query.limit ?? 10))));

export default router;
