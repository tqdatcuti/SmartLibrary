"""Chạy cả 4 job Hadoop MapReduce."""
from __future__ import annotations

import sys
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

JOBS_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(JOBS_DIR))

from run_job import main  # noqa: E402

if __name__ == "__main__":
    sys.exit(main(["all"] if not sys.argv[1:] else sys.argv[1:]))
