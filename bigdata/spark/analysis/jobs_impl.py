"""Implementation of the 7 Spark analyses.

Each public function is self-contained: call it with a Spark DataFrame, with
a SparkSession (it will read the CSV itself), or with neither (it creates a
local SparkSession and reads the CSV). Results are always computed with
PySpark DataFrame API / Spark SQL — there is no pure-Python fallback.
"""

from __future__ import annotations

from pyspark.sql import functions as F

from . import _common

CSV_PATH = _common.CSV_PATH


def _ensure_df(df, spark, job_id):
    """Return (df, spark, owns_session) so each function can run standalone."""
    if df is not None:
        return df, spark, False
    if spark is None:
        spark = _common.create_spark_session(f"SmartLibrary-{job_id}")
    return _common.read_library_csv(spark), spark, True


def _collect(result_df):
    # ROUND() trong Spark SQL có thể trả về Decimal — đổi sang float để JSON serializable
    from decimal import Decimal
    return [
        {k: (float(v) if isinstance(v, Decimal) else v) for k, v in row.asDict().items()}
        for row in result_df.collect()
    ]


# ---------------------------------------------------------------------------
# 1. spark_monthly_trend — DataFrame API
# ---------------------------------------------------------------------------
def spark_monthly_trend(df=None, spark=None):
    """Lượt mượn theo tháng: substring(borrow_date,1,7) → groupBy → orderBy."""
    df, spark, _ = _ensure_df(df, spark, "spark_monthly_trend")
    result_df = (
        df.select(F.substring("borrow_date", 1, 7).alias("month"))
        .groupBy("month")
        .agg(F.count(F.lit(1)).alias("value"))
        .orderBy("month")
    )
    return {
        "job_id": "spark_monthly_trend",
        "title": "Xu hướng mượn theo tháng",
        "description": (
            "Đếm số giao dịch mượn theo tháng (substring borrow_date 1-7), "
            "groupBy month, orderBy month tăng dần — PySpark DataFrame API."
        ),
        "columns": ["month", "value"],
        "rows": _collect(result_df),
    }


# ---------------------------------------------------------------------------
# 2. spark_top_categories — DataFrame API
# ---------------------------------------------------------------------------
def spark_top_categories(df=None, spark=None):
    """Thể loại được mượn nhiều nhất: groupBy category, count, orderBy desc."""
    df, spark, _ = _ensure_df(df, spark, "spark_top_categories")
    result_df = (
        df.groupBy("category")
        .agg(F.count(F.lit(1)).alias("value"))
        .orderBy(F.desc("value"), "category")
    )
    return {
        "job_id": "spark_top_categories",
        "title": "Thể loại được mượn nhiều nhất",
        "description": (
            "Đếm số giao dịch theo category, groupBy category, orderBy value giảm dần "
            "— PySpark DataFrame API."
        ),
        "columns": ["category", "value"],
        "rows": _collect(result_df),
    }


# ---------------------------------------------------------------------------
# 3. spark_reader_behavior — DataFrame API
# ---------------------------------------------------------------------------
def spark_reader_behavior(df=None, spark=None):
    """Hành vi theo reader_type: borrows, avg_rating, total_fines, late_rate."""
    df, spark, _ = _ensure_df(df, spark, "spark_reader_behavior")
    result_df = (
        df.groupBy("reader_type")
        .agg(
            F.count(F.lit(1)).alias("borrows"),
            F.round(F.avg("rating"), 2).alias("avg_rating"),
            F.sum("fine_amount").alias("total_fines"),
            F.round(
                F.sum(
                    F.when(F.col("return_status") != "On_time", F.lit(1)).otherwise(F.lit(0))
                )
                * 100.0
                / F.count(F.lit(1)),
                1,
            ).alias("late_rate"),
        )
        .orderBy(F.desc("borrows"), "reader_type")
    )
    return {
        "job_id": "spark_reader_behavior",
        "title": "Hành vi theo loại độc giả",
        "description": (
            "groupBy reader_type: borrows=count, avg_rating=round(avg(rating),2), "
            "total_fines=sum(fine_amount), "
            "late_rate=round(sum(when return_status!='On_time',1)*100/count,1) "
            "— PySpark DataFrame API."
        ),
        "columns": ["reader_type", "borrows", "late_rate", "avg_rating", "total_fines"],
        "rows": _collect(result_df),
    }


