# Reducer cho Hadoop Streaming — nhận "key\tvalue" đã sort trên stdin, cộng dồn, xuất ra stdout.
# Dùng itertools.groupby (right reduction) — kỹ thuật MapReduce chuẩn, không giữ toàn bộ trong dict.
import csv
import sys
from itertools import groupby

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")


def main():
    reader = csv.reader(sys.stdin, delimiter="\t")
    # Hadoop đã sort theo key nên groupby hoạt động đúng
    for key, group in groupby(reader, key=lambda row: row[0] if row else ""):
        tong = sum(int(row[1]) for row in group if len(row) > 1 and row[1].strip())
        sys.stdout.write(f"{key}\t{tong}\n")


if __name__ == "__main__":
    main()
