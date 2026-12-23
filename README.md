# SmartLibrary — Đồ án Big Data

Ứng dụng phân tích hành vi mượn/trả sách của thư viện, sử dụng **MongoDB + Hadoop MapReduce (Streaming) + Apache Spark (PySpark)** với frontend **React**, backend **Node.js (Express)**.

Mọi số liệu trên màn hình đều tính từ dữ liệu thật (600 giao dịch trong `23_library.csv`) — không có số liệu hardcode, không có log giả.

---

## 1. Tổng quan dự án

| Mục | Nội dung |
|-----|----------|
| Tên dự án | SmartLibrary |
| Mục đích | Phân tích hành vi mượn/trả sách, hiển thị dashboard thống kê và kết quả xử lý lớn (Hadoop/Spark) |
| Dữ liệu gốc | `23_library.csv` — 600 giao dịch mượn/trả sách (năm 2025) |
| Lưu trữ chính | MongoDB 7 |
| Xử lý batch | Hadoop 3.3.5 (MapReduce Streaming, mapper/reducer Python) |
| Xử lý batch nâng cao | Apache Spark (PySpark, DataFrame API + Spark SQL) |
| Backend API | Node.js + Express + MongoDB driver — 16 endpoint tại `/api` |
| Frontend | React 19 + Vite 6 + Tailwind CSS 4 + Recharts — 7 trang dashboard |

---

## 2. Vai trò của từng thành phần

### MongoDB
Lưu dữ liệu chính để web hiển thị và truy vấn:
- `transactions` — 600 giao dịch mượn/trả
- `readers` — 205 độc giả
- `books` — 323 đầu sách
- `analytics_results` — kết quả phân tích từ Hadoop/Spark
- `system_logs` — nhật ký hệ thống

### Hadoop (MapReduce)
Chạy 4 bài đếm đơn giản bằng MapReduce (mapper phát ra cặp `(tên, 1)`, reducer cộng lại):

| Job | Hadoop tính gì? |
|-----|-----------------|
| `hadoop_category_borrows` | Mỗi thể loại sách được mượn bao nhiêu lần? |
| `hadoop_reader_borrows` | Mỗi độc giả mượn bao nhiêu quyển? |
| `hadoop_return_status` | Sách trả đúng hạn, trả muộn, chưa trả có bao nhiêu? |
| `hadoop_fines` | Mỗi thể loại bị phạt bao nhiêu tiền? |

### Apache Spark (PySpark)
Chạy 7 bài phân tích nâng cao hơn:

| Bài | Spark tính gì? |
|-----|-----------------|
| `spark_monthly_trend` | Lượt mượn thay đổi theo từng tháng |
| `spark_top_categories` | Thể loại sách được mượn nhiều nhất |
| `spark_reader_behavior` | Hành vi theo nhóm độc giả: lượt mượn, điểm đánh giá, tiền phạt, tỉ lệ trả muộn |
| `spark_avg_loan_days` | Trung bình mỗi thể loại cho mượn bao lâu? |
| `spark_avg_rating` | Trung bình mỗi thể loại được chấm mấy sao? |
| `spark_return_status` | Trạng thái trả sách + tỉ lệ phần trăm |
| `spark_reader_segments` | Chia độc giả thành: Ít mượn (44), Trung bình (148), Thường xuyên (13) |

---

## 3. Luồng xử lý dữ liệu

```
23_library.csv (600 giao dịch)
        │
        ├──> MongoDB ──> Web hiển thị dữ liệu gốc
        │
        ├──> Hadoop ──> 4 file JSON kết quả ──┐
        │                                      │
        └──> Spark ───> 7 file JSON kết quả ──┘
                                                │
                                                ▼
                                    Nạp vào MongoDB (collection analytics_results)
                                                │
                                                ▼
                                   Trang Hadoop / Spark trên web
```

---

## 4. Cấu trúc thư mục

