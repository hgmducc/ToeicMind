"""Đổi group_id và tên file media (audio, ảnh, clip tách) sang dạng dễ đọc.

    group_id   8ac292c8-6d0c-...           -> t01-p3-32-34-shopping
               p1-q1                       -> t01-p1-01
    audio      audio/job-fa838765-....mp3  -> audio/t01_p3_q32-34.mp3
    image      image/1785035083070-1.png   -> image/t01_p1_q01.png
    clip       audio_split/job-.../job-..._s01.mp3
                                           -> audio_split/t01_p3_q32-34/t01_p3_q32-34_s01.mp3

Mỗi thư mục đề (thư mục chứa *_split.xlsx) được cập nhật đồng bộ:
  - *_split.xlsx: sheet Questions (group_id, audio, image) và Audio_Segments
    (group_id, source_audio, clip_id, clip_audio)
  - file gốc cùng thư mục (vd Test_10.xlsx): group_id, audio, image
  - audio/, image/, audio_split/<tên>/ và clips.json bên trong

Mặc định chỉ xem trước (không đổi gì). Thêm --apply để thực hiện.
Trước khi đổi, tool sao lưu các file xlsx và clips.json vào thư mục --backup
(nằm ngoài thư mục đề) kèm nhật ký; --undo <thư mục nhật ký> để hoàn tác.

    python toeic_rename_ids.py --root "..\\Pass TOEIC"            # xem trước
    python toeic_rename_ids.py --root "..\\Pass TOEIC" --apply    # thực hiện
    python toeic_rename_ids.py --undo "..\\_backup_rename\\20261211-101500"
"""

from __future__ import annotations

import argparse
import csv
import json
import os
import re
import shutil
import time
import sys
from collections import OrderedDict
from datetime import datetime
from pathlib import Path

import openpyxl

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

SINGLE_PARTS = {1, 2, 5}


# ---------------------------------------------------------------- tiện ích

def txt(v) -> str:
    return "" if v is None else str(v).strip()


def slug(v) -> str:
    return re.sub(r"[^a-z0-9]+", "-", txt(v).lower()).strip("-")


def pad_q(n: int) -> str:
    return f"{n:02d}"


def test_prefix(folder: Path) -> str:
    m = re.search(r"(\d+)", folder.name)
    if not m:
        raise ValueError(f"Không đọc được số đề từ tên thư mục: {folder.name}")
    return f"t{int(m.group(1)):02d}"


def header_index(ws) -> dict[str, int]:
    return {txt(c.value): i for i, c in enumerate(ws[1]) if txt(c.value)}


def find_tests(root: Path) -> list[Path]:
    dirs = [root] + sorted(p for p in root.iterdir() if p.is_dir())
    return [d for d in dirs if split_file(d)]


def split_file(folder: Path) -> Path | None:
    files = [p for p in folder.glob("*_split.xlsx") if not p.name.startswith("~$")]
    if len(files) > 1:
        raise ValueError(f"{folder}: có nhiều hơn một file *_split.xlsx: {[p.name for p in files]}")
    return files[0] if files else None


def original_file(folder: Path, split: Path) -> Path | None:
    p = folder / (split.name[: -len("_split.xlsx")] + ".xlsx")
    return p if p.exists() else None


def is_locked(path: Path) -> bool:
    if (path.parent / f"~${path.name}").exists():
        return True
    try:
        with open(path, "r+b"):
            return False
    except OSError:
        return True


# ---------------------------------------------------------------- lập kế hoạch

