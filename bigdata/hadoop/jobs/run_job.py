"""SmartLibrary — Chạy job Hadoop Streaming thật.

Chạy 1 job:    python bigdata/hadoop/jobs/run_job.py <job_name>
Chạy tất cả:   python bigdata/hadoop/jobs/run_job.py all

job_name: category | reader | return_status | fines

Cách hoạt động:
1. Đọc data/23_library.csv, ghi bản TSV bỏ header vào bigdata/hadoop/data/input.csv.
2. Gọi `hadoop jar hadoop-streaming-3.3.5.jar -input ... -output ... -mapper -reducer`.
3. MapReduce thật: mapper phát (key, 1) hoặc (key, fine) → Hadoop shuffle/sort →
   reducer cộng dồn bằng itertools.groupby.
4. Đọc part file, ghi JSON output/<job_id>.json theo DATA_FORMAT.md.
"""
from __future__ import annotations

import csv
import glob
import json
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

JOBS_DIR = Path(__file__).resolve().parent
HADOOP_ROOT = JOBS_DIR.parent                 # bigdata/hadoop
PROJECT_ROOT = HADOOP_ROOT.parent.parent     # SmartLibrary/
CSV_PATH = PROJECT_ROOT / "data" / "23_library.csv"
DATA_DIR = HADOOP_ROOT / "data"
INPUT_TSV = DATA_DIR / "input.csv"
OUTPUT_BASE = HADOOP_ROOT / "output"

HADOOP_STREAMING_JAR = Path(os.environ.get("HADOOP_HOME", r"C:\hadoop-3.3.5")) / \
    "share/hadoop/tools/lib/hadoop-streaming-3.3.5.jar"

# Tên job -> (file mapper arg, tiêu đề, mô tả, cột kết quả)
JOBS = {
    "category": {
        "job_id": "hadoop_category_borrows",
        "title": "Lượt mượn theo thể loại",
        "description": "MapReduce đếm giao dịch theo category: mapper phát (category, 1), "
                       "Hadoop sort theo key, reducer cộng dồn.",
        "columns": ["category", "value"],
    },
    "reader": {
        "job_id": "hadoop_reader_borrows",
        "title": "Lượt mượn theo độc giả",
        "description": "MapReduce đếm giao dịch theo reader_id: mapper phát (reader_id, 1), "
                       "reducer cộng dồn, sắp giảm dần theo số lượt.",
        "columns": ["reader_id", "value"],
    },
    "return_status": {
        "job_id": "hadoop_return_status",
        "title": "Trạng thái trả sách",
        "description": "MapReduce đếm theo return_status: mapper phát (status, 1), reducer cộng dồn.",
        "columns": ["status", "value"],
    },
    "fines": {
        "job_id": "hadoop_fines",
        "title": "Tiền phạt theo thể loại",
        "description": "MapReduce tổng tiền phạt theo category: mapper phát (category, fine_amount), "
                       "reducer cộng dồn tổng.",
        "columns": ["category", "value"],
    },
}


def chuan_bi_input():
    """Đọc CSV gốc → ghi TSV bỏ header (dùng làm input cho Hadoop)."""
    if not CSV_PATH.exists():
        raise FileNotFoundError("Không tìm thấy dữ liệu gốc: " + str(CSV_PATH))
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    with open(CSV_PATH, "r", encoding="utf-8-sig", newline="") as f_in, \
         open(INPUT_TSV, "w", encoding="utf-8", newline="") as f_out:
        writer = csv.writer(f_out, delimiter="\t", lineterminator="\n")
        for row in csv.reader(f_in):
            if row and row[0] == "transaction_id":
                continue  # bỏ header
            writer.writerow(row)
    print(f"📄 Đã chuẩn bị input: {INPUT_TSV}")


def tim_hadoop_cmd():
    """Tìm lệnh hadoop (hadoop.cmd trên Windows hoặc hadoop trên Linux)."""
    cmd = shutil.which("hadoop") or shutil.which("hadoop.cmd")
    if cmd is None and os.environ.get("HADOOP_HOME"):
        cmd = str(Path(os.environ["HADOOP_HOME"]) / "bin" / "hadoop.cmd")
    if cmd is None:
        raise FileNotFoundError(
            "Không tìm thấy lệnh hadoop. Cài Hadoop và thêm bin vào PATH, "
            "hoặc đặt biến môi trường HADOOP_HOME.")
    return cmd


