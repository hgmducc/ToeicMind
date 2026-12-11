#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
TOEIC Excel Audio Splitter
--------------------------
Đọc file Excel chuẩn đầu ra (sheet "Questions", cột `audio`), tách từng file audio dài thành các
clip ngắn theo từng câu nói, rồi ghi kết quả vào MỘT SHEET MỚI ("Audio_Segments") trong workbook.

Liên kết giữa hai sheet:   Audio_Segments.group_id  ->  Questions.group_id
(phụ: Audio_Segments.question_no = số câu đầu của cụm, Audio_Segments.source_audio = Questions.audio)

Script này TÁI SỬ DỤNG toàn bộ logic của toeic_audio_splitter.py (Whisper + Silero VAD, dựng câu hoàn chỉnh,
bỏ lời giới thiệu / phần đọc câu hỏi, gộp câu quá ngắn, cắt có padding). Hai file phải nằm CÙNG thư mục.
Điểm mới: dùng luôn cột `script_en` trong Excel làm "script chuẩn" để chia câu + gán mốc thời gian
(khớp từng từ với Whisper), nên văn bản của clip trùng đúng script và biết được người nói (W:/M:).

Cách chạy nhanh:
    python toeic_excel_audio_splitter.py --excel toeic-de-thi.xlsx          # 1 đề
    python toeic_excel_audio_splitter.py --root D:\\Downloads\\test_1          # nhiều thư mục đề (mỗi thư mục có .xlsx + audio/)