class Plan:
    def __init__(self, folder: Path):
        self.folder = folder
        self.prefix = test_prefix(folder)
        self.split = split_file(folder)
        self.original = original_file(folder, self.split)
        self.group_map: dict[str, str] = {}   # group_id cũ -> mới
        self.path_map: dict[str, str] = {}    # "audio/x.mp3" cũ -> mới (đường dẫn trong Excel)
        self.stem_map: dict[str, str] = {}    # stem audio cũ -> mới (cho audio_split, clip_id)
        self.renames: list[tuple[Path, Path]] = []
        self.warnings: list[str] = []
        self.rows: list[dict] = []            # cho báo cáo CSV
        self._build()

    def _build(self):
        wb = openpyxl.load_workbook(self.split, read_only=True)
        ws = wb["Questions"]
        ix = header_index(ws)
        for col in ("question_no", "part", "group_id", "group_range", "audio"):
            if col not in ix:
                raise ValueError(f"{self.split.name}: thiếu cột {col}")

        groups: "OrderedDict[str, dict]" = OrderedDict()
        for r in ws.iter_rows(min_row=2, values_only=True):
            if r[ix["question_no"]] is None:
                continue
            gid = txt(r[ix["group_id"]])
            g = groups.setdefault(gid, {"qs": [], "part": None, "range": "", "cat": "",
                                        "audio": set(), "image": []})
            g["qs"].append(int(r[ix["question_no"]]))
            g["part"] = g["part"] or int(r[ix["part"]])
            g["range"] = g["range"] or txt(r[ix["group_range"]])
            if "cat" in ix and not g["cat"]:
                g["cat"] = txt(r[ix["cat"]])
            if txt(r[ix["audio"]]):
                g["audio"].add(txt(r[ix["audio"]]))
            if "image" in ix and txt(r[ix["image"]]) and txt(r[ix["image"]]) not in g["image"]:
                g["image"].append(txt(r[ix["image"]]))
        wb.close()

        used_ids, used_paths = set(), set()
        for old, g in groups.items():
            lo, hi = min(g["qs"]), max(g["qs"])
            if lo == hi:
                new_id = f"{self.prefix}-p{g['part']}-{pad_q(lo)}"
                stem = f"{self.prefix}_p{g['part']}_q{pad_q(lo)}"
            else:
                new_id = f"{self.prefix}-p{g['part']}-{lo}-{hi}"
                if g["cat"] and g["part"] not in SINGLE_PARTS:
                    new_id += f"-{slug(g['cat'])}"
                stem = f"{self.prefix}_p{g['part']}_q{lo}-{hi}"
            if g["range"] and g["range"] != (str(lo) if lo == hi else f"{lo}-{hi}"):
                self.warnings.append(f"Nhóm {old}: group_range '{g['range']}' khác số câu thực tế {lo}-{hi}")
            if new_id in used_ids:
                raise ValueError(f"{self.split.name}: group_id mới bị trùng: {new_id}")
            used_ids.add(new_id)
            self.group_map[old] = new_id

            if len(g["audio"]) > 1:
                raise ValueError(f"{self.split.name}: nhóm {old} có nhiều audio: {sorted(g['audio'])}")
            for ref in g["audio"]:
                self._plan_media(ref, stem, used_paths, is_audio=True)
            for k, ref in enumerate(g["image"]):
                self._plan_media(ref, stem if k == 0 else f"{stem}-{k + 1}", used_paths, is_audio=False)

            self.rows.append({"test": self.folder.name, "group_old": old, "group_new": new_id,
                              "audio_old": "; ".join(sorted(g["audio"])),
                              "audio_new": "; ".join(self.path_map.get(a, a) for a in sorted(g["audio"])),
                              "image_old": "; ".join(g["image"]),
                              "image_new": "; ".join(self.path_map.get(i, i) for i in g["image"])})

        self._check_unreferenced()

    def _plan_media(self, ref: str, stem: str, used: set, is_audio: bool):
        if ref in self.path_map:
            raise ValueError(f"{self.split.name}: file {ref} được dùng cho nhiều nhóm")
        rel = Path(ref.replace("\\", "/"))
        src = self.folder / rel
        new_ref = (rel.parent / f"{stem}{rel.suffix.lower()}").as_posix()
        if new_ref.lower() in used:
            raise ValueError(f"{self.split.name}: tên file mới bị trùng: {new_ref}")
        used.add(new_ref.lower())
        self.path_map[ref] = new_ref
        if ref == new_ref:
            return
        if not src.exists():
            self.warnings.append(f"Không thấy file {ref} trên đĩa (vẫn đổi tham chiếu trong Excel)")
        else:
            self.renames.append((src, self.folder / new_ref))
        if is_audio:
            self.stem_map[rel.stem] = stem
            split_dir = self.folder / "audio_split" / rel.stem
            if split_dir.is_dir():
                for f in sorted(split_dir.iterdir()):
                    if f.name.startswith(rel.stem):
                        self.renames.append((f, split_dir / (stem + f.name[len(rel.stem):])))
                self.renames.append((split_dir, self.folder / "audio_split" / stem))

    def _check_unreferenced(self):
        referenced = {Path(r.replace("\\", "/")).name.lower() for r in self.path_map}
        for sub in ("audio", "image"):
            d = self.folder / sub
            if d.is_dir():
                for f in d.iterdir():
                    if f.is_file() and f.name.lower() not in referenced:
                        self.warnings.append(f"{sub}/{f.name} không được câu nào tham chiếu (giữ nguyên)")
        d = self.folder / "audio_split"
        if d.is_dir():
            for f in d.iterdir():
                if f.is_dir() and f.name not in self.stem_map and f.name not in self.stem_map.values():
                    self.warnings.append(f"audio_split/{f.name}/ không khớp audio nào (giữ nguyên)")

    # ------------------------------------------------ ánh xạ giá trị ô

    def map_clip(self, value: str) -> str:
        for old, new in self.stem_map.items():
            if old in value:
                return value.replace(old, new)
        return value

    def changes(self) -> int:
        return (sum(1 for k, v in self.group_map.items() if k != v)
                + sum(1 for k, v in self.path_map.items() if k != v))


