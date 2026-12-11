#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
TOEIC Listening (Part 3 & Part 4) Audio Slicer & Transcript Generator
----------------------------------------------------------------------
Script xử lý tự động hàng loạt (batch processing) để cắt các file audio TOEIC Listening
thành từng câu nhỏ phục vụ luyện nghe và Shadowing, tích hợp Silero VAD, lọc filler words
và biên âm học an toàn (padding time).

======================================================================
HƯỚNG DẪN CÀI ĐẶT MÔI TRƯỜNG & THƯ VIỆN
======================================================================
1. Cài đặt các thư viện Python cần thiết:
   pip install faster-whisper pydub tqdm torch

   (Lưu ý: `torch` hoặc `ctranslate2` hỗ trợ kiểm tra khả năng tương thích GPU CUDA.
    Nếu không cài `torch`, script vẫn tự động kiểm tra qua `ctranslate2` đi kèm `faster-whisper`).

2. Cài đặt FFmpeg (Bắt buộc để `pydub` xử lý các định dạng .mp3, .m4a, .wav):
   - Ubuntu / Debian:
     sudo apt update && sudo apt install -y ffmpeg
   - macOS (qua Homebrew):
     brew install ffmpeg
   - Windows (qua Winget hoặc Chocolatey):
     winget install Gyan.FFmpeg
     (Hoặc: choco install ffmpeg)

3. (Khuyên dùng để đạt độ chính xác cao nhất) Script chuẩn:
   Đặt file .txt CÙNG TÊN với file audio trong ./inputs/ (vd inputs/Hapio-A-T01-P4-095-097.txt),
   mỗi dòng một câu (có thể đánh số "1. ...", "2. ..."). Script sẽ dùng đúng các câu đó và chỉ lấy
   mốc thời gian từ Whisper. Không có file .txt thì dùng Gemini (nếu có khóa API) hoặc quy tắc dấu câu.

4. (Tuỳ chọn) Dùng Gemini để chuẩn hóa câu và/hoặc nhận diện phần giới thiệu / câu hỏi:
   pip install google-genai
   PowerShell : $env:GEMINI_API_KEY = "khoa_api_cua_ban"
   CMD        : set GEMINI_API_KEY=khoa_api_cua_ban
   Linux/macOS: export GEMINI_API_KEY="khoa_api_cua_ban"
   (Không dán khoá API trực tiếp vào code.)