Xem đầy đủ:  python toeic_excel_audio_splitter.py --help
"""

from __future__ import annotations

import argparse
import contextlib
import json
import logging
import re
import shutil
import sys
import urllib.request
from dataclasses import dataclass, field
from pathlib import Path
from typing import Dict, Iterator, List, Optional, Tuple

import openpyxl
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter
from pydub import AudioSegment
from tqdm import tqdm

try:
    import toeic_audio_splitter as S   # file gốc, cùng thư mục
except ImportError as exc:             # pragma: no cover
    sys.exit(f"Không import được toeic_audio_splitter.py ({exc}). Đặt file này cùng thư mục với toeic_audio_splitter.py "
             "và cài đủ thư viện: pip install faster-whisper pydub tqdm openpyxl")

log = logging.getLogger("excel_splitter")

QUESTIONS_SHEET = "questions"
MEDIA_SHEET = "media"
DEFAULT_SHEET_NAME = "Audio_Segments"
# Thứ tự cột của sheet mới. group_id (+ test nếu có) là khóa liên kết sang Questions.
SEG_COLUMNS = ["group_id", "question_no", "part", "source_audio", "seq", "clip_id", "clip_audio", "kind", "label",
               "speaker", "text", "start_sec", "end_sec", "duration_sec", "text_source"]
SEG_WIDTHS = {"test": 14, "group_id": 38, "question_no": 11, "part": 6, "source_audio": 40, "seq": 5, "clip_id": 34,
              "clip_audio": 52, "kind": 10, "label": 6, "speaker": 9, "text": 80, "start_sec": 9, "end_sec": 9,
              "duration_sec": 11, "text_source": 14}


# ====================================================================
# 1. ĐỌC EXCEL
# ====================================================================
@dataclass
class Job:
    group_id: str
    question_no: object
    part: int
    audio_rel: str           # đúng giá trị cột `audio` trong Questions
    script_en: str
    test: Optional[str] = None
    path: Optional[Path] = None
    stem: str = ""
    clips: List[Dict[str, object]] = field(default_factory=list)


def _find_sheet(wb: openpyxl.Workbook, name: str):
    for ws in wb.worksheets:
        if ws.title.strip().lower() == name:
            return ws
    return None


def _to_int(v: object) -> Optional[int]:
    try:
        return int(float(str(v).strip()))
    except (TypeError, ValueError):
        return None


def read_jobs(wb: openpyxl.Workbook) -> Tuple[List[Job], bool]:
    """Mỗi dòng Questions có `audio` không rỗng = 1 file cần tách (audio của cụm chỉ ghi ở dòng đầu cụm)."""
    ws = _find_sheet(wb, QUESTIONS_SHEET)
    if ws is None:
        raise SystemExit("Không thấy sheet 'Questions' trong file Excel.")
    header = [str(c.value).strip() if c.value is not None else "" for c in ws[1]]
    col = {h: i for i, h in enumerate(header)}
    for need in ("audio", "group_id", "question_no", "part"):
        if need not in col:
            raise SystemExit(f"Sheet Questions thiếu cột bắt buộc '{need}'. Các cột hiện có: {header}")
    multi = "test" in col
    jobs: List[Job] = []
    seen = set()
    for row in ws.iter_rows(min_row=2, values_only=True):
        audio = row[col["audio"]]
        if audio is None or not str(audio).strip():
            continue
        audio = str(audio).strip()
        gid = str(row[col["group_id"]]).strip()
        test = str(row[col["test"]]).strip() if multi and row[col["test"]] is not None else None
        key = (test, gid, audio)
        if key in seen:
            continue
        seen.add(key)
        part = _to_int(row[col["part"]]) or 0
        script = row[col["script_en"]] if "script_en" in col else ""
        jobs.append(Job(group_id=gid, question_no=row[col["question_no"]], part=part, audio_rel=audio,
                        script_en=str(script or ""), test=test))
    return jobs, multi


def read_media_urls(wb: openpyxl.Workbook) -> Dict[str, str]:
    ws = _find_sheet(wb, MEDIA_SHEET)
    if ws is None:
        return {}
    header = [str(c.value).strip().lower() if c.value is not None else "" for c in ws[1]]
    if "path" not in header or "url" not in header:
        return {}
    ip, iu = header.index("path"), header.index("url")
    return {str(r[ip]).strip(): str(r[iu]).strip() for r in ws.iter_rows(min_row=2, values_only=True) if r[ip] and r[iu]}


def resolve_audio(job: Job, media_dir: Path, urls: Dict[str, str], download: bool) -> Optional[Path]:
    rel = job.audio_rel.replace("\\", "/")
    for cand in (media_dir / rel, media_dir / Path(rel).name, Path(rel)):
        if cand.is_file():
            return cand
    if download and urls.get(job.audio_rel):
        dest = media_dir / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        try:
            log.info(f"Tải audio thiếu: {urls[job.audio_rel]}")
            req = urllib.request.Request(urls[job.audio_rel], headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=120) as r, open(dest, "wb") as f:
                shutil.copyfileobj(r, f)
            return dest
        except Exception as exc:
            log.warning(f"Không tải được {job.audio_rel}: {exc}")
            dest.unlink(missing_ok=True)
    return None


# ====================================================================
# 2. SCRIPT CHUẨN TỪ CỘT script_en
# ====================================================================
SPEAKER_RE = re.compile(r"^\s*([A-Za-z]{1,8}(?:-[A-Za-z]{2})?\s?\d?)\s*:\s*(.*)$")
OPTION_RE = re.compile(r"^\s*\(([A-D])\)\s*(.*)$")


def _norm(s: str) -> str:
    return re.sub(r"[^a-z0-9]", "", s.lower())


def split_text_sentences(text: str) -> List[str]:
    toks = text.split()
    out: List[str] = []
    cur: List[str] = []
    for i, t in enumerate(toks):
        cur.append(t)
        nxt = toks[i + 1] if i + 1 < len(toks) else None
        if S._is_sentence_end(t, nxt):
            out.append(" ".join(cur))
            cur = []
    if cur:
        out.append(" ".join(cur))
    return out


def parse_script_sentences(script: str, part: int) -> List[Tuple[str, str]]:
    """Part 3/4: script nhiều lượt "W: ...\\n\\nM: ..." hoặc một đoạn độc thoại -> [(người nói, câu)]."""
    out: List[Tuple[str, str]] = []
    for para in re.split(r"\n+", script or ""):
        para = para.strip()
        if not para:
            continue
        spk = ""
        if part == 3:
            m = SPEAKER_RE.match(para)
            if m:
                spk, para = m.group(1).strip(), m.group(2).strip()
        for sent in split_text_sentences(para):
            if re.search(r"[A-Za-z0-9]", sent):
                out.append((spk, sent))
    return out


def parse_option_script(script: str) -> List[Dict[str, str]]:
    """Part 1/2: "Câu hỏi\\n(A) ...\\n(B) ..." -> [{kind, label, text}]."""
    items: List[Dict[str, str]] = []
    question: List[str] = []
    for line in (script or "").splitlines():
        line = line.strip()
        if not line:
            continue
        m = OPTION_RE.match(line)
        if m:
            items.append({"kind": "option", "label": m.group(1), "text": m.group(2).strip()})
        elif not items:
            question.append(line)
    if question:
        items.insert(0, {"kind": "question", "label": "", "text": " ".join(question)})
    return [it for it in items if re.search(r"[A-Za-z0-9]", it["text"])]


def assign_speakers(items: List[Dict[str, object]], ref: List[Tuple[str, str]]) -> bool:
    """Gán người nói cho từng clip bằng cách khớp văn bản clip với chuỗi câu của script (theo thứ tự).
    Trả về True nếu văn bản các clip khớp HOÀN TOÀN script (nghĩa là dùng đúng script chuẩn)."""
    for it in items:
        it["speaker"] = ""
    if not ref:
        return False
    p = 0
    for it in items:
        target, acc, spk = _norm(str(it["text"])), "", []
        while p < len(ref) and len(acc) < len(target):
            acc += _norm(ref[p][1])
            spk.append(ref[p][0])
            p += 1
        if acc != target:
            for x in items:
                x["speaker"] = ""
            return False
        it["speaker"] = "/".join(dict.fromkeys(s for s in spk if s))
    return p == len(ref)


# ====================================================================
# 3. DỰNG CLIP CHO MỘT FILE AUDIO
# ====================================================================
@contextlib.contextmanager
def patched(**attrs) -> Iterator[None]:
    """Tạm thay hàm trong toeic_audio_splitter (detect_part / load_reference_lines) để truyền Part và script từ Excel."""
    old = {k: getattr(S, k) for k in attrs}
    for k, v in attrs.items():
        setattr(S, k, v)
    try:
        yield
    finally:
        for k, v in old.items():
            setattr(S, k, v)


def set_neighbor_limits(items: List[Dict[str, object]]) -> None:
    for i, it in enumerate(items):
        it["floor"] = (float(items[i - 1]["end"]) + float(it["start"])) / 2 if i > 0 else None
        it["ceil"] = (float(it["end"]) + float(items[i + 1]["start"])) / 2 if i + 1 < len(items) else None


def clips_from_option_script(words, audio: AudioSegment, job: Job) -> Optional[List[Dict[str, object]]]:
    """Part 1/2: khớp từng dòng "(A) ..." / câu hỏi của script_en với lời đọc -> mỗi đáp án một clip."""
    meta = parse_option_script(job.script_en)
    expect = {1: 4, 2: 3}.get(job.part)
    if len(meta) < 2 or (expect and sum(m["kind"] == "option" for m in meta) != expect):
        return None
    res = S.align_lines_to_words([m["text"] for m in meta], words, min_word_cov=0.5)
    if not res:
        return None
    items, k = [], 0
    for m in meta:
        if k < len(res) and res[k]["text"] == m["text"]:
            items.append({**m, "start": res[k]["start"], "end": res[k]["end"]})
            k += 1
        else:
            return None   # thiếu 1 dòng -> không tin kết quả, để phương án dự phòng xử lý
    S.tighten_to_speech(audio, items)
    set_neighbor_limits(items)
    return items


def build_items(words, audio_path: Path, audio: AudioSegment, job: Job) -> Tuple[List[Dict[str, object]], str]:
    part = job.part
    if part in (1, 2) and job.script_en.strip():
        items = clips_from_option_script(S.repair_segment_joins(words), audio, job)
        if items:
            return items, "script_excel"
        log.warning(f"[{audio_path.name}] Không khớp được script_en của Part {part}; dùng cách tách theo nhãn A/B/C/D.")
    ref = parse_script_sentences(job.script_en, part) if part in (3, 4) else []
    lines = [s for _, s in ref] or None
    with patched(detect_part=lambda _name: part or None, load_reference_lines=lambda _p: lines):
        items = S.build_sentences(words, audio_path, audio)
    for it in items:
        if it.get("label"):
            it["kind"] = "option"
        elif part == 2 and it.get("index", 0) is None:
            it["kind"] = "question"
        else:
            it["kind"] = "sentence"
    from_script = assign_speakers(items, ref) if ref else False
    if part in (1, 2) and any(it.get("label") for it in items):
        source = "option_labels"
    else:
        source = "script_excel" if from_script else "whisper"
    return items, source


def process_job(job: Job, model, args: argparse.Namespace) -> List[Dict[str, object]]:
    audio_path = job.path
    audio = AudioSegment.from_file(str(audio_path))
    segs, _info = model.transcribe(
        S.audio_to_whisper_array(audio), language=S.LANGUAGE, vad_filter=True, vad_parameters=S.VAD_PARAMETERS,
        word_timestamps=True, initial_prompt=S.INITIAL_PROMPT)
    words = S.collect_words(segs)
    if not words:
        raise RuntimeError("Whisper không nhận diện được lời nói")
    items, source = build_items(words, audio_path, audio, job)

    out_dir = args.out_dir / job.stem
    out_dir.mkdir(parents=True, exist_ok=True)
    clips: List[Dict[str, object]] = []
    for it in items:
        text = S.clean_transcript_text(str(it["text"]))
        if not text:
            continue
        seq = len(clips) + 1
        clip_id = f"{job.stem}_s{seq:02d}"
        fpath = out_dir / f"{clip_id}.mp3"
        S.slice_and_export_segment(audio, float(it["start"]), float(it["end"]), fpath, S.PAD_START_MS, S.PAD_END_MS,
                                   floor_sec=it.get("floor"), ceil_sec=it.get("ceil"))
        start, end = round(float(it["start"]), 2), round(float(it["end"]), 2)
        clips.append({
            "seq": seq, "clip_id": clip_id, "clip_audio": fpath.relative_to(args.media_dir).as_posix()
            if fpath.is_relative_to(args.media_dir) else fpath.as_posix(),
            "kind": it.get("kind", "sentence"), "label": it.get("label") or "", "speaker": it.get("speaker", ""),
            "text": text, "start_sec": start, "end_sec": end, "duration_sec": round(end - start, 2), "text_source": source,
        })
    check_counts(job, clips)
    (out_dir / "clips.json").write_text(json.dumps(clips, ensure_ascii=False, indent=2), encoding="utf-8")
    return clips


def check_counts(job: Job, clips: List[Dict[str, object]]) -> None:
    expect = {1: 4, 2: 4}.get(job.part)   # Part 2: 1 câu hỏi + 3 đáp án; Part 1: 4 đáp án
    if expect and len(clips) != expect and not (job.part == 2 and len(clips) == 3):
        log.warning(f"[{job.stem}] Part {job.part} nên có {expect} clip nhưng có {len(clips)} — hãy nghe kiểm tra.")
    if not clips:
        log.warning(f"[{job.stem}] Không tạo được clip nào.")


# ====================================================================
# 4. GHI SHEET MỚI
# ====================================================================
def write_sheet(wb: openpyxl.Workbook, name: str, jobs: List[Job], multi: bool) -> int:
    if name in wb.sheetnames:
        del wb[name]
    ws = wb.create_sheet(name)
    cols = (["test"] if multi else []) + SEG_COLUMNS
    ws.append(cols)
    n = 0
    for job in jobs:
        for c in job.clips:
            row = {"test": job.test or "", "group_id": job.group_id, "question_no": job.question_no, "part": job.part,
                   "source_audio": job.audio_rel, **c}
            ws.append([row.get(k, "") for k in cols])
            n += 1
    for i, k in enumerate(cols, 1):
        ws.column_dimensions[get_column_letter(i)].width = SEG_WIDTHS.get(k, 12)
        cell = ws.cell(row=1, column=i)
        cell.font = Font(bold=True, color="FFFFFF")
        cell.fill = PatternFill("solid", fgColor="2563EB")
    for r in ws.iter_rows(min_row=2):
        for cell in r:
            cell.alignment = Alignment(vertical="top", wrap_text=(cols[cell.column - 1] == "text"))
    ws.freeze_panes = "A2"
    ws.auto_filter.ref = ws.dimensions
    return n


# ====================================================================
# 5. CHƯƠNG TRÌNH CHÍNH
# ====================================================================
def parse_args(argv=None) -> argparse.Namespace:
    ap = argparse.ArgumentParser(description="Tách audio trong cột `audio` của sheet Questions thành các clip theo câu "
                                             "và ghi vào sheet mới liên kết qua group_id.")
    ap.add_argument("--excel", type=Path, help="File Excel đầu ra (có sheet Questions) — chạy 1 đề")
    ap.add_argument("--root", type=Path, help="Thư mục cha chứa nhiều thư mục đề (mỗi thư mục có .xlsx + audio/) — chạy hàng loạt")
    ap.add_argument("--media-dir", type=Path, help="Thư mục chứa audio/ (mặc định: thư mục của file Excel)")
    ap.add_argument("--out-dir", type=Path, help="Thư mục ghi clip (mặc định: <media-dir>/audio_split)")
    ap.add_argument("--output", type=Path, help="File Excel kết quả (mặc định: <tên>_split.xlsx cạnh file gốc)")
    ap.add_argument("--inplace", action="store_true", help="Ghi đè file Excel gốc (tự sao lưu <tên>.bak.xlsx)")
    ap.add_argument("--sheet-name", default=DEFAULT_SHEET_NAME, help=f"Tên sheet mới (mặc định {DEFAULT_SHEET_NAME})")
    ap.add_argument("--parts", default="1,2,3,4", help="Chỉ xử lý các Part này, vd 3,4 (mặc định 1,2,3,4)")
    ap.add_argument("--resume", action="store_true", help="Bỏ qua file đã có clips.json và đủ file clip")
    ap.add_argument("--download-missing", action="store_true", help="Tải audio còn thiếu theo URL ở sheet Media")
    ap.add_argument("--limit", type=int, help="Chỉ xử lý N file đầu (chạy thử)")
    ap.add_argument("--dry-run", action="store_true", help="Chỉ liệt kê việc sẽ làm và file audio còn thiếu")
    ap.add_argument("--model-size", default=None, help="auto | tiny | base | small | medium | large-v3-turbo")
    ap.add_argument("--filter", choices=["rules", "gemini", "off"], help="Cách bỏ lời giới thiệu / đọc câu hỏi (Part 3,4)")
    ap.add_argument("--no-merge-short", action="store_true", help="Không gộp các câu quá ngắn")
    args = ap.parse_args(argv)
    if bool(args.excel) == bool(args.root):
        ap.error("Hãy chỉ định đúng một trong hai: --excel (1 đề) hoặc --root (nhiều thư mục).")
    if args.root and (args.output or args.media_dir or args.out_dir):
        ap.error("Với --root, mỗi thư mục tự dùng audio/ và audio_split/ của nó; không dùng --output/--media-dir/--out-dir.")
    args.parts_set = {int(x) for x in re.findall(r"\d+", args.parts)}
    if args.excel:
        args.excel = args.excel.resolve()
        args.media_dir = (args.media_dir or args.excel.parent).resolve()
        args.out_dir = (args.out_dir or args.media_dir / "audio_split").resolve()
    return args


SKIP_SUFFIXES = ("_split.xlsx", ".bak.xlsx")


def find_workbooks(root: Path) -> List[Path]:
    """Mọi file .xlsx trong root (kể cả thư mục con) trừ file kết quả / sao lưu / file tạm của Excel."""
    found = []
    for p in sorted(root.rglob("*.xlsx")):
        name = p.name.lower()
        if name.startswith("~$") or name.endswith(SKIP_SUFFIXES) or "audio_split" in p.parts:
            continue
        found.append(p)
    return found


def args_for(base: argparse.Namespace, excel: Path) -> argparse.Namespace:
    a = argparse.Namespace(**vars(base))
    a.excel = excel.resolve()
    a.media_dir = a.excel.parent
    a.out_dir = a.media_dir / "audio_split"
    return a


_MODEL_CACHE: Dict[str, object] = {}


def get_model(args: argparse.Namespace):
    """Nạp Whisper đúng 1 lần cho cả lô nhiều thư mục."""
    if "m" not in _MODEL_CACHE:
        if args.model_size:
            S.MODEL_SIZE = args.model_size
        _MODEL_CACHE["m"] = S.load_whisper_model(S.MODEL_SIZE)
    return _MODEL_CACHE["m"]


def run_batch(args: argparse.Namespace) -> int:
    books = find_workbooks(args.root.resolve())
    if not books:
        log.error(f"Không thấy file .xlsx nào trong {args.root}")
        return 1
    log.info(f"Tìm thấy {len(books)} file Excel trong {args.root}:")
    for b in books:
        log.info(f"  - {b.relative_to(args.root.resolve())}")
    results: List[Tuple[Path, str]] = []
    for i, book in enumerate(books, 1):
        log.info(f"################ [{i}/{len(books)}] {book.parent.name} ################")
        try:
            rc = run(args_for(args, book))
            results.append((book, "OK" if rc == 0 else "CÒN THIẾU"))
        except SystemExit as exc:      # workbook không đúng định dạng (thiếu sheet / cột)
            log.error(f"Bỏ qua {book.name}: {exc}")
            results.append((book, "BỎ QUA"))
        except Exception as exc:
            log.error(f"Lỗi {book.name}: {exc}")
            results.append((book, "LỖI"))
    log.info("================ TỔNG KẾT ================")
    for book, st in results:
        log.info(f"  [{st:9}] {book.relative_to(args.root.resolve())}")
    return 0 if all(st == "OK" for _, st in results) else 1


def load_cached(job: Job, args: argparse.Namespace) -> Optional[List[Dict[str, object]]]:
    f = args.out_dir / job.stem / "clips.json"
    if not (args.resume and f.is_file()):
        return None
    try:
        clips = json.loads(f.read_text(encoding="utf-8"))
        if clips and all((args.media_dir / c["clip_audio"]).is_file() for c in clips):
            return clips
    except Exception:
        pass
    return None


def run(args: argparse.Namespace, model=None) -> int:
    wb = openpyxl.load_workbook(args.excel)
    jobs, multi = read_jobs(wb)
    jobs = [j for j in jobs if j.part in args.parts_set]
    if args.limit:
        jobs = jobs[: args.limit]
    urls = read_media_urls(wb)
    used: Dict[str, int] = {}
    for j in jobs:   # tên thư mục/clip: dùng tên file audio; trùng tên thì thêm hậu tố
        base = Path(j.audio_rel.replace("\\", "/")).stem
        used[base] = used.get(base, 0) + 1
        j.stem = base if used[base] == 1 else f"{base}-{used[base]}"
        j.path = resolve_audio(j, args.media_dir, urls, args.download_missing and not args.dry_run)

    missing = [j for j in jobs if j.path is None]
    log.info(f"{len(jobs)} file audio cần tách (Part {sorted(args.parts_set)}); thiếu file: {len(missing)}.")
    for j in missing[:10]:
        log.warning(f"Thiếu audio: {j.audio_rel} (nhóm {j.group_id})")
    if args.dry_run:
        for j in jobs:
            log.info(f"  Part {j.part} | {j.group_id} | {j.audio_rel} | script_en: {'có' if j.script_en.strip() else 'KHÔNG'}")
        return 0

    todo = [j for j in jobs if j.path is not None]
    for j in todo:
        cached = load_cached(j, args)
        if cached:
            j.clips = cached
    pending = [j for j in todo if not j.clips]
    if pending:
        if args.filter:
            S.FILTER_MODE = args.filter
        if args.no_merge_short:
            S.MERGE_SHORT = False
        if model is None:
            model = get_model(args)
        args.out_dir.mkdir(parents=True, exist_ok=True)
        for j in tqdm(pending, desc="Tách audio", unit="file"):
            try:
                j.clips = process_job(j, model, args)
            except Exception as exc:
                log.error(f"Lỗi khi xử lý {j.audio_rel}: {exc}")
    total = write_sheet(wb, args.sheet_name, jobs, multi)

    if args.inplace:
        bak = args.excel.with_name(args.excel.stem + ".bak.xlsx")
        shutil.copy2(args.excel, bak)
        out = args.excel
    else:
        out = args.output.resolve() if args.output else args.excel.with_name(args.excel.stem + "_split.xlsx")
    wb.save(out)
    ok = sum(1 for j in jobs if j.clips)
    log.info(f"=== XONG: {ok}/{len(jobs)} file audio, {total} clip -> sheet '{args.sheet_name}' trong {out} ===")
    if ok < len(jobs):
        log.warning(f"{len(jobs) - ok} file chưa có clip (thiếu audio hoặc lỗi) — xem log phía trên, chạy lại với --resume.")
    return 0 if ok == len(jobs) else 1


if __name__ == "__main__":
    _args = parse_args()
    sys.exit(run_batch(_args) if _args.root else run(_args))