# ---------------------------------------------------------------- thực hiện

def rewrite_workbook(path: Path, plan: Plan, dest: Path) -> dict[str, int]:
    wb = openpyxl.load_workbook(path)
    counts: dict[str, int] = {}

    def apply(ws, col, fn):
        ix = header_index(ws)
        if col not in ix:
            return
        for (cell,) in ws.iter_rows(min_row=2, min_col=ix[col] + 1, max_col=ix[col] + 1):
            v = txt(cell.value)
            if not v:
                continue
            nv = fn(v)
            if nv != v:
                cell.value = nv
                counts[f"{ws.title}.{col}"] = counts.get(f"{ws.title}.{col}", 0) + 1

    gmap = lambda v: plan.group_map.get(v, v)
    pmap = lambda v: plan.path_map.get(v, v)
    if "Questions" in wb.sheetnames:
        ws = wb["Questions"]
        apply(ws, "group_id", gmap)
        apply(ws, "audio", pmap)
        apply(ws, "image", pmap)
    if "Audio_Segments" in wb.sheetnames:
        ws = wb["Audio_Segments"]
        apply(ws, "group_id", gmap)
        apply(ws, "source_audio", pmap)
        apply(ws, "clip_id", plan.map_clip)
        apply(ws, "clip_audio", plan.map_clip)
    wb.save(dest)
    return counts


