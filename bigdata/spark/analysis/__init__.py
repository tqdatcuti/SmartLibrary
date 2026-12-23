"""7 bài phân tích Spark cho SmartLibrary / SmartLibrary.

Mỗi bài là một hàm độc lập. Dùng PySpark DataFrame API + Spark SQL thật.
Không fallback sang Python thuần.
"""

from . import _common
from .jobs_impl import (
    spark_monthly_trend,
    spark_top_categories,
    spark_reader_behavior,
    spark_avg_loan_days,
    spark_avg_rating,
    spark_return_status,
    spark_reader_segments,
)

JOB_FUNCTIONS = {
    "spark_monthly_trend": spark_monthly_trend,
    "spark_top_categories": spark_top_categories,
    "spark_reader_behavior": spark_reader_behavior,
    "spark_avg_loan_days": spark_avg_loan_days,
    "spark_avg_rating": spark_avg_rating,
    "spark_return_status": spark_return_status,
    "spark_reader_segments": spark_reader_segments,
}

__all__ = [
    "_common",
    "JOB_FUNCTIONS",
    "spark_monthly_trend",
    "spark_top_categories",
    "spark_reader_behavior",
    "spark_avg_loan_days",
    "spark_avg_rating",
    "spark_return_status",
    "spark_reader_segments",
]