def duong_dan_ngan(duong_dan: str) -> str:
    r"""Lấy đường dẫn dạng 8.3 (không khoảng trắng) của Windows.

    Hadoop Streaming chạy mapper/reducer qua shell và tách lệnh theo khoảng trắng,
    nên đường dẫn chứa khoảng trắng ("big data") sẽ bị vỡ. Đường dẫn 8.3
    (VD: C:\Users\...\BIGDAT~1\...) giải quyết vấn đề này mà không cần quoting.
    """
    if os.name == "nt":
        try:
            import ctypes
            buf = ctypes.create_unicode_buffer(1024)
            ctypes.windll.kernel32.GetShortPathNameW(duong_dan, buf, 1024)
            if buf.value:
                return buf.value
        except Exception:
            pass
    return duong_dan


def tao_wrapper_cmd(duong_dan_file: Path, duong_dan_py: str, script_py: str,
                    tham_so: str = "") -> None:
    """Tạo file .cmd bọc lệnh Python cho Windows.

    Hadoop Streaming trên Windows tách giá trị -mapper/-reducer theo khoảng trắng
    (kể cả khi bọc nháy kép — cmd.exe剥 nháy và hadoop.cmd nối lại bằng %*),
    nên lệnh "python mapper.py arg" bị vỡ thành nhiều tham số.
    Cách xử lý chuẩn: viết một file .cmd nhỏ chứa lệnh đầy đủ (đường dẫn trong
    file được bọc nháy kép), tham số bài toán gắn thẳng vào file wrapper, rồi
    truyền ĐƯỜNG DẪN FILE .cmd (một token, không khoảng trắng sau khi đổi sang
    8.3) cho -mapper/-reducer. Không dùng -cmdenv vì giá trị n=v cũng bị tách.
    """
    duoi_dong = f' "{tham_so}"' if tham_so else ""
    noi_dung = "@echo off\r\n" + f'"{duong_dan_py}" "{script_py}"{duoi_dong}\r\n'
    duong_dan_file.write_text(noi_dung, encoding="ascii")


def chay_streaming(job_name: str, hadoop: str) -> Path:
    """Chạy 1 job Hadoop Streaming, trả về thư mục output."""
    if not HADOOP_STREAMING_JAR.exists():
        raise FileNotFoundError(
            "Thiếu file streaming jar: " + str(HADOOP_STREAMING_JAR) +
            ". Sao chép từ share/hadoop/tools/lib của bản Hadoop khác (cùng phiên bản).")

    # Lệnh streaming: mapper/reducer là tiến trình Python riêng biệt — đây là MapReduce THẬT,
    # Hadoop quản lý input/output/shuffle/sort, không phải hàm Python gọi hàm Python.
    #
    # Lưu ý quan trọng trên Windows:
    # 1. -D phải đứng NGAY SAU tên jar (StreamJob yêu cầu generic option ở đầu).
    # 2. fs.defaultFS=file:/// + framework=local để chạy local, không cần YARN/HDFS.
    # 3. Đường dẫn chứa khoảng trắng ("big data") được đổi sang dạng 8.3 không
    #    khoảng trắng, vì Hadoop tách lệnh mapper/reducer theo khoảng trắng.
    # 4. Lệnh được build thành MỘT chuỗi và chạy qua cmd.exe /c (shell=True),
    #    với mapper/reducer bọc trong nháy kép nhân đôi ""..."" — cách này đã
    #    kiểm chứng là hoạt động trên Windows (tránh subprocess list2cmdline
    #    làm vỡ quoting khi qua hadoop.cmd).
    OUTPUT_BASE.mkdir(parents=True, exist_ok=True)
    job_id = JOBS[job_name]["job_id"]
    out_dir = Path(duong_dan_ngan(str(OUTPUT_BASE))) / job_id
    if out_dir.exists():
        shutil.rmtree(out_dir)

    mapper_py = duong_dan_ngan(str(HADOOP_ROOT / "mapper" / "mapper.py"))
    reducer_py = duong_dan_ngan(str(HADOOP_ROOT / "reducer" / "reducer.py"))
    python = duong_dan_ngan(sys.executable)

    # Wrapper .cmd: giúp lệnh mapper/reducer không chứa khoảng trắng khi Hadoop
    # tách tham số qua shell trên Windows. Tên bài toán gắn thẳng vào wrapper
    # mapper (argv[1]) — bỏ -cmdenv vì giá trị "n=v" cũng bị tách bởi cmd.exe.
    wrapper_mapper = DATA_DIR / "wrapper_mapper.cmd"
    wrapper_reducer = DATA_DIR / "wrapper_reducer.cmd"
    tao_wrapper_cmd(wrapper_mapper, python, mapper_py, job_name)
    tao_wrapper_cmd(wrapper_reducer, python, reducer_py)

    lenh_str = " ".join([
        duong_dan_ngan(hadoop), "jar", duong_dan_ngan(str(HADOOP_STREAMING_JAR)),
        "-D", "mapreduce.framework.name=local",
        "-D", "fs.defaultFS=file:///",
        "-input", duong_dan_ngan(str(INPUT_TSV)).replace("\\", "/"),
        "-output", duong_dan_ngan(str(out_dir)).replace("\\", "/"),
        "-mapper", duong_dan_ngan(str(wrapper_mapper)),
        "-reducer", duong_dan_ngan(str(wrapper_reducer)),
        "-inputformat", "org.apache.hadoop.mapred.TextInputFormat",
        "-outputformat", "org.apache.hadoop.mapred.TextOutputFormat",
        "-numReduceTasks", "1",
    ])
    print("▶ Lệnh:", lenh_str[:300], "...")
    bat_dau = time.time()
    ket_qua = subprocess.run(lenh_str, capture_output=True, text=True,
                             encoding="utf-8", errors="replace", shell=True)
    thoi_gian = round(time.time() - bat_dau, 2)

    if ket_qua.returncode != 0:
        # Trích các dòng ERROR/Exception từ stderr để dễ debug
        toan_bo = (ket_qua.stderr or ket_qua.stdout or "")
        dong_loi = [ln for ln in toan_bo.splitlines()
                    if "ERROR" in ln or "Exception" in ln or "Error" in ln or "Caused" in ln]
        loibao = "\n".join(dong_loi[:8]) or toan_bo[-1500:]
        raise RuntimeError("Hadoop streaming lỗi (exit {0}):\n{1}".format(
            ket_qua.returncode, loibao))
    print(f"⏱️  Hadoop hoàn tất trong {thoi_gian}s")
    return out_dir, thoi_gian