def apply_plan(plan: Plan, backup_dir: Path, log: dict):
    folder = plan.folder
    entry = {"folder": str(folder), "renames": [], "files": []}
    log["tests"].append(entry)

    workbooks = [p for p in (plan.split, plan.original) if p]
    for p in workbooks:
        if is_locked(p):
            raise RuntimeError(f"{p.name} đang mở (có thể trong Excel). Hãy đóng file rồi chạy lại.")

    # 1. sao lưu
    bdir = backup_dir / folder.name
    bdir.mkdir(parents=True, exist_ok=True)
    clips = [d / "clips.json" for d in (folder / "audio_split").glob("*") if (d / "clips.json").exists()]
    for p in workbooks + clips:
        rel = p.relative_to(folder)
        dst = bdir / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(p, dst)
        entry["files"].append(str(rel))
    save_log(backup_dir, log)

    # 2. ghi xlsx ra file tạm trước (lỗi ở đây chưa đụng gì tới đĩa)
    tmp = {}
    for p in workbooks:
        t = p.with_name(p.stem + ".renaming.tmp.xlsx")
        tmp[p] = (t, rewrite_workbook(p, plan, t))

    # 3. đổi tên file/thư mục (file trước, thư mục sau), có hoàn tác nếu lỗi
    done: list[tuple[Path, Path]] = []
    try:
        for src, dst in plan.renames:
            if dst.exists():
                raise FileExistsError(f"Đích đã tồn tại: {dst}")
            safe_rename(src, dst)
            done.append((src, dst))
            entry["renames"].append([str(src.relative_to(folder)), str(dst.relative_to(folder))])
        # 4. sửa clips.json trong thư mục đã đổi tên
        for d in (folder / "audio_split").iterdir():
            cj = d / "clips.json"
            if cj.exists():
                s = cj.read_text(encoding="utf-8")
                ns = replace_stems(s, plan.stem_map)
                if ns != s:
                    json.loads(ns)
                    cj.write_text(ns, encoding="utf-8")
        # 5. thay xlsx
        for p, (t, _) in tmp.items():
            os.replace(t, p)
    except Exception:
        for src, dst in reversed(done):
            safe_rename(dst, src)
        for t, _ in tmp.values():
            if t.exists():
                t.unlink()
        restore_files(folder, bdir, entry["files"])
        entry["renames"] = []
        entry["rolled_back"] = True
        save_log(backup_dir, log)
        raise
    save_log(backup_dir, log)
    return {p.name: c for p, (_, c) in tmp.items()}


def safe_rename(src: Path, dst: Path, tries: int = 12):
    """os.rename có thử lại: OneDrive/antivirus hay khóa file vài giây ngay sau khi nó vừa đổi."""
    for k in range(tries):
        try:
            os.rename(src, dst)
            return
        except OSError as e:
            # 5 = Access denied, 32 = file đang bị tiến trình khác giữ
            if getattr(e, "winerror", None) not in (5, 32) or k == tries - 1:
                raise
            time.sleep(min(0.25 * (2 ** k), 4))


def replace_stems(s: str, stem_map: dict[str, str]) -> str:
    for old, new in stem_map.items():
        s = s.replace(old, new)
    return s


def restore_files(folder: Path, bdir: Path, files: list[str]):
    for rel in files:
        dst = folder / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(bdir / rel, dst)


def save_log(backup_dir: Path, log: dict):
    (backup_dir / "rename_log.json").write_text(json.dumps(log, ensure_ascii=False, indent=2), encoding="utf-8")


def undo(backup_dir: Path):
    log = json.loads((backup_dir / "rename_log.json").read_text(encoding="utf-8"))
    for entry in reversed(log["tests"]):
        folder = Path(entry["folder"])
        for src, dst in reversed(entry.get("renames", [])):
            if (folder / dst).exists() and not (folder / src).exists():
                safe_rename(folder / dst, folder / src)
        # clips.json nằm trong thư mục vừa đổi tên lại, nên khôi phục sau khi đổi tên
        restore_files(folder, backup_dir / folder.name, entry["files"])
        print(f"Đã hoàn tác: {folder.name}")


# ---------------------------------------------------------------- main

