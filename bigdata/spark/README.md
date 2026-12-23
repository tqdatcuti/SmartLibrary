# bigdata/spark — Apache Spark (PySpark) cho SmartLibrary

Thư mục này chứa **7 bài phân tích dùng PySpark DataFrame API + Spark SQL thật**.
Tuân thủ `project/PROJECT_CONTRACT.md` và `project/DATA_FORMAT.md`:

- Dữ liệu nguồn duy nhất: `data/23_library.csv` (600 dòng).
- **KHÔNG fallback sang Python thuần.** Nếu PySpark lỗi, chương trình in lỗi rõ ràng và thoát — không bịa số liệu.
- Mọi con số được tính ở runtime từ CSV.

---

## 1. Cấu trúc

```
bigdata/spark/
├── README.md                 # file này
├── analysis/
│   ├── __init__.py           # export JOB_FUNCTIONS + 7 hàm
│   ├── _common.py            # helper: SparkSession, đọc CSV, ghi JSON, PATH
│   └── jobs_impl.py          # 7 hàm phân tích (mỗi bài独立于)
├── jobs/
│   ├── run_analysis.py       # CLI: chạy 1 job hoặc 'all'
│   └── run_all.py            # chạy cả 7 bài, 1 SparkSession, tổng hợp
└── output/
    └── <job_id>.json         # kết quả (sinh ra khi chạy)
```

---

## 2. Yêu cầu môi trường

| Thành phần | Phiên bản / ghi chú |
|---|---|
| Python | 3.14.3 (đang dùng) |
| PySpark | `python -m pip install pyspark` (đã cài bản 4.3.0) |
| Java | JDK 17 (`C:\java\jdk-17.0.12`), `JAVA_HOME` trỏ tới đây |
| Windows | Spark cần `winutils.exe`; code tự set `HADOOP_HOME=C:\hadoop-3.3.5` nếu tồn tại |

Nếu chưa có PySpark:

```powershell
python -m pip install pyspark
```

Nếu Spark báo lỗi Java trên Windows, đặt biến môi trường trước khi chạy:

```powershell
$env:JAVA_HOME = "C:\java\jdk-17.0.12"
$env:HADOOP_HOME = "C:\hadoop-3.3.5"
$env:PATH = "$env:HADOOP_HOME\bin;$env:PATH"
```

Hoặc dùng `PYSPARK_SUBMIT_ARGS`:

```powershell
$env:PYSPARK_SUBMIT_ARGS = "--master local[2] pyspark-shell"
```

---

## 3. Cách chạy

Chạy từ thư mục gốc dự án `SmartLibrary/`:

> Dữ liệu nguồn theo quy chuẩn là `data/23_library.csv`. Nếu trong lúc thiết lập
> workspace file tạm thời nằm ở gốc (`../23_library.csv`), code tự dùng file
> thật đó — không bao giờ tạo dữ liệu giả.

```powershell
# Một bài
python bigdata/spark/jobs/run_analysis.py spark_monthly_trend
python bigdata/spark/jobs/run_analysis.py spark_return_status

# Tất cả (mỗi bài tự tạo SparkSession - chậm hơn)
python bigdata/spark/jobs/run_analysis.py all

# Tất cả (dùng 1 SparkSession - khuyến nghị)
python bigdata/spark/jobs/run_all.py
```

Khi chạy, màn hình in: số dòng CSV, bảng kết quả, số rows, thời gian xử lý (giây) và đường dẫn file JSON.

---

## 4. Cách xử lý từng bài

Tất cả bài đều đọc CSV bằng:
```python
spark.read.option("header","true").option("inferSchema","true").csv("data/23_library.csv")
```

| job_id | Kỹ thuật | Cách xử lý |
|---|---|---|
| `spark_monthly_trend` | DataFrame API | `substring(borrow_date,1,7)` lấy `YYYY-MM` → `groupBy(month).count()` → `orderBy(month)` |
| `spark_top_categories` | DataFrame API | `groupBy(category).count()` → `orderBy(desc(value), category)` |
| `spark_reader_behavior` | DataFrame API | `groupBy(reader_type)`; `borrows=count`, `avg_rating=round(avg(rating),2)`, `total_fines=sum(fine_amount)`, `late_rate=round(sum(when(return_status!='On_time',1).otherwise(0))*100/count,1)` |
| `spark_avg_loan_days` | DataFrame API | `groupBy(category).agg(round(avg(loan_days),2))` |
| `spark_avg_rating` | DataFrame API | `groupBy(category).agg(round(avg(rating),2))` |
| `spark_return_status` | **Spark SQL** | `df.createOrReplaceTempView(...)` → `spark.sql("SELECT return_status AS status, COUNT(*) ... GROUP BY ...")`; kèm `pct = round(count*100/tổng,1)` |
| `spark_reader_segments` | **Spark SQL** | View SQL #1: đếm lượt mượt mỗi `reader_id`; View SQL #2: `CASE WHEN borrows<=1 THEN 'It_xac' WHEN borrows<=5 THEN 'Trung_binh' ELSE 'Thuong_xuyen' END` → `GROUP BY segment, COUNT(*)` |

**Ngưỡng phân nhóm độc giả (`spark_reader_segments`):**
- `borrows <= 1` → `It_xac` (ít xác / thỉnh thoảng)
- `2 <= borrows <= 5` → `Trung_binh`
- `borrows > 5` → `Thuong_xuyen`

Tên segment dùng tiếng Việt không dấu đúng quy chuẩn đề bài.

---

## 5. Cấu trúc output JSON

Mỗi file `bigdata/spark/output/<job_id>.json`:

```json
{
  "source": "spark",
  "job_id": "spark_top_categories",
  "title": "Thể loại được mượn nhiều nhất",
  "description": "...",
  "generated_at": "2026-12-04T10:30:00",
  "columns": ["category", "value"],
  "rows": [ { "category": "CNTT", "value": 105 } ]
}
```

- `generated_at`: `datetime.now().isoformat(timespec="seconds")` (thời điểm chạy thật).
- `ensure_ascii=False`, UTF-8, `indent=2`.
- `value` luôn là số. `late_rate` / `pct` làm tròn 1 chữ số.
- `spark_return_status` có thêm cột `pct` (mở rộng, không vi phạm quy chuẩn tối thiểu `status`, `value`).
- Nếu Spark không chạy được → **không ghi file output**, Backend trả mảng rỗng theo quy chuẩn.

---

## 6. Kiểm thử & đối chiếu

Đối chiếu tổng lượt mượn theo `category` giữa Spark và pandas (pandas chỉ dùng để **kiểm chứng**, không phải để tính kết quả output):

```python
import pandas as pd
df = pd.read_csv("data/23_library.csv", encoding="utf-8-sig")
print(df.groupby("category").size().sum())   # phải = 600
```

Kết quả kiểm thử thật được ghi trong `project/INTEGRATION_LOG.md`.
