"""Shared helpers for the SmartLibrary PySpark analyses.

All statistics are computed from ``data/23_library.csv`` at runtime.
There is deliberately NO pure-Python fallback: if PySpark cannot be
imported or started, a clear error is raised instead of faking numbers.
"""

from __future__ import annotations

import json
import os
from datetime import datetime
from pathlib import Path

# bigdata/spark  ->  PROJECT_ROOT = SmartLibrary/
SPARK_ROOT = Path(__file__).resolve().parent.parent
PROJECT_ROOT = SPARK_ROOT.parent.parent
CSV_PATH = PROJECT_ROOT / "data" / "23_library.csv"


def resolve_csv_path() -> Path:
    """Return the single source CSV (real data, never fabricated).

    Contract path is data/23_library.csv. During concurrent workspace setup
    the CSV may temporarily sit at the workspace root; fall back to that real
    file so the analyses can still run. No other data source is accepted.
    """
    if CSV_PATH.exists():
        return CSV_PATH
    fallback = PROJECT_ROOT.parent / "23_library.csv"
    if fallback.exists():
        return fallback
    return CSV_PATH



def _prepare_hadoop_home() -> None:
    """On Windows Spark needs winutils.exe; reuse the Hadoop install from the contract."""
    if os.name != "nt" or os.environ.get("HADOOP_HOME"):
        return
    candidate = Path(r"C:\hadoop-3.3.5")
    if (candidate / "bin" / "winutils.exe").exists():
        os.environ["HADOOP_HOME"] = str(candidate)
        os.environ["PATH"] = str(candidate / "bin") + os.pathsep + os.environ.get("PATH", "")


def create_spark_session(app_name: str = "SmartLibrary-Spark-Analysis"):
    """Create a local SparkSession. Raises RuntimeError if PySpark is unavailable."""
    try:
        from pyspark.sql import SparkSession
    except ImportError as exc:  # pragma: no cover - depends on environment
        raise RuntimeError(
            "PySpark chưa được cài đặt. Hãy chạy: python -m pip install pyspark"
        ) from exc

    _prepare_hadoop_home()

    return (
        SparkSession.builder.appName(app_name)
        .master("local[2]")
        .config("spark.sql.shuffle.partitions", "2")
        .config("spark.ui.enabled", "false")
        .config("spark.driver.host", "127.0.0.1")
        .config("spark.driver.bindAddress", "127.0.0.1")
        .getOrCreate()
    )


def read_library_csv(spark, path: Path | str | None = None):
    """Read the single source-of-truth CSV into a Spark DataFrame."""
    csv_path = Path(path) if path is not None else resolve_csv_path()
    if not csv_path.exists():
        raise FileNotFoundError(f"Không tìm thấy dữ liệu nguồn: {csv_path}")
    return (
        spark.read.option("header", "true")
        .option("inferSchema", "true")
        .csv(str(csv_path))
    )


OUTPUT_DIR = SPARK_ROOT / "output"


def now_iso() -> str:
    return datetime.now().isoformat(timespec="seconds")


def write_json(job_id: str, payload: dict) -> Path:
    """Write one result JSON following project/DATA_FORMAT.md."""
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    out_path = OUTPUT_DIR / f"{job_id}.json"
    with out_path.open("w", encoding="utf-8") as fh:
        json.dump(payload, fh, ensure_ascii=False, indent=2)
    return out_path