def main():
    here = Path(__file__).resolve().parent
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--root", type=Path, default=here.parent / "Pass TOEIC",
                    help="Thư mục chứa các thư mục đề (hoặc chính một thư mục đề)")
    ap.add_argument("--only", nargs="*", help="Chỉ xử lý các thư mục đề có tên này, vd: --only test_1 Test_2")
    ap.add_argument("--apply", action="store_true", help="Thực hiện đổi tên (mặc định chỉ xem trước)")
    ap.add_argument("--backup", type=Path, default=here.parent / "_backup_rename",
                    help="Nơi lưu bản sao lưu và nhật ký (ngoài thư mục đề)")
    ap.add_argument("--report", type=Path, help="Ghi bảng đối chiếu cũ -> mới ra file CSV")
    ap.add_argument("--undo", type=Path, help="Hoàn tác theo thư mục sao lưu của một lần --apply")
    a = ap.parse_args()

    if a.undo:
        undo(a.undo)
        return

    root = a.root.resolve()
    tests = find_tests(root)
    if a.only:
        wanted = {n.lower() for n in a.only}
        tests = [t for t in tests if t.name.lower() in wanted]
    if not tests:
        sys.exit(f"Không tìm thấy thư mục đề nào có *_split.xlsx trong {root}")

    plans = []
    for t in tests:
        try:
            plans.append(Plan(t))
        except Exception as e:
            sys.exit(f"[LỖI] {t.name}: {e}")

    prefixes = {}
    for p in plans:
        if p.prefix in prefixes:
            sys.exit(f"[LỖI] Hai thư mục cùng số đề {p.prefix}: {prefixes[p.prefix]} và {p.folder.name}")
        prefixes[p.prefix] = p.folder.name

    all_rows = []
    for p in plans:
        n_dirs = sum(1 for s, _ in p.renames if s.is_dir())
        print(f"\n=== {p.folder.name}  ({p.prefix})  {p.split.name}"
              + (f" + {p.original.name}" if p.original else ""))
        print(f"    {len(p.group_map)} nhóm, {len(p.path_map)} file media, "
              f"{len(p.renames) - n_dirs} file + {n_dirs} thư mục audio_split sẽ đổi tên")
        for r in p.rows[:3] + [r for r in p.rows if r["group_old"] != r["group_new"] and len(r["group_old"]) > 20][:3]:
            print(f"    {r['group_old'][:38]:<38} -> {r['group_new']}")
            if r["audio_old"]:
                print(f"        {r['audio_old'][:44]:<44} -> {r['audio_new']}")
            if r["image_old"]:
                print(f"        {r['image_old'][:44]:<44} -> {r['image_new']}")
        for w in p.warnings:
            print(f"    [!] {w}")
        all_rows += p.rows

    if a.report:
        with open(a.report, "w", newline="", encoding="utf-8-sig") as f:
            w = csv.DictWriter(f, fieldnames=list(all_rows[0]))
            w.writeheader()
            w.writerows(all_rows)
        print(f"\nĐã ghi bảng đối chiếu: {a.report}")

    if not a.apply:
        print("\n(Xem trước - chưa đổi gì. Thêm --apply để thực hiện.)")
        return

    backup_dir = a.backup.resolve() / datetime.now().strftime("%Y%m%d-%H%M%S")
    backup_dir.mkdir(parents=True)
    log = {"created": datetime.now().isoformat(), "root": str(root), "tests": []}
    print(f"\nSao lưu và nhật ký: {backup_dir}")
    for p in plans:
        if p.changes() == 0:
            print(f"  {p.folder.name}: đã đúng định dạng, bỏ qua")
            continue
        try:
            counts = apply_plan(p, backup_dir, log)
        except Exception as e:
            print(f"  [LỖI] {p.folder.name}: {e} (đã khôi phục thư mục này)")
            continue
        summary = ", ".join(f"{k} {sum(c.values())} ô" for k, c in counts.items())
        print(f"  {p.folder.name}: xong - {summary}")
    print(f"\nHoàn tác nếu cần:  python {Path(__file__).name} --undo \"{backup_dir}\"")


if __name__ == "__main__":
    main()