def doc_ket_qua(out_dir: Path, job_id: str, tieu_de: str, mo_ta: str,
                cot: list, thoi_gian: float) -> dict:
    """Đọc part file của Hadoop, trả về payload JSON theo DATA_FORMAT.md."""
    cac_dong = []
    for part in sorted(glob.glob(str(out_dir / "part-*"))):
        if part.endswith(".crc"):
            continue
        with open(part, "r", encoding="utf-8") as f:
            for line in f:
                line = line.rstrip("\n")
                if not line or "\t" not in line:
                    continue
                key, value = line.split("\t", 1)
                cac_dong.append({cot[0]: key, cot[1]: int(value)})

    # Với job reader: sắp giảm dần theo số lượt cho dễ nhìn
    if job_id == "hadoop_reader_borrows":
        cac_dong.sort(key=lambda d: (-d["value"], d["reader_id"]))

    return {
        "source": "hadoop",
        "job_id": job_id,
        "title": tieu_de,
        "description": mo_ta,
        "generated_at": time.strftime("%Y-%m-%dT%H:%M:%S"),
        "runtime_seconds": thoi_gian,
        "columns": cot,
        "rows": cac_dong,
    }


def chay_1(job_name: str, hadoop: str) -> dict:
    if job_name not in JOBS:
        raise KeyError(f"job_name phải là: {', '.join(JOBS)} hoặc 'all'.")
    info = JOBS[job_name]
    print(f"\n{'=' * 60}\n▶ Job Hadoop: {info['job_id']}")
    out_dir, thoi_gian = chay_streaming(job_name, hadoop)
    payload = doc_ket_qua(out_dir, info["job_id"], info["title"],
                          info["description"], info["columns"], thoi_gian)
    OUTPUT_BASE.mkdir(parents=True, exist_ok=True)
    duong_dan = OUTPUT_BASE / f"{info['job_id']}.json"
    with open(duong_dan, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
    print(f"✅ {info['title']}: {len(payload['rows'])} dòng kết quả → {duong_dan}")
    for d in payload["rows"][:10]:
        print("   ", d)
    return payload


def main(argv: list) -> int:
    if not argv or argv[0] in ("all", "--all", "-h", "--help", "help"):
        if argv and argv[0] in ("-h", "--help", "help"):
            print(__doc__)
            return 0
        danh_sach = list(JOBS)
    else:
        danh_sach = argv

    try:
        hadoop = tim_hadoop_cmd()
        chuan_bi_input()
    except Exception as e:
        print("❌", e)
        print("👉 Hướng dẫn: cài Hadoop, thêm bin vào PATH (hoặc HADOOP_HOME),")
        print("   đảm bảo có hadoop-streaming jar, rồi chạy lại. Chi tiết: bigdata/hadoop/README.md")
        return 1

    loi = []
    for job_name in danh_sach:
        try:
            chay_1(job_name, hadoop)
        except Exception as e:
            loi.append((job_name, str(e)[:300]))
            print(f"❌ {job_name} lỗi: {str(e)[:300]}")

    print(f"\n{'=' * 60}")
    print(f"Kết thúc: {len(danh_sach) - len(loi)}/{len(danh_sach)} job Hadoop thành công.")
    for job_name, msg in loi:
        print(f"   - {job_name}: {msg}")
    return 1 if loi else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