======================================================================
"""

import gc
import json
import logging
import os
import re
import sys
from pathlib import Path
from typing import Dict, List, Optional, Tuple

from faster_whisper import WhisperModel
from pydub import AudioSegment
from pydub.exceptions import CouldntDecodeError
from pydub.silence import detect_nonsilent
import numpy as np
from tqdm import tqdm

# Cấu hình Logging hiển thị rõ ràng tiến trình và cảnh báo lỗi
logging.basicConfig(
    level=logging.INFO,
    format="[%(asctime)s] [%(levelname)s] %(message)s",
    datefmt="%H:%M:%S",
)
logger = logging.getLogger(__name__)

# ====================================================================
# HẰNG SỐ CẤU HÌNH (CONSTANTS)
# ====================================================================
INPUT_DIR = Path("./inputs")
OUTPUT_DIR = Path("./outputs")
SUPPORTED_EXTENSIONS = {".mp3", ".wav", ".m4a"}

# "auto": có GPU -> large-v3-turbo (chính xác nhất, lần đầu tải ~1.6 GB); chạy CPU -> small.
# Có thể ghi cứng "base" / "small" / "medium" / "large-v3-turbo". Model "base" nhận dạng dấu câu và mốc thời gian khá kém.
MODEL_SIZE = "auto"
LANGUAGE = "en"

# Cấu hình Silero VAD chống ngắt vụn câu khi người nói ngập ngừng
VAD_PARAMETERS = {
    "min_silence_duration_ms": 1000,  # Khoảng lặng tối thiểu 1.0s mới ngắt câu
    "threshold": 0.35,                # Hạ ngưỡng phát hiện âm nhỏ / lấy hơi
    "speech_pad_ms": 250,             # Đệm hai đầu đoạn nói trong VAD
    "min_speech_duration_ms": 250,    # Bỏ qua tiếng tặc lưỡi, thở dài < 0.25s
}

# Biên âm học an toàn khi cắt file bằng pydub (Padding Time)
PAD_START_MS = 100  # Lùi mốc bắt đầu 100ms
PAD_END_MS = 150    # Nới mốc kết thúc 150ms

# Loại bỏ phần lời giới thiệu ("Questions 65 through 67 refer to...") và phần đọc câu hỏi ("Number 65. ...")
#   "rules"  : dựa vào cấu trúc cố định của đề TOEIC (miễn phí, nhanh, không cần internet)
#   "gemini" : nhờ Gemini quyết định (cần GEMINI_API_KEY và `pip install google-genai`);
#              nếu lỗi sẽ tự quay về "rules"
#   "off"    : giữ nguyên tất cả
FILTER_MODE = "rules"

# Chuẩn hóa văn bản + ranh giới câu TRƯỚC khi cắt (ưu tiên: file script chuẩn .txt > Gemini > quy tắc dấu câu)
#   "auto"   : có inputs/<tên_file>.txt thì dùng; không thì dùng Gemini nếu đã đặt GEMINI_API_KEY; không thì quy tắc
#   "gemini" : như auto nhưng cảnh báo khi thiếu khóa API
#   "rules"  : chỉ dựa vào dấu câu của Whisper (vẫn cắt theo câu thật, không theo segment)
TEXT_MODE = "auto"

# Gợi ý văn phong cho Whisper (giúp đặt dấu câu / viết hoa đúng hơn). Đặt None để tắt.
INITIAL_PROMPT = "TOEIC listening test. Full sentences with correct punctuation and capitalization."

# Cắt bỏ khoảng lặng thừa ở đầu/cuối mỗi câu theo âm thanh thật
TRIM_SILENCE = True
TRIM_MIN_SILENCE_MS = 200
TRIM_THRESH_BELOW_AVG_DB = 20

# Gộp các câu quá ngắn (1-2 từ như "Right.", "All right.", "That's great.", "Excellent.") vào câu kề bên
# thay vì cắt thành một file cụt ngủn. Chỉ áp dụng cho Part 3 & 4 (Part 1 & 2 giữ nguyên từng đáp án).
MERGE_SHORT = True
SHORT_SENTENCE_MAX_WORDS = 2     # câu có số từ <= mức này sẽ được gộp
MERGE_MAX_GAP_SEC = 1.5          # chỉ gộp nếu khoảng lặng tới câu kề bên <= mức này
MERGE_MAX_CHUNK_SEC = 15.0       # độ dài tối đa của file sau khi gộp
GEMINI_MODEL = "gemini-3.1-flash-lite"
GEMINI_KEY_ENVS = ("GEMINI_API_KEY", "GOOGLE_API_KEY")

# Regex nhận diện các từ đệm (filler words) tiếng Anh kể cả dạng kéo dài
# Ví dụ: uh, uhhh, um, ummm, er, errr, ah, ahhh, hmm, hmmm, mhm, mhmm, eh, ehhh
FILLER_PATTERN = re.compile(
    r"\b(?:u+h+|u+m+|e+r+|a+h+|h+m+|m+h+m+|e+h+)\b",
    flags=re.IGNORECASE,
)


def _register_pip_nvidia_dll_dirs() -> None:
    """Các gói pip `nvidia-cublas-cu12` / `nvidia-cudnn-cu12` đặt DLL trong site-packages\\nvidia\\*\\bin.
    Thêm thư mục đó vào PATH để CTranslate2 tìm thấy, người dùng không phải tự sửa PATH."""
    if sys.platform != "win32":
        return
    for base in dict.fromkeys(sys.path):
        for sub in ("cublas", "cudnn"):
            d = Path(base) / "nvidia" / sub / "bin"
            if d.is_dir():
                try:
                    os.add_dll_directory(str(d))
                except Exception:
                    pass
                if str(d) not in os.environ.get("PATH", ""):
                    os.environ["PATH"] = str(d) + os.pathsep + os.environ.get("PATH", "")


def _cuda_runtime_ready() -> bool:
    """faster-whisper (CTranslate2 4.x) cần cuBLAS 12 để chạy GPU. Thiếu thì thử GPU chắc chắn lỗi,
    nên kiểm tra trước để khỏi tải model lớn rồi mới phát hiện thiếu."""
    _register_pip_nvidia_dll_dirs()
    if sys.platform == "win32":
        return any((Path(d) / "cublas64_12.dll").is_file() for d in os.environ.get("PATH", "").split(os.pathsep) if d)
    import ctypes
    try:
        ctypes.CDLL("libcublas.so.12")
        return True
    except OSError:
        return False


def detect_device_and_compute_type() -> Tuple[str, str]:
    """
    Tự động kiểm tra thiết bị phần cứng:
    - Nếu có GPU NVIDIA (CUDA): trả về ('cuda', 'float16') (hoặc 'int8_float16' nếu cần).
    - Nếu chạy trên CPU: trả về ('cpu', 'int8') để tối ưu bộ nhớ.
    """
    cuda_available = False

    # Cách 1: Kiểm tra qua CTranslate2 (backend trực tiếp của faster-whisper)
    try:
        import ctranslate2
        if ctranslate2.get_cuda_device_count() > 0:
            cuda_available = True
    except Exception:
        pass

    # Cách 2: Kiểm tra dự phòng qua PyTorch nếu có cài đặt
    if not cuda_available:
        try:
            import torch
            if torch.cuda.is_available():
                cuda_available = True
        except ImportError:
            pass

    if cuda_available and not _cuda_runtime_ready():
        logger.warning(
            "Có GPU NVIDIA nhưng thiếu thư viện CUDA 12 (cuBLAS/cuDNN) nên không dùng được GPU -> chạy bằng CPU. "
            "Để dùng GPU, chạy: pip install nvidia-cublas-cu12 \"nvidia-cudnn-cu12==9.*\" (rồi chạy lại script)."
        )
        cuda_available = False

    if cuda_available:
        logger.info("Phát hiện GPU NVIDIA: Sử dụng device='cuda', compute_type='float16'.")
        return "cuda", "float16"
    else:
        logger.info("Không phát hiện GPU NVIDIA: Sử dụng device='cpu', compute_type='int8' để tối ưu bộ nhớ.")
        return "cpu", "int8"


def _warmup_ok(model: WhisperModel) -> None:
    """Chạy thử 1 giây im lặng để ép nạp thư viện CUDA/cuDNN (lỗi thiếu DLL chỉ lộ ra ở bước này)."""
    silence = np.zeros(16000, dtype=np.float32)
    segs, _ = model.transcribe(silence, language="en", vad_filter=False)
    list(segs)


def audio_to_whisper_array(audio: AudioSegment) -> np.ndarray:
    """Đổi AudioSegment -> mảng float32, 16 kHz, mono (định dạng Whisper cần).
    Tự giải mã bằng pydub/ffmpeg nên không phụ thuộc thư viện `av` (PyAV).
    Mốc thời gian vẫn tính từ đầu file gốc nên khớp 1:1 với việc cắt bằng pydub."""
    mono = audio.set_frame_rate(16000).set_channels(1).set_sample_width(2)
    return np.array(mono.get_array_of_samples(), dtype=np.float32) / 32768.0


def resolve_model_size(requested: str, device: str) -> str:
    """MODEL_SIZE = "auto": GPU -> large-v3-turbo, CPU -> small."""
    if requested != "auto":
        return requested
    return "large-v3-turbo" if device == "cuda" else "small"


def _load_cpu_model(size: str) -> WhisperModel:
    """Nạp model trên CPU (int8). Hết bộ nhớ thì thử model nhỏ hơn."""
    last_exc: Optional[Exception] = None
    for candidate in dict.fromkeys([size, "base", "tiny"]):
        try:
            if candidate != size:
                logger.warning(f"Thử model nhỏ hơn: '{candidate}'...")
            return WhisperModel(candidate, device="cpu", compute_type="int8")
        except Exception as exc:
            last_exc = exc
            logger.warning(f"Không nạp được model '{candidate}' trên CPU: {exc}")
            gc.collect()
    raise RuntimeError(
        f"Không thể nạp model Whisper trên CPU ({last_exc}). Hãy đóng bớt ứng dụng đang chạy để giải phóng RAM "
        "hoặc đặt MODEL_SIZE = 'base'."
    ) from last_exc


def load_whisper_model(model_size: str = MODEL_SIZE) -> WhisperModel:
    """
    Khởi tạo model Faster-Whisper với thiết bị được phát hiện tự động.
    Nếu khởi tạo GPU gặp lỗi thiếu thư viện cuDNN/CUDA, tự động fallback về CPU int8.
    """
    device, compute_type = detect_device_and_compute_type()
    size = resolve_model_size(model_size, device)
    logger.info(f"Model Whisper: '{size}' ({device}, {compute_type}). Lần đầu chạy sẽ tải model về máy.")

    cuda_error: Optional[str] = None
    try:
        model = WhisperModel(size, device=device, compute_type=compute_type)
        if device == "cuda":
            _warmup_ok(model)
        return model
    except Exception as exc:
        if device != "cuda":
            raise RuntimeError(f"Không thể khởi tạo mô hình Faster-Whisper: {exc}") from exc
        cuda_error = str(exc)
    # Đã thoát khối except: traceback (giữ tham chiếu tới model GPU lỡ nạp) được giải phóng ở đây,
    # nếu không model GPU vẫn chiếm RAM khi nạp model CPU -> "mkl_malloc: failed to allocate memory".
    gc.collect()
    cpu_size = resolve_model_size(model_size, "cpu")
    logger.warning(
        f"Khởi tạo trên CUDA thất bại ({cuda_error}). Đang chuyển sang chế độ dự phòng CPU (int8), model '{cpu_size}'..."
    )
    return _load_cpu_model(cpu_size)


def clean_transcript_text(raw_text: str) -> str:
    """
    Làm sạch văn bản tiếng Anh:
    1. Xóa toàn bộ filler words (uh, um, er, ah, hmm, mhm, kể cả kéo dài uhhh, ummm...).
    2. Xóa các dấu câu mồ côi do việc xóa từ đệm để lại (ví dụ: ', ,' hoặc ', .' hoặc dấu phẩy đầu câu).
    3. Chuẩn hóa khoảng trắng và viết hoa chữ cái đầu câu.
    """
    if not raw_text:
        return ""

    # 1. Xóa các từ đệm (filler words)
    text = FILLER_PATTERN.sub("", raw_text)

    # 2. Xóa các dấu câu lặp hoặc dấu câu mồ côi đứng cạnh nhau (ví dụ: ", ," -> ",", ", ." -> ".")
    # (chỉ gộp khi giữa các dấu có khoảng trắng; giữ nguyên "p.m.," hay "Mr.," hợp lệ)
    text = re.sub(r"\s*([,.!?;:])(?:\s+[,.!?;:])+", r"\1", text)

    # Xóa dấu phẩy, chấm phẩy, hai chấm hoặc gạch ngang bị mồ côi ở ngay đầu chuỗi
    text = re.sub(r"^[\s,.;:\-–—]+", "", text)

    # Xóa khoảng trắng thừa trước dấu câu
    text = re.sub(r"\s+([,.!?;:])", r"\1", text)

    # Gộp nhiều khoảng trắng liên tiếp thành 1 khoảng trắng
    text = re.sub(r"\s+", " ", text).strip()

    # Xóa dấu phẩy/chấm phẩy bị bỏ lửng ở cuối câu (nếu không có chữ theo sau)
    text = re.sub(r"[,;:\-–—]+$", "", text).strip()

    # Kiểm tra nếu chuỗi chỉ còn lại dấu câu hoặc rỗng (không chứa chữ cái hay chữ số nào)
    if not text or not re.search(r"[a-zA-Z0-9]", text):
        return ""

    # 3. Chuẩn hóa viết hoa chữ cái đầu tiên của câu
    for i, char in enumerate(text):
        if char.isalpha():
            text = text[:i] + char.upper() + text[i + 1 :]
            break

    return text


def slice_and_export_segment(
    audio: AudioSegment,
    start_sec: float,
    end_sec: float,
    output_filepath: Path,
    pad_start_ms: int = PAD_START_MS,
    pad_end_ms: int = PAD_END_MS,
    floor_sec: Optional[float] = None,
    ceil_sec: Optional[float] = None,
) -> None:
    """
    Cắt phân đoạn âm thanh bằng pydub với biên âm học an toàn (padding time)
    để tránh nuốt âm đuôi (/t/, /d/, /s/) và phụ âm đầu.
    floor_sec / ceil_sec: không cho padding lấn sang phần giới thiệu / phần câu hỏi đã bị loại bỏ.
    """
    total_duration_ms = len(audio)

    # Đổi mốc thời gian thực sang mili-giây
    raw_start_ms = int(round(start_sec * 1000))
    raw_end_ms = int(round(end_sec * 1000))

    # Áp dụng biên an toàn (không lùi quá 0ms và không vượt quá tổng độ dài file)
    safe_start_ms = max(0, raw_start_ms - pad_start_ms)
    safe_end_ms = min(total_duration_ms, raw_end_ms + pad_end_ms)

    # Không để padding lấn sang phần đã bị loại bỏ (lời giới thiệu / câu hỏi)
    if floor_sec is not None:
        safe_start_ms = max(safe_start_ms, min(int(round(floor_sec * 1000)), raw_start_ms))
    if ceil_sec is not None:
        safe_end_ms = min(safe_end_ms, max(int(round(ceil_sec * 1000)), raw_end_ms))

    if safe_end_ms <= safe_start_ms:
        raise ValueError(f"Mốc thời gian cắt không hợp lệ: {safe_start_ms}ms -> {safe_end_ms}ms")

    sliced_audio = audio[safe_start_ms:safe_end_ms]
    sliced_audio.export(str(output_filepath), format="mp3")


# ====================================================================
# LOẠI BỎ PHẦN GIỚI THIỆU VÀ PHẦN ĐỌC CÂU HỎI
# Cấu trúc một file Part 3 / Part 4:
#   [1] Lời giới thiệu: "Questions 65 through 67 refer to the following conversation."
#   [2] Nội dung hội thoại / bài nói   <-- CHỈ GIỮ PHẦN NÀY
#   [3] Đọc câu hỏi: "Number 65. What does ... ? Number 66. Look at the graphic. ..."
# ====================================================================
INTRO_RE = re.compile(r"\brefer to the following\b", re.IGNORECASE)
RANGE_RE = re.compile(r"questions?\s+(\d{1,3})\s*(?:-|–|—|through|to|and)\s*(\d{1,3})", re.IGNORECASE)
MARKER_RE = re.compile(r"^\W*(?:number|no\.?|question)\s*(\d{1,3})\b", re.IGNORECASE)
FILENAME_RANGE_RE = re.compile(r"(?<!\d)(\d{2,3})[-_](\d{2,3})(?!\d)")  # vd ...-P3-065-067

_ABBR_NO_BREAK = {"mr.", "mrs.", "ms.", "dr.", "prof.", "st.", "vs.", "inc.", "ltd.", "co.", "corp.", "jr.", "sr.", "mt."}
_DAYS_MONTHS = {
    "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday",
    "january", "february", "march", "april", "may", "june", "july", "august",
    "september", "october", "november", "december",
}


def _is_sentence_end(word: str, next_word: Optional[str]) -> bool:
    """True nếu `word` là từ cuối của một câu (dựa vào dấu . ? !)."""
    w = word.strip()
    if not re.search(r"[.!?][\"')\]]*$", w) or re.search(r"(?:\.{2,}|…)[\"')\]]*$", w):
        return False
    core = re.sub(r"[\"')\]]+$", "", w).lower()
    if core in _ABBR_NO_BREAK:
        return False
    if core in {"a.m.", "p.m."} or re.fullmatch(r"(?:[a-z]\.){2,}", core):
        if next_word is None:
            return True
        nxt = re.sub(r"^[\"'(\[]+", "", next_word.strip())
        return nxt[:1].isupper() and nxt.lower().rstrip(",.!?") not in _DAYS_MONTHS
    return True


# ====================================================================
# PHẦN 1: TỪ -> CÂU
# Cắt theo ranh giới CÂU THẬT (dấu . ? !) trên toàn bộ dòng từ của file,
# KHÔNG cắt theo segment của Whisper (segment hay kết thúc giữa câu,
# vd "...clears the" | "Train tracks.").
# ====================================================================
Word = Tuple[str, float, float, bool]  # (text, start, end, là từ đầu segment)

_FUNCTION_WORDS = {
    "the", "a", "an", "of", "to", "in", "on", "at", "by", "for", "with", "and", "but", "or", "as", "from",
    "into", "than", "that", "which", "who", "while", "when", "if", "so", "your", "our", "their", "his", "her",
    "its", "this", "these", "those", "is", "are", "was", "were", "be", "been", "will", "would", "can", "could",
    "should", "may", "might", "must", "have", "has", "had", "do", "does", "did", "not", "all", "some", "any",
    "each", "every", "because", "before", "after", "until", "about", "over", "under", "also", "then",
}


def collect_words(segments_generator) -> List[Word]:
    """Gom toàn bộ từ (kèm timestamp) của mọi segment thành MỘT dòng từ liên tục."""
    words: List[Word] = []
    for seg in segments_generator:
        seg_words = list(getattr(seg, "words", None) or [])
        if seg_words:
            for i, w in enumerate(seg_words):
                words.append((w.word, float(w.start), float(w.end), i == 0))
        else:  # hiếm: segment không có timestamp từ -> chia đều theo thời gian
            toks = str(seg.text).split()
            if toks:
                dt = (float(seg.end) - float(seg.start)) / len(toks)
                for i, t in enumerate(toks):
                    words.append((" " + t, float(seg.start) + i * dt, float(seg.start) + (i + 1) * dt, i == 0))
    return words


def repair_segment_joins(words: List[Word]) -> List[Word]:
    """Whisper hay viết hoa chữ đầu segment dù câu chưa kết thúc ("... clears the" | "Train tracks.").
    Hạ chữ thường nếu từ đó là từ chức năng hoặc xuất hiện dạng chữ thường ở chỗ khác trong file.
    (Gemini / script chuẩn xử lý tốt hơn; đây chỉ là phương án dự phòng.)"""
    lower_seen = {
        re.sub(r"[^a-z']", "", w[0].strip().lower())
        for w in words
        if w[0].strip()[:1].islower()
    }
    out: List[Word] = []
    for i, w in enumerate(words):
        text = w[0]
        if i > 0 and w[3] and not re.search(r"[.!?][\"')\]]*$", words[i - 1][0].strip()):
            core = text.strip()
            m = re.match(r"^([\"'(\[]*)([A-Z])([a-z']*)([^A-Za-z]*)$", core)
            if m and core != "I" and not re.match(r"^I['’]", core):
                key = (m.group(2) + m.group(3)).lower()
                if key in _FUNCTION_WORDS or key in lower_seen:
                    fixed = m.group(1) + m.group(2).lower() + m.group(3) + m.group(4)
                    text = text.replace(core, fixed, 1)
        out.append((text, w[1], w[2], w[3]))
    return out


def split_into_sentences(words: List[Word]) -> List[Dict[str, object]]:
    """Tách dòng từ thành các câu theo dấu . ? ! (câu có thể trải qua nhiều segment)."""
    units: List[Dict[str, object]] = []
    a = 0
    for i, w in enumerate(words):
        nxt = words[i + 1][0] if i + 1 < len(words) else None
        if i == len(words) - 1 or _is_sentence_end(w[0], nxt):
            chunk = words[a : i + 1]
            units.append({
                "a": a, "b": i + 1,
                "text": "".join(x[0] for x in chunk).strip(),
                "start": chunk[0][1], "end": chunk[-1][2],
            })
            a = i + 1
    return units


def locate_content_by_rules(units: List[Dict[str, object]], filename: str) -> Tuple[int, int]:
    """Trả về (first, end): giữ units[first:end]. Dựa vào cấu trúc cố định của đề TOEIC."""
    n = len(units)

    # 1. Lời giới thiệu: câu chứa "refer to the following" nằm trong vài câu đầu
    intro_idx = None
    for i in range(min(n, 4)):
        if INTRO_RE.search(str(units[i]["text"])):
            intro_idx = i
    first = 0 if intro_idx is None else intro_idx + 1

    # 2. Số câu hỏi đầu tiên (để nhận đúng "Number 65"): từ lời giới thiệu, nếu không có thì từ tên file
    first_q: Optional[int] = None
    if intro_idx is not None:
        m = RANGE_RE.search(str(units[intro_idx]["text"]))
        if m:
            first_q = int(m.group(1))
    if first_q is None:
        fm = list(FILENAME_RANGE_RE.finditer(filename))
        if fm:
            first_q = int(fm[-1].group(1))

    # 3. Điểm bắt đầu phần đọc câu hỏi: câu mở đầu bằng "Number <số câu đầu tiên>"
    q_idx = None
    for i in range(first, n):
        mm = MARKER_RE.match(str(units[i]["text"]))
        if mm and (first_q is None or int(mm.group(1)) == first_q):
            q_idx = i
            break
    if q_idx is None and first_q is not None:  # dự phòng khi Whisper nghe sai số
        for i in range(first, n):
            mm = MARKER_RE.match(str(units[i]["text"]))
            if mm and 32 <= int(mm.group(1)) <= 100 and len(str(units[i]["text"]).split()) <= 4:
                q_idx = i
                break

    return first, (q_idx if q_idx is not None else n)


def _parse_gemini_range(raw: str, n: int) -> Tuple[int, int]:
    """Đọc JSON {"content_first_id": a, "content_last_id": b} và kiểm tra hợp lệ."""
    cleaned = re.sub(r"^```(?:json)?\s*|\s*```$", "", raw.strip(), flags=re.IGNORECASE)
    data = json.loads(cleaned)
    first, last = int(data["content_first_id"]), int(data["content_last_id"])
    if not (0 <= first <= last < n):
        raise ValueError(f"Gemini trả về khoảng không hợp lệ: {first}-{last} (có {n} câu)")
    return first, last + 1


def _gemini_api_key() -> Optional[str]:
    return next((os.environ[k] for k in GEMINI_KEY_ENVS if os.environ.get(k)), None)


def gemini_available() -> bool:
    """Có khóa API và đã cài google-genai."""
    if not _gemini_api_key():
        return False
    try:
        import google.genai  # noqa: F401
        return True
    except ImportError:
        return False


def _gemini_json(prompt: str) -> str:
    """Gọi Gemini, yêu cầu trả về JSON, nhiệt độ 0 để kết quả ổn định."""
    api_key = _gemini_api_key()
    if not api_key:
        raise RuntimeError(f"Chưa đặt biến môi trường {' hoặc '.join(GEMINI_KEY_ENVS)}")
    try:
        from google import genai
        from google.genai import types
    except ImportError as exc:
        raise RuntimeError("Thiếu thư viện google-genai. Chạy: pip install google-genai") from exc
    client = genai.Client(api_key=api_key)
    resp = client.models.generate_content(
        model=GEMINI_MODEL,
        contents=prompt,
        config=types.GenerateContentConfig(response_mime_type="application/json", temperature=0),
    )
    return resp.text or ""


def locate_content_by_gemini(units: List[Dict[str, object]], filename: str) -> Tuple[int, int]:
    """Nhờ Gemini (GEMINI_MODEL) xác định đoạn hội thoại / bài nói."""
    numbered = "\n".join(f"{i}: {u['text']}" for i, u in enumerate(units))
    prompt = (
        "Below is the transcript of ONE TOEIC Listening Part 3 or Part 4 audio clip, split into numbered "
        "sentences (transcription may contain small errors). The clip always has this order:\n"
        "(1) a short narrator introduction, e.g. \"Questions 65 through 67 refer to the following conversation.\";\n"
        "(2) the actual conversation between speakers (Part 3) or the talk / announcement / voicemail / "
        "tour speech (Part 4);\n"
        "(3) the narrator reading the exam questions, e.g. \"Number 65. What does the woman say ...?\", "
        "\"Number 66. Look at the graphic. Which option ...?\".\n"
        "Return ONLY a JSON object {\"content_first_id\": <id of the first sentence of part 2>, "
        "\"content_last_id\": <id of the last sentence of part 2>}. Exclude the introduction and ALL "
        "question reading.\n\n"
        f"File name: {filename}\nSentences:\n{numbered}"
    )
    return _parse_gemini_range(_gemini_json(prompt), len(units))


def select_content_range(units: List[Dict[str, object]], filename: str) -> Tuple[int, int]:
    """Xác định phần hội thoại / bài nói: giữ units[first:end]; bỏ lời giới thiệu và phần đọc câu hỏi."""
    n = len(units)
    if FILTER_MODE == "off" or n == 0:
        return 0, n

    method = "rules"
    try:
        if FILTER_MODE == "gemini":
            try:
                first, end = locate_content_by_gemini(units, filename)
                method = "gemini"
            except Exception as exc:
                logger.warning(f"[{filename}] Gemini lỗi ({exc}). Chuyển sang quy tắc cấu trúc đề.")
                first, end = locate_content_by_rules(units, filename)
        else:
            first, end = locate_content_by_rules(units, filename)
    except Exception as exc:
        logger.warning(f"[{filename}] Không xác định được phần cần loại bỏ ({exc}). Giữ nguyên toàn bộ.")
        return 0, n

    if first >= end:
        logger.warning(f"[{filename}] Kết quả lọc rỗng. Giữ nguyên toàn bộ để tránh mất dữ liệu.")
        return 0, n
    if first == 0 and end == n:
        logger.warning(
            f"[{filename}] Không tìm thấy lời giới thiệu / mốc 'Number NN'. Giữ nguyên toàn bộ "
            "(thử FILTER_MODE = 'gemini' hoặc kiểm tra transcript.json)."
        )
    else:
        logger.info(f"[{filename}] ({method}) Bỏ {first} câu giới thiệu và {n - end} câu phần câu hỏi, giữ {end - first}/{n} câu.")
    return first, end


# ====================================================================
# PHẦN 2: CHUẨN HÓA CÂU (script chuẩn của bạn / Gemini) rồi GÁN MỐC THỜI GIAN
# ====================================================================
def load_reference_lines(audio_path: Path) -> Optional[List[str]]:
    """Nếu có file script chuẩn cùng tên (vd inputs/ten_file.txt, mỗi dòng một câu) thì dùng nó.
    Chấp nhận dòng đánh số kiểu "1. Câu thứ nhất"."""
    ref = audio_path.with_suffix(".txt")
    if not ref.is_file():
        return None
    try:
        raw = ref.read_text(encoding="utf-8-sig")
    except Exception as exc:
        logger.warning(f"Không đọc được script chuẩn '{ref.name}': {exc}")
        return None
    lines = [re.sub(r"^\s*\d+\s*[.)\-:]\s*", "", ln).strip() for ln in raw.splitlines()]
    lines = [ln for ln in lines if re.search(r"[A-Za-z0-9]", ln)]
    return lines or None


def normalize_with_gemini(content_text: str, filename: str) -> List[str]:
    """Nhờ Gemini sửa dấu câu / viết hoa và trả về danh sách CÂU HOÀN CHỈNH theo đúng thứ tự."""
    prompt = (
        "Below is a raw automatic transcript (Whisper) of a TOEIC Listening Part 3/4 passage. It may contain wrong "
        "punctuation, wrong capitalization (e.g. a sentence broken in the middle and the next word wrongly "
        "capitalized), sentences split or merged incorrectly, and a few misheard words.\n"
        "Rewrite it as a list of COMPLETE sentences, in the original order, covering the whole transcript:\n"
        "- Each item must be exactly one complete grammatical sentence (never cut a sentence in the middle).\n"
        "- Fix punctuation and capitalization (e.g. \"Attention, please!\", \"7 p.m.\", proper nouns).\n"
        "- Do NOT paraphrase, summarize, add or delete content. Keep the speakers' own words; only fix an "
        "obviously misheard word.\n"
        "- Remove filler sounds (uh, um, er).\n"
        "Return ONLY JSON: {\"sentences\": [\"...\", \"...\"]}\n\n"
        f"File name: {filename}\nTranscript:\n{content_text}"
    )
    raw = _gemini_json(prompt)
    cleaned = re.sub(r"^```(?:json)?\s*|\s*```$", "", raw.strip(), flags=re.IGNORECASE)
    data = json.loads(cleaned)
    sentences = data["sentences"] if isinstance(data, dict) else data
    out = [str(s).strip() for s in sentences if re.search(r"[A-Za-z0-9]", str(s))]
    if not out:
        raise ValueError("Gemini không trả về câu nào")
    return out


def _norm_token(t: str) -> str:
    return re.sub(r"[^a-z0-9]", "", t.lower())


def _line_tokens(line: str) -> List[str]:
    line = re.sub(r"\b([ap])\.\s?m\b\.?", r"\1m", line, flags=re.IGNORECASE)  # "7 P. M." -> "7 pm"
    return [tok for tok in (_norm_token(t) for t in line.split()) if tok]


def align_lines_to_words(
    lines: List[str], words: List[Word], min_line_ratio: float = 0.6, min_word_cov: float = 0.7
) -> Optional[List[Dict[str, object]]]:
    """Gán mốc thời gian cho từng câu chuẩn bằng cách đối chiếu từng từ với dòng từ của Whisper.
    Trả về None nếu độ khớp quá thấp (để tránh cắt sai)."""
    import difflib

    w_tokens, w_index = [], []
    for i, w in enumerate(words):
        tok = _norm_token(w[0])
        if tok:
            w_tokens.append(tok)
            w_index.append(i)

    l_tokens: List[str] = []
    sent_range: List[Tuple[int, int]] = []
    for ln in lines:
        toks = _line_tokens(ln)
        sent_range.append((len(l_tokens), len(l_tokens) + len(toks)))
        l_tokens.extend(toks)
    if not w_tokens or not l_tokens:
        return None

    sm = difflib.SequenceMatcher(None, w_tokens, l_tokens, autojunk=False)
    match: Dict[int, int] = {}  # chỉ số token của dòng chuẩn -> chỉ số từ trong `words`
    for i, j, size in sm.get_matching_blocks():
        for k in range(size):
            match[j + k] = w_index[i + k]

    line_ratio = len(match) / len(l_tokens)
    word_cov = len(match) / len(w_tokens)
    if line_ratio < min_line_ratio or word_cov < min_word_cov:
        logger.warning(f"Độ khớp script/Whisper thấp (câu {line_ratio:.0%}, từ {word_cov:.0%}).")
        return None

    spans: List[Optional[List[int]]] = []  # [lo, hi, lead_unmatched, trail_unmatched]
    for s, e in sent_range:
        hit = [j for j in range(s, e) if j in match]
        if not hit:
            spans.append(None)
            continue
        spans.append([match[hit[0]], match[hit[-1]], hit[0] - s, (e - 1) - hit[-1]])

    # Từ chưa khớp nằm giữa hai câu: chia cho câu nào còn "thiếu" từ ở đầu / cuối
    valid = [k for k, sp in enumerate(spans) if sp is not None]
    for a, b in zip(valid, valid[1:]):
        prev, nxt = spans[a], spans[b]
        gap = nxt[0] - prev[1] - 1
        if gap > 0:
            give_prev = min(prev[3], gap)
            give_next = min(nxt[2], gap - give_prev)
            prev[1] += give_prev
            nxt[0] -= give_next
    if valid:
        first_sp, last_sp = spans[valid[0]], spans[valid[-1]]
        first_sp[0] = max(0, first_sp[0] - first_sp[2])
        last_sp[1] = min(len(words) - 1, last_sp[1] + last_sp[3])

    result: List[Dict[str, object]] = []
    for line, sp in zip(lines, spans):
        if sp is None:
            logger.warning(f"Không gán được mốc thời gian cho câu, bỏ qua: '{line[:60]}'")
            continue
        result.append({"text": line, "start": words[sp[0]][1], "end": words[sp[1]][2]})
    return result or None


def tighten_to_speech(audio: AudioSegment, sentences: List[Dict[str, object]]) -> List[Dict[str, object]]:
    """Cắt bỏ khoảng lặng thừa ở đầu/cuối mỗi câu theo âm thanh thật
    (Whisper hay kéo dài mốc của từ đầu/cuối qua khoảng lặng)."""
    if not TRIM_SILENCE or audio.dBFS == float("-inf"):
        return sentences
    thresh = audio.dBFS - TRIM_THRESH_BELOW_AVG_DB
    for s in sentences:
        lo = max(0, int(round(float(s["start"]) * 1000)))
        hi = min(len(audio), int(round(float(s["end"]) * 1000)))
        if hi - lo < 300:
            continue
        ranges = detect_nonsilent(audio[lo:hi], min_silence_len=TRIM_MIN_SILENCE_MS, silence_thresh=thresh, seek_step=10)
        if ranges and (ranges[-1][1] - ranges[0][0]) >= 300:
            s["start"], s["end"] = (lo + ranges[0][0]) / 1000, (lo + ranges[-1][1]) / 1000
    return sentences


# ====================================================================
# PART 1 & PART 2: bỏ "Number N." và các nhãn A/B/C/D, mỗi đáp án một file + trường "index"
#   Part 1: "Number five." -> A. <mô tả> -> B. <mô tả> -> C. <mô tả> -> D. <mô tả>
#   Part 2: "Number 30." -> <câu hỏi> -> A. <đáp án> -> B. <đáp án> -> C. <đáp án>
# ====================================================================
LABEL_PAUSE_SEC = 0.45          # nhãn A/B/C/D thường cách câu sau ít nhất ngần này giây
MIN_QUESTION_WORDS = 3          # câu hỏi Part 2 ngắn hơn mức này coi là rác
OPTION_LETTERS = "ABCD"
# Whisper đôi khi nghe tên chữ cái thành từ khác ("Bee", "See", "Dee"...)
LETTER_MAP = {
    "a": 1, "ay": 1, "aye": 1, "eh": 1,
    "b": 2, "bee": 2, "be": 2,
    "c": 3, "see": 3, "sea": 3, "cee": 3,
    "d": 4, "dee": 4,
}
_SENT_PUNCT_RE = re.compile(r"[.!?][\"')\]]*$")


def detect_part(filename: str) -> Optional[int]:
    """Đoán Part từ tên file (…-P2-030, …-p1-05…). Không đoán được -> None."""
    m = re.search(r"(?<![A-Za-z0-9])[Pp]([1-7])(?![0-9])", Path(filename).stem)
    return int(m.group(1)) if m else None


def find_option_labels(words: List[Word], max_label: int = 4) -> List[Tuple[int, int]]:
    """Tìm các nhãn A, B, C, D đọc riêng (một từ đứng một mình, theo đúng thứ tự).
    Trả về [(chỉ số từ, giá trị 1..4)]."""
    labels: List[Tuple[int, int]] = []
    expected = 1
    for i, w in enumerate(words):
        val = LETTER_MAP.get(re.sub(r"[^a-z]", "", w[0].lower()))
        if val is None or val < expected or val > max_label:
            continue
        prev_ok = i == 0 or w[3] or bool(_SENT_PUNCT_RE.search(words[i - 1][0].strip()))
        nxt = words[i + 1] if i + 1 < len(words) else None
        next_ok = (
            nxt is None or nxt[3] or (nxt[1] - w[2]) >= LABEL_PAUSE_SEC
            or bool(_SENT_PUNCT_RE.search(w[0].strip()))
        )
        if prev_ok and next_ok:
            labels.append((i, val))
            expected = val + 1
    return labels


def question_start_index(words: List[Word], upto: int) -> int:
    """Bỏ phần 'Number 30.' / 'Number five.' ở đầu; trả về chỉ số từ đầu tiên của câu hỏi."""
    for i in range(min(upto, 3)):
        if re.sub(r"[^a-z]", "", words[i][0].lower()) in ("number", "no"):
            for j in range(i + 1, min(i + 5, upto)):
                if _SENT_PUNCT_RE.search(words[j][0].strip()):
                    return j + 1
            return min(i + 2, upto)
    return 0


def _group_item(words: List[Word], a: int, b: int, index: Optional[int]) -> Dict[str, object]:
    """Gói các từ words[a..b] thành một clip, kèm giới hạn padding (giữa từ kế bên và từ đầu/cuối)."""
    return {
        "text": "".join(w[0] for w in words[a : b + 1]).strip(),
        "start": words[a][1],
        "end": words[b][2],
        "floor": (words[a - 1][2] + words[a][1]) / 2 if a > 0 else None,
        "ceil": (words[b][2] + words[b + 1][1]) / 2 if b + 1 < len(words) else None,
        "index": index,
        "label": OPTION_LETTERS[index - 1] if index else None,
    }


def build_option_clips(
    words: List[Word], name: str, part: Optional[int], audio: Optional[AudioSegment]
) -> Optional[List[Dict[str, object]]]:
    """Part 1/2: trả về [câu hỏi (Part 2)] + [đáp án A, B, C, (D)], mỗi đáp án có index 1..4."""
    labels = find_option_labels(words)
    if len(labels) < 2:
        logger.warning(f"[{name}] Không tìm thấy nhãn A/B/C/D đọc riêng. Dùng cách cắt theo câu thông thường.")
        return None
    expected_n = {1: 4, 2: 3}.get(part or 0)
    if expected_n and len(labels) != expected_n:
        logger.warning(f"[{name}] Part {part} cần {expected_n} đáp án nhưng tìm thấy {len(labels)} nhãn: "
                       f"{''.join(OPTION_LETTERS[v - 1] for _, v in labels)}. Hãy kiểm tra kết quả.")

    items: List[Dict[str, object]] = []

    # Câu hỏi (chỉ Part 2): nằm giữa "Number N." và nhãn A
    first_label = labels[0][0]
    qs = question_start_index(words, first_label)
    if part != 1 and first_label - qs >= MIN_QUESTION_WORDS:
        items.append(_group_item(words, qs, first_label - 1, None))

    # Mỗi đáp án = các từ nằm giữa nhãn này và nhãn kế tiếp
    for k, (li, val) in enumerate(labels):
        end_i = (labels[k + 1][0] if k + 1 < len(labels) else len(words)) - 1
        if end_i > li:
            items.append(_group_item(words, li + 1, end_i, val))

    if audio is not None:
        tighten_to_speech(audio, items)
    logger.info(f"[{name}] Part {part or '?'}: giữ {len(items)} clip (đã bỏ 'Number N.' và nhãn A/B/C/D).")
    return items


def _word_count(text: str) -> int:
    return len(re.findall(r"[A-Za-z0-9']+", text))


def merge_short_sentences(sentences: List[Dict[str, object]]) -> List[Dict[str, object]]:
    """Gộp câu quá ngắn vào câu kề bên cùng mạch nói.
    Giữa hai người nói luôn có khoảng lặng dài hơn so với trong cùng một người nói,
    nên chọn câu kề bên có khoảng lặng NHỎ hơn (bằng nhau thì ưu tiên gộp với câu sau:
    "Excellent. I'll send it right away.")."""
    items = [dict(s) for s in sentences]
    merged = 0
    changed = True
    while changed and len(items) > 1:
        changed = False
        for i, s in enumerate(items):
            if _word_count(str(s["text"])) > SHORT_SENTENCE_MAX_WORDS and not s.get("short"):
                continue
            cand = []  # (khoảng lặng, ưu tiên, vị trí bên trái của cặp cần gộp)
            if i + 1 < len(items):
                nxt = items[i + 1]
                gap = float(nxt["start"]) - float(s["end"])
                if gap <= MERGE_MAX_GAP_SEC and float(nxt["end"]) - float(s["start"]) <= MERGE_MAX_CHUNK_SEC:
                    cand.append((gap, 0, i))
            if i > 0:
                prv = items[i - 1]
                gap = float(s["start"]) - float(prv["end"])
                if gap <= MERGE_MAX_GAP_SEC and float(s["end"]) - float(prv["start"]) <= MERGE_MAX_CHUNK_SEC:
                    cand.append((gap, 1, i - 1))
            if not cand:
                continue
            left = min(cand)[2]
            a, b = items[left], items[left + 1]
            # Hai câu cụt gộp lại ("All right." + "That's great.") vẫn là một cụm cụt -> tiếp tục gộp sang câu kề bên
            both_short = all(
                _word_count(str(x["text"])) <= SHORT_SENTENCE_MAX_WORDS or x.get("short") for x in (a, b)
            )
            items[left : left + 2] = [{"text": f"{str(a['text']).strip()} {str(b['text']).strip()}",
                                       "start": a["start"], "end": b["end"], "short": both_short}]
            merged += 1
            changed = True
            break
    if merged:
        logger.info(f"Đã gộp {merged} câu quá ngắn (<= {SHORT_SENTENCE_MAX_WORDS} từ) vào câu kề bên.")
    return items


def build_sentences(
    words: List[Word], audio_path: Path, audio: Optional[AudioSegment] = None
) -> List[Dict[str, object]]:
    """Từ dòng từ của Whisper -> danh sách câu hoàn chỉnh kèm mốc thời gian (start, end, text, floor, ceil)."""
    name = audio_path.name
    words = repair_segment_joins(words)
    units = split_into_sentences(words)
    if not units:
        return []

    # Part 1 & 2 (đáp án A/B/C/D): theo tên file, hoặc tự nhận diện qua cấu trúc nhãn A-B-C
    part = detect_part(name)
    if part in (1, 2) or (
        part is None
        and not any(INTRO_RE.search(str(u["text"])) for u in units[:4])
        and len(find_option_labels(words)) >= 3
    ):
        option_clips = build_option_clips(words, name, part, audio)
        if option_clips is not None:
            return option_clips

    first, end = select_content_range(units, name)
    lo_w, hi_w = int(units[first]["a"]), int(units[end - 1]["b"])
    content = words[lo_w:hi_w]
    floor = words[lo_w - 1][2] if lo_w > 0 else None
    ceil = words[hi_w][1] if hi_w < len(words) else None

    # --- chuẩn hóa văn bản: script chuẩn > Gemini > quy tắc dấu câu ---
    lines: Optional[List[str]] = None
    source = "rules"
    ref = load_reference_lines(audio_path)
    if ref:
        lines, source = ref, "script chuẩn (.txt)"
    elif TEXT_MODE in ("auto", "gemini") and gemini_available():
        try:
            lines = normalize_with_gemini("".join(w[0] for w in content).strip(), name)
            source = "gemini"
        except Exception as exc:
            logger.warning(f"[{name}] Gemini chuẩn hóa lỗi ({exc}). Dùng quy tắc dấu câu.")
    elif TEXT_MODE == "gemini":
        logger.warning(f"[{name}] Chưa có GEMINI_API_KEY. Dùng quy tắc dấu câu.")

    sentences: Optional[List[Dict[str, object]]] = None
    if lines:
        sentences = align_lines_to_words(lines, content)
        if sentences is None:
            logger.warning(f"[{name}] Không gán được mốc thời gian cho {source}. Dùng quy tắc dấu câu.")
            source = "rules"
    if sentences is None:
        sentences = [{"text": u["text"], "start": u["start"], "end": u["end"]} for u in split_into_sentences(content)]
    logger.info(f"[{name}] Nguồn câu: {source} -> {len(sentences)} câu.")

    if audio is not None:
        sentences = tighten_to_speech(audio, sentences)

    if MERGE_SHORT:
        sentences = merge_short_sentences(sentences)

    # Padding không được lấn sang câu kề bên / phần đã loại bỏ: chặn ở giữa khoảng hở
    for i, s in enumerate(sentences):
        s["floor"] = (float(sentences[i - 1]["end"]) + float(s["start"])) / 2 if i > 0 else floor
        s["ceil"] = (float(s["end"]) + float(sentences[i + 1]["start"])) / 2 if i + 1 < len(sentences) else ceil
    return sentences


def process_single_audio_file(
    audio_path: Path,
    model: WhisperModel,
    output_base_dir: Path,
) -> Optional[int]:
    """
    Xử lý một file audio:
    - Đọc audio bằng pydub.
    - Nhận diện giọng nói với Faster-Whisper + Silero VAD (timestamp từng từ).
    - Dựng lại CÂU HOÀN CHỈNH (không phụ thuộc segment của Whisper), loại bỏ phần giới thiệu / câu hỏi.
    - Chuẩn hóa văn bản bằng script chuẩn (.txt) hoặc Gemini, gán mốc thời gian theo từng từ.
    - Cắt xuất từng câu ra file .mp3 và lưu metadata transcript.json.
    """
    stem_name = audio_path.stem
    file_output_dir = output_base_dir / stem_name
    file_output_dir.mkdir(parents=True, exist_ok=True)

    # 1. Nạp file âm thanh bằng pydub
    try:
        audio = AudioSegment.from_file(str(audio_path))
    except CouldntDecodeError as decode_err:
        logger.error(f"Lỗi codec khi giải mã file '{audio_path.name}': {decode_err}")
        return None
    except FileNotFoundError as fnf_err:
        logger.error(
            f"Không tìm thấy FFmpeg hoặc file '{audio_path.name}'. Hãy chắc chắn đã cài đặt ffmpeg: {fnf_err}"
        )
        return None
    except Exception as exc:
        logger.error(f"Không thể đọc file audio '{audio_path.name}': {exc}")
        return None

    # 2. Nhận diện giọng nói bằng Faster-Whisper kèm cấu hình Silero VAD
    try:
        segments_generator, _info = model.transcribe(
            audio_to_whisper_array(audio),
            language=LANGUAGE,
            vad_filter=True,
            vad_parameters=VAD_PARAMETERS,
            word_timestamps=True,
            initial_prompt=INITIAL_PROMPT,
        )
        words = collect_words(segments_generator)
    except Exception as exc:
        logger.error(f"Lỗi khi nhận diện giọng nói trên file '{audio_path.name}': {exc}")
        return None

    # 3. Dựng câu hoàn chỉnh + loại bỏ giới thiệu / câu hỏi + chuẩn hóa văn bản
    try:
        sentences = build_sentences(words, audio_path, audio)
    except Exception as exc:
        logger.error(f"Lỗi khi dựng câu của file '{audio_path.name}': {exc}")
        return None

    metadata_list: List[Dict[str, object]] = []
    sentence_idx = 0

    # 4. Cắt audio từng câu
    try:
        for item in sentences:
            cleaned_text = clean_transcript_text(str(item["text"]))
            if not cleaned_text:
                logger.debug(f"[{audio_path.name}] Bỏ qua câu rác: '{item['text']}'")
                continue

            sentence_idx += 1
            sentence_filename = f"{stem_name}_sentence_{sentence_idx:02d}.mp3"
            sentence_filepath = file_output_dir / sentence_filename

            # Giữ nguyên mốc thời gian âm thanh thực tế (start & end) trong metadata để luyện Shadowing đúng nhịp
            start_time = round(float(item["start"]), 2)
            end_time = round(float(item["end"]), 2)
            duration = round(end_time - start_time, 2)

            # Cắt audio với biên an toàn (-100ms đầu, +150ms cuối), không lấn sang câu kề bên
            slice_and_export_segment(
                audio=audio,
                start_sec=float(item["start"]),
                end_sec=float(item["end"]),
                output_filepath=sentence_filepath,
                pad_start_ms=PAD_START_MS,
                pad_end_ms=PAD_END_MS,
                floor_sec=item.get("floor"),
                ceil_sec=item.get("ceil"),
            )

            entry: Dict[str, object] = {
                "id": sentence_idx,
                "filename": sentence_filename,
                "start_time": start_time,
                "end_time": end_time,
                "duration": duration,
            }
            if "index" in item:  # Part 1 & 2: số thứ tự đáp án (1=A, 2=B, ...); câu hỏi -> null
                entry["index"] = item["index"]
                entry["label"] = item["label"]
            entry["text"] = cleaned_text
            metadata_list.append(entry)
    except Exception as exc:
        logger.error(f"Lỗi trong quá trình cắt file '{audio_path.name}': {exc}")
        return None

    # 5. Xuất file transcript.json trong thư mục con
    transcript_json_path = file_output_dir / "transcript.json"
    try:
        with open(transcript_json_path, "w", encoding="utf-8") as f:
            json.dump(metadata_list, f, ensure_ascii=False, indent=2)
    except Exception as exc:
        logger.error(f"Không thể ghi file metadata '{transcript_json_path}': {exc}")
        return None

    return sentence_idx


def get_audio_files(input_dir: Path) -> List[Path]:
    """
    Quét toàn bộ các file .mp3, .wav, .m4a trong thư mục đầu vào.
    """
    if not input_dir.exists():
        logger.warning(f"Thư mục đầu vào '{input_dir}' chưa tồn tại. Đang tự động tạo thư mục...")
        input_dir.mkdir(parents=True, exist_ok=True)
        return []

    audio_files = [
        p
        for p in sorted(input_dir.iterdir())
        if p.is_file() and p.suffix.lower() in SUPPORTED_EXTENSIONS
    ]
    return audio_files


def process_batch(
    input_dir: Path = INPUT_DIR,
    output_dir: Path = OUTPUT_DIR,
) -> None:
    """
    Hàm điều phối xử lý hàng loạt (Batch Processing) toàn bộ file audio trong ./inputs/.
    """
    audio_files = get_audio_files(input_dir)

    if not audio_files:
        logger.warning(
            f"Không tìm thấy file âm thanh hợp lệ ({', '.join(SUPPORTED_EXTENSIONS)}) trong '{input_dir.resolve()}'. "
            "Vui lòng copy file TOEIC Listening vào thư mục này rồi chạy lại script."
        )
        return

    output_dir.mkdir(parents=True, exist_ok=True)
    logger.info(f"Tìm thấy {len(audio_files)} file audio cần xử lý. Đang khởi tạo mô hình Faster-Whisper...")

    try:
        model = load_whisper_model(MODEL_SIZE)
    except Exception as exc:
        logger.critical(f"Dừng chương trình do lỗi khởi tạo mô hình: {exc}")
        return

    success_files = 0
    total_sentences = 0

    # Quản lý tiến trình quét thư mục bằng tqdm
    with tqdm(audio_files, desc="Đang xử lý Batch TOEIC Audio", unit="file") as pbar:
        for audio_path in pbar:
            pbar.set_postfix(file=audio_path.name)
            num_sentences = process_single_audio_file(
                audio_path=audio_path,
                model=model,
                output_base_dir=output_dir,
            )

            if num_sentences is not None:
                success_files += 1
                total_sentences += num_sentences
                logger.info(
                    f"Hoàn tất '{audio_path.name}': Đã cắt {num_sentences} câu -> '{output_dir / audio_path.stem}'"
                )
            else:
                logger.warning(f"Bỏ qua '{audio_path.name}' do gặp lỗi trong quá trình xử lý.")

    logger.info(
        f"=== HOÀN TẤT BATCH PROCESSING: Xử lý thành công {success_files}/{len(audio_files)} file, "
        f"tổng cộng {total_sentences} câu được trích xuất. ==="
    )


if __name__ == "__main__":
    process_batch()