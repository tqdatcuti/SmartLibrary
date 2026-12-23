"""SmartLibrary — Chạy các bài phân tích PySpark.

Chạy 1 bài:    python bigdata/spark/jobs/run_analysis.py <job_id>
Chạy tất cả:   python bigdata/spark/jobs/run_analysis.py all
                python bigdata/spark/jobs/run_analysis.py --all

Mỗi bài ghi JSON vào bigdata/spark/output/<job_id>.json theo DATA_FORMAT.md.
KHÔNG có fallback Python thuần — thiếu PySpark thì báo lỗi thật.
"""
from __future__ import annotations

import sys
import time
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

# bigdata/spark/jobs -> bigdata/spark -> bigdata -> SmartLibrary (project root)
JOBS_DIR = Path(__file__).resolve().parent
SPARK_ROOT = JOBS_DIR.parent
sys.path.insert(0, str(SPARK_ROOT))

from analysis import JOB_FUNCTIONS  # noqa: E402
from analysis._common import create_spark_session, now_iso, write_json  # noqa: E402

# Thứ tự chạy mặc định khi dùng "all"
ALL_JOBS = [
    "spark_monthly_trend",
    "spark_top_categories",
    "spark_reader_behavior",
    "spark_avg_loan_days",
    "spark_avg_rating",
    "spark_return_status",
    "spark_reader_segments",
]


def in_bang(tieu_de: str, columns: list, rows: list) -> None:
    """In bảng kết quả ra màn hình cho dễ đối chiếu."""
    print("\n" + tieu_de)
    print("  " + " | ".join(columns))
    for dong in rows:
        print("  " + " | ".join(str(dong.get(c, "")) for c in columns))


def chay_1_bai(job_id: str, spark=None) -> dict:
    """Chạy 1 bài phân tích, ghi JSON output, trả về payload."""
    ham = JOB_FUNCTIONS.get(job_id)
    if ham is None:
        raise KeyError(f"Không biết job_id '{job_id}'. Chọn: {', '.join(ALL_JOBS)} hoặc 'all'")

    bat_dau = time.time()
    print(f"\n{'=' * 60}\n▶ Đang chạy: {job_id}")
    payload = ham()  # mỗi hàm tự tạo session nếu cần
    thoi_gian = round(time.time() - bat_dau, 2)

    # Bổ sung metadata theo quy chuẩn DATA_FORMAT.md
    payload["source"] = "spark"
    payload["generated_at"] = now_iso()
    payload["runtime_seconds"] = thoi_gian

    duong_dan = write_json(job_id, payload)
    in_bang(f"✅ {job_id} — {payload.get('title', '')} ({thoi_gian}s)",
            payload["columns"], payload["rows"])
    print(f"   → Đã ghi: {duong_dan}")
    return payload


def main(argv: list) -> int:
    if not argv or argv[0] in ("all", "--all"):
        danh_sach = ALL_JOBS
    elif argv[0] in ("-h", "--help", "help"):
        print(__doc__)
        return 0
    else:
        danh_sach = argv

    loi = []
    for job_id in danh_sach:
        try:
            chay_1_bai(job_id)
        except Exception as exc:
            loi.append((job_id, str(exc)[:200]))
            print(f"❌ {job_id} lỗi: {str(exc)[:200]}")

    # Dừng 1 session chung nếu bài nào tạo ra
    try:
        from pyspark.sql import SparkSession
        SparkSession.getActiveSession() and SparkSession.getActiveSession().stop()
    except Exception:
        pass

    print(f"\n{'=' * 60}")
    print(f"Kết thúc: {len(danh_sach) - len(loi)}/{len(danh_sach)} bài thành công.")
    if loi:
        print("⚠️  Các bài lỗi:")
        for job_id, msg in loi:
            print(f"   - {job_id}: {msg}")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