```
big data/
├── 23_library.csv                 # Dữ liệu gốc (600 giao dịch, 2025)
├── HADOOP_VA_SPARK_TRONG_PROJECT.md # Giải thích vai trò Hadoop/Spark trong dự án
├── LOGO/                          # Logo dự án (wordmark, mascot, primary logo)
├── scripts/
│   ├── import_data.mjs            # CSV → MongoDB (đọc file CSV, nạp vào DB)
│   └── load_results.mjs           # JSON output Hadoop/Spark → analytics_results
└── SmartLibrary/                  # Mã nguồn chính của ứng dụng web
    ├── data/23_library.csv        # Bản sao dữ liệu gốc dùng cho backend
    ├── backend/                   # Node.js + Express API
    │   ├── src/
    │   │   ├── app.js             # Tạo Express app
    │   │   ├── server.js          # Khởi chạy server cổng 8000
    │   │   ├── config.js          # Cấu hình kết nối MongoDB
    │   │   ├── database/          # Kết nối MongoDB
    │   │   ├── routes/            # health, results, stats, transactions
    │   │   ├── services/          # importService, resultsService
    │   │   └── utils/
    │   ├── package.json
    │   ├── package-lock.json
    │   ├── .env.example
    │   ├── .gitignore
    │   └── test_api.mjs           # Kiểm thử 16 endpoint (npm test)
    ├── bigdata/
    │   ├── hadoop/                # mapper/, reducer/, jobs/, data/, output/
    │   └── spark/                 # analysis/, jobs/, output/, README.md
    ├── frontend/                  # React + Vite + Tailwind + Recharts
    │   ├── src/
    │   │   ├── api/               # Gọi API backend
    │   │   ├── components/        # Sidebar, biểu đồ, bảng...
    │   │   ├── pages/             # 7 trang dashboard
    │   │   ├── App.jsx
    │   │   ├── index.css
    │   │   └── main.jsx
    │   ├── public/
    │   ├── dist/
    │   ├── index.html
    │   ├── package.json
    │   └── vite.config.js
    ├── screenshots/               # Ảnh chụp giao diện desktop & mobile
    ├── start web.bat              # Script khởi động toàn bộ web trên Windows
    └── README.md                  # README chi tiết bên trong SmartLibrary/
```

---

## 5. Số liệu đối chiếu (baseline tính trực tiếp từ CSV gốc)

| Chỉ số | Giá trị |
|--------|---------|
| Giao dịch / độc giả / đầu sách | 600 / 205 / 323 |
| Tổng tiền phạt | 15.900.000 |
| Trả đúng hạn / Trả muộn / Chưa trả | 393 / 156 / 51 |
| Thể loại: Ngoại ngữ / Kinh tế / CNTT / Kỹ năng / Khoa học / Văn học | 116 / 109 / 106 / 102 / 86 / 81 |
| Rating trung bình / Thời gian mượn trung bình | 3.11 / 25.92 |

Kết quả Hadoop và Spark phải khớp các số trên.

---

## 6. API Backend (16 endpoint)

Chạy trên `http://localhost:8000/api`:

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| GET | `/api/health` | Kiểm tra tình trạng server |
| GET | `/health` | Health check ngắn |
| GET | `/api/stats/overview` | Tổng quan số liệu (600 giao dịch, 205 độc giả, 323 sách, phạt, trạng thái trả, rating, thời gian mượn) |
| GET | `/api/stats/monthly` | Thống kê lượt mượn theo tháng |
| GET | `/api/stats/category` | Thống kê theo thể loại sách |
| GET | `/api/stats/reader-type` | Thống kê theo loại độc giả |
| GET | `/api/stats/return-status` | Thống kê trạng thái trả sách |
| GET | `/api/stats/fines` | Thống kê tiền phạt |
| GET | `/api/stats/top-books?limit=10` | Top sách được mượn nhiều nhất |
| GET | `/api/transactions?page=1&page_size=5` | Danh sách giao dịch (phân trang) |
| GET | `/api/transactions/{id}` | Chi tiết một giao dịch |
| GET | `/api/hadoop/jobs` | Danh sách 4 job Hadoop |
| GET | `/api/spark/analyses` | Danh sách 7 bài phân tích Spark |
| GET | `/api/hadoop/results/{job_id}` | Kết quả một job Hadoop (ví dụ: `hadoop_category_borrows`, `hadoop_fines`) |
| GET | `/api/spark/results/{job_id}` | Kết quả một bài Spark (ví dụ: `spark_monthly_trend`, `spark_reader_segments`) |
| POST | `/api/results/reload` | Tải lại kết quả Hadoop/Spark vào MongoDB |

---

## 7. Giao diện frontend (7 trang)

| Trang | Mô tả |
|-------|-------|
| Dashboard | 6 thẻ thống kê + 4 biểu đồ tổng quan |
| Quản lý dữ liệu | Bảng giao dịch phân trang (30 trang) |
| Phân tích hành vi | 4 biểu đồ phân tích hành vi độc giả |
| Hadoop MapReduce | Danh sách 4 job + chi tiết từng job (biểu đồ + bảng) |
| Apache Spark | Danh sách 7 bài phân tích + chi tiết từng bài |
| Báo cáo thống kê | 4 bảng thống kê + nút tải CSV |
| Cài đặt | Trạng thái hệ thống, pipeline, thao tác vận hành |