# ---------------------------------------------------------------------------
# 4. spark_avg_loan_days — DataFrame API
# ---------------------------------------------------------------------------
def spark_avg_loan_days(df=None, spark=None):
    """Thời gian mượn trung bình theo thể loại: round(avg(loan_days),2)."""
    df, spark, _ = _ensure_df(df, spark, "spark_avg_loan_days")
    result_df = (
        df.groupBy("category")
        .agg(F.round(F.avg("loan_days"), 2).alias("value"))
        .orderBy(F.desc("value"), "category")
    )
    return {
        "job_id": "spark_avg_loan_days",
        "title": "Thời gian mượn trung bình theo thể loại",
        "description": (
            "Tính round(avg(loan_days),2) theo category, groupBy category — "
            "PySpark DataFrame API."
        ),
        "columns": ["category", "value"],
        "rows": _collect(result_df),
    }


# ---------------------------------------------------------------------------
# 5. spark_avg_rating — DataFrame API
# ---------------------------------------------------------------------------
def spark_avg_rating(df=None, spark=None):
    """Rating trung bình theo thể loại: round(avg(rating),2)."""
    df, spark, _ = _ensure_df(df, spark, "spark_avg_rating")
    result_df = (
        df.groupBy("category")
        .agg(F.round(F.avg("rating"), 2).alias("value"))
        .orderBy(F.desc("value"), "category")
    )
    return {
        "job_id": "spark_avg_rating",
        "title": "Rating trung bình theo thể loại",
        "description": (
            "Tính round(avg(rating),2) theo category, groupBy category — "
            "PySpark DataFrame API."
        ),
        "columns": ["category", "value"],
        "rows": _collect(result_df),
    }


# ---------------------------------------------------------------------------
# 6. spark_return_status — SPARK SQL (temp view + spark.sql)
# ---------------------------------------------------------------------------
def spark_return_status(df=None, spark=None):
    """Đếm theo return_status kèm tỷ lệ %, dùng Spark SQL thật."""
    df, spark, _ = _ensure_df(df, spark, "spark_return_status")
    df.createOrReplaceTempView("spark_return_status_view")

    result_df = spark.sql(
        """
        SELECT return_status AS status,
               COUNT(*) AS value,
               ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM spark_return_status_view), 1) AS pct
        FROM spark_return_status_view
        GROUP BY return_status
        ORDER BY value DESC, status
        """
    )
    return {
        "job_id": "spark_return_status",
        "title": "Trạng thái trả sách (Spark SQL)",
        "description": (
            "createOrReplaceTempView + spark.sql: đếm giao dịch theo return_status "
            "và tỷ lệ phần trăm pct (làm tròn 1 chữ số). "
            "columns gồm status, value, pct (pct là phần mở rộng so với quy chuẩn tối thiểu)."
        ),
        "columns": ["status", "value", "pct"],
        "rows": _collect(result_df),
    }


# ---------------------------------------------------------------------------
# 7. spark_reader_segments — SPARK SQL (temp view + spark.sql)
# ---------------------------------------------------------------------------
def spark_reader_segments(df=None, spark=None):
    """Phân nhóm độc giả theo tần suất mượn, dùng Spark SQL thật.

    Ngưỡng:
      - borrows <= 1        -> 'It_xac'
      - 2 <= borrows <= 5   -> 'Trung_binh'
      - borrows > 5         -> 'Thuong_xuyen'
    """
    df, spark, _ = _ensure_df(df, spark, "spark_reader_segments")
    df.createOrReplaceTempView("spark_reader_segments_raw")

    # Bước 1: số lượt mượn của từng reader_id.
    spark.sql(
        """
        SELECT reader_id, COUNT(*) AS borrows
        FROM spark_reader_segments_raw
        GROUP BY reader_id
        """
    ).createOrReplaceTempView("spark_reader_borrow_counts")

    # Bước 2: gán segment rồi groupBy segment.
    result_df = spark.sql(
        """
        SELECT segment, COUNT(*) AS value
        FROM (
            SELECT reader_id,
                   CASE
                       WHEN borrows <= 1 THEN 'It_xac'
                       WHEN borrows <= 5 THEN 'Trung_binh'
                       ELSE 'Thuong_xuyen'
                   END AS segment
            FROM spark_reader_borrow_counts
        ) t
        GROUP BY segment
        ORDER BY value DESC, segment
        """
    )
    return {
        "job_id": "spark_reader_segments",
        "title": "Phân nhóm độc giả theo tần suất",
        "description": (
            "Spark SQL (createOrReplaceTempView + spark.sql): đếm lượt mượn mỗi reader_id "
            "rồi CASE WHEN theo ngưỡng borrows<=1 -> 'It_xac', 2-5 -> 'Trung_binh', "
            ">5 -> 'Thuong_xuyen'; groupBy segment, count độc giả."
        ),
        "columns": ["segment", "value"],
        "rows": _collect(result_df),
    }
