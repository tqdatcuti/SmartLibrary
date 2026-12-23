# Mapper cho Hadoop Streaming — nhận dòng TSV trên stdin, xuất "key\tvalue" trên stdout.
# Dùng chung cho mọi bài: mỗi mapper chỉ chọn 1-2 cột và phát (emit) cặp key/value.
import csv
import os
import sys
from collections import defaultdict

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

# Tên bài toán: ưu tiên biến môi trường MAPPER_JOB (truyền qua -cmdenv của
# Hadoop Streaming), fallback sang argv[1] khi chạy thử thủ công.
MAPPER_NAME = os.environ.get("MAPPER_JOB") or (sys.argv[1] if len(sys.argv) > 1 else "")

# Chỉ số cột trong CSV TSV: 0 transaction_id, 1 reader_id, 2 book_id, 3 category,
# 4 borrow_date, 5 loan_days, 6 return_status, 7 fine_amount, 8 reader_type, 9 rating
IDX = {"transaction_id": 0, "reader_id": 1, "book_id": 2, "category": 3,
       "borrow_date": 4, "loan_days": 5, "return_status": 6,
       "fine_amount": 7, "reader_type": 8, "rating": 9}

# Định nghĩa: tên mapper -> (chỉ số cột key, chỉ số cột value, kiểu giá trị)
# kiểu 'sum' = cộng dồn số (tiền phạt), mặc định = đếm 1
MAP_CONFIG = {
    "category": (IDX["category"], None, "count"),
    "reader": (IDX["reader_id"], None, "count"),
    "return_status": (IDX["return_status"], None, "count"),
    "fines": (IDX["category"], IDX["fine_amount"], "sum"),
}


def main():
    config = MAP_CONFIG.get(MAPPER_NAME)
    if config is None:
        sys.stderr.write("Mapper không xác định: " + MAPPER_NAME + "\n")
        sys.exit(1)

    key_idx, val_idx, mode = config

    reader = csv.reader(sys.stdin, delimiter="\t")
    for row in reader:
        # Bỏ qua dòng rỗng (header đã được loại khi chuẩn bị input)
        if not row:
            continue
        try:
            if mode == "count":
                sys.stdout.write(row[key_idx] + "\t1\n")
            elif mode == "sum":
                sys.stdout.write(row[key_idx] + "\t" + row[val_idx] + "\n")
        except (IndexError, ValueError) as e:
            sys.stderr.write("Bỏ qua dòng lỗi: " + str(e) + "\n")


if __name__ == "__main__":
    main()