Ảnh chụp giao diện thực tế có sẵn trong thư mục `SmartLibrary/screenshots/` (desktop 1440px và mobile 390px).

---

## 8. Hướng dẫn cài đặt và chạy (Windows)

### Yêu cầu hệ thống
- Node.js LTS (≥18) và npm
- MongoDB 7 (chạy dưới dạng service `mongod` hoặc qua Docker)
- Python (để chạy Hadoop/Spark)
- Hadoop 3.3.5 (cần biến môi trường `HADOOP_HOME` trỏ tới `C:\hadoop-3.3.5`) — chỉ cần cho bước chạy Hadoop
- PySpark (chỉ cần cho bước chạy Spark)

### Bước 1: Khởi động MongoDB
```powershell
# Cách 1: Dùng service có sẵn
net start MongoDB

# Cách 2: Dùng Docker
docker compose up -d
```

### Bước 2: Cài dependencies backend
```powershell
cd SmartLibrary\backend
npm install
cd ..\..
```

### Bước 3: Nạp dữ liệu gốc vào MongoDB
```powershell
node scripts\import_data.mjs
```

### Bước 4: Chạy Hadoop MapReduce (4 job)
```powershell
python SmartLibrary\bigdata\hadoop\jobs\run_all.py
```
*Lưu ý: Đường dẫn project chứa khoảng trắng (`big data`), script `run_job.py` tự chuyển sang tên 8.3 trước khi truyền cho Hadoop.*

### Bước 5: Chạy Spark (7 bài phân tích)
```powershell
python SmartLibrary\bigdata\spark\jobs\run_all.py
```

### Bước 6: Nạp kết quả Hadoop/Spark vào MongoDB
```powershell
node scripts\load_results.mjs
```

### Bước 7: Khởi động Backend API (cổng 8000)
```powershell
cd SmartLibrary\backend
npm start
# Kiểm tra: http://localhost:8000/api/health
cd ..\..
```

### Bước 8: Khởi động Frontend (cổng 5173)
```powershell
cd SmartLibrary\frontend
npm install
npm run dev
# Truy cập: http://localhost:5173
```

### Cách nhanh: Dùng file batch có sẵn
Nhân đúp file `SmartLibrary\start web.bat` — script sẽ tự kiểm tra Node.js, MongoDB, cài dependencies (nếu thiếu), khởi động backend và frontend, rồi mở trình duyệt.

---

## 9. Kiểm thử API

Từ thư mục `SmartLibrary\backend`, chạy:
```powershell
npm test
```
Script `test_api.mjs` sẽ gọi thật 16 endpoint trên HTTP và đối chiếu baseline từ CSV gốc. In ra `✅ TẤT CẢ TEST PASS` nếu mọi endpoint trả về đúng số liệu.

---

## 10. Ghi chú quan trọng dành cho Windows

- Đường dẫn project chứa khoảng trắng (`big data`) → `run_job.py` tự đổi sang tên 8.3 (`GetShortPathNameW`) trước khi truyền cho Hadoop.
- Hadoop Streaming trên Windows bị vỡ quoting của `-mapper "python mapper.py arg"` → dự án dùng wrapper `.cmd` (xem trong `SmartLibrary\bigdata\hadoop\jobs\run_job.py`).
- Nếu chưa có `hadoop-streaming-3.3.5.jar`: copy từ thư mục `share/hadoop/tools/lib` của bản Hadoop cùng phiên bản vào `SmartLibrary\bigdata\hadoop\jobs/` (script tự tìm).
- 600 dòng chưa phải Big Data thật. Hadoop/Spark trong dự án này chủ yếu để demo cách xử lý phân tán và đối chiếu số liệu với MongoDB. Nếu dữ liệu lớn lên hàng triệu/hàng tỉ dòng, cách làm này mới phát huy tác dụng.

---

## 11. Câu nói khi bảo vệ đồ án

> MongoDB lưu và truy vấn dữ liệu cho web. Hadoop dùng MapReduce để đếm lượt mượn, trạng thái trả và tiền phạt. Spark dùng PySpark để tính xu hướng theo tháng, điểm trung bình, thời gian mượn và phân loại độc giả. Kết quả của Hadoop và Spark được nạp lại vào MongoDB để web hiển thị.

---

## 12. Tác giả

Nhóm 1 — Đồ án Big Data.  
Mọi tài liệu bổ sung (báo cáo, kiến trúc, hướng dẫn cài đặt chi tiết) có sẵn bên trong thư mục `SmartLibrary/`.