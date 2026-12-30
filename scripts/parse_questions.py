#!/usr/bin/env python3
"""
Script bóc tách câu hỏi trắc nghiệm môn Chủ nghĩa xã hội khoa học (CNXHKH)
từ các file PDF đề thi trong thư mục raw_docs/ bằng PyMuPDF (fitz).

Tính năng:
- Tự động nhận diện các file đề trắc nghiệm trong raw_docs/ (bỏ qua slide bài giảng / đề cương lý thuyết).
- Trích xuất câu hỏi, các phương án A/B/C/D và đáp án đúng:
  + File 215 câu: tự động đối chiếu với bảng đáp án ở 2 trang cuối.
  + Các file trắc nghiệm khác: tự động nhận diện đáp án được đánh dấu bằng
    in đậm (bold), in nghiêng (italic), gạch chân (underline), đổi màu chữ hoặc tô nền (highlight).
- Chuẩn hóa lỗi xuống dòng, ký tự ẩn (\u200b, \xa0), dấu câu, Unicode NFC từ PDF.
- Tự động lọc bỏ câu hỏi trùng lặp nội dung giữa các file (ưu tiên giữ bản có đủ đáp án & chất lượng tốt nhất).
- Xuất kết quả ra scripts/raw_questions.json và in thống kê chi tiết ra terminal.
"""

from __future__ import annotations

import hashlib
import json
import os
import re
import sys
import unicodedata
import warnings
from dataclasses import dataclass, field
from pathlib import Path
from typing import Dict, List, Optional, Tuple

try:
    import pymupdf as fitz  # PyMuPDF >= 1.24
except ImportError:
    import fitz  # type: ignore


PROJECT_ROOT = Path(__file__).resolve().parent.parent
RAW_DOCS_DIR = PROJECT_ROOT / "raw_docs"
OUTPUT_JSON_PATH = PROJECT_ROOT / "scripts" / "raw_questions.json"

LETTERS = ("A", "B", "C", "D")


# ---------------------------------------------------------------------------
# Text Normalization & Deduplication Helpers
# ---------------------------------------------------------------------------

def clean_text(text: str) -> str:
    """Chuẩn hóa lỗi xuống dòng, ký tự ẩn, khoảng trắng và Unicode tiếng Việt từ PDF."""
    if not text:
        return ""

    # Chuẩn hóa về Unicode dựng sẵn (NFC) để tránh lỗi tách dấu tiếng Việt
    text = unicodedata.normalize("NFC", text)

    # Xóa các ký tự vô hình / điều khiển thường sinh ra khi xuất PDF từ Word/Google Docs
    text = re.sub(r"[\u200b\u200c\u200d\ufeff\xad]", "", text)
    text = text.replace("\xa0", " ").replace("\t", " ")

    # Chuẩn hóa dấu ngoặc kép / dấu gạch ngang
    text = text.replace("“", '"').replace("”", '"').replace("’", "'").replace("‘", "'")
    text = text.replace("–", "-").replace("—", "-")

    # Gộp dòng bị ngắt giữa câu và rút gọn khoảng trắng thừa
    text = re.sub(r"\s*\r?\n\s*", " ", text)
    text = re.sub(r"\s{2,}", " ", text).strip()

    # Sửa lỗi khoảng trắng trước dấu câu (VD: "hạnh phúc ." -> "hạnh phúc.")
    text = re.sub(r"\s+([,.;:?!])", r"\1", text)
    # Thêm khoảng trắng sau dấu phẩy/chấm phẩy nếu bị dính chữ (tránh đụng số thập phân 1,5)
    text = re.sub(r"([,;])([^\s\d\"')\]])", r"\1 \2", text)
    # Sửa lỗi dính ngoặc mở / ngoặc đóng
    text = re.sub(r"\(\s+", "(", text)
    text = re.sub(r"\s+\)", ")", text)

    return text.strip()


def normalize_for_dedup(text: str) -> str:
    """Tạo khóa so sánh nội dung để lọc câu hỏi trùng lặp (không phân biệt hoa thường, dấu câu, khoảng trắng)."""
    t = clean_text(text).lower()
    # Bỏ các ghi chú ngoài lề hay gặp trong đề sinh viên như "(HỌC KĨ NHA)", "Thi học Kỳ"
    t = re.sub(r"\(học\s*k[ĩỹ]\s*nha\)", "", t, flags=re.IGNORECASE)
    t = re.sub(r"\bthi\s+học\s+k[ỳì]\b", "", t, flags=re.IGNORECASE)
    # Bỏ các ký tự chỗ trống kéo dài để gom "......" và "..." thành cùng 1 mẫu
    t = re.sub(r"[._…]{2,}", "___", t)
    # Giữ lại chữ cái tiếng Việt, số và dấu gạch dưới
    t = re.sub(r"[^\w\s]", " ", t)
    t = re.sub(r"\s+", " ", t).strip()
    return t


def strip_question_prefix(text: str) -> str:
    """Loại bỏ tiền tố 'Câu 1.', 'Câu hỏi 19:', '1.' ở đầu câu hỏi."""
    t = clean_text(text)
    t = re.sub(r"^(?:câu(?:\s+hỏi)?\s*\d+\s*[:.\-)]*\s*|\d+\s*[.)]\s+)", "", t, flags=re.IGNORECASE)
    return t.strip()


# ---------------------------------------------------------------------------
# PDF Visual Layout / Span Extraction Helpers
# ---------------------------------------------------------------------------

@dataclass
class RichSpan:
    text: str
    bbox: Tuple[float, float, float, float]
    bold: bool
    italic: bool
    color: int
    underlined: bool = False
    highlighted: bool = False


@dataclass
class RichLine:
    page_num: int
    bbox: Tuple[float, float, float, float]
    spans: List[RichSpan] = field(default_factory=list)

    @property
    def text(self) -> str:
        return "".join(s.text for s in self.spans)


def extract_page_decorations(page: fitz.Page) -> Tuple[List[fitz.Rect], List[fitz.Rect]]:
    """Trích xuất các đường gạch chân (underline) và vùng tô sáng (highlight) trên 1 trang PDF."""
    underlines: List[fitz.Rect] = []
    highlights: List[fitz.Rect] = []

    for d in page.get_drawings():
        rect = d.get("rect")
        if not rect:
            continue
        r = fitz.Rect(rect)
        fill = d.get("fill")
        color = d.get("color")

        # Vùng tô nền màu (khác nền trắng và đủ kích thước phủ chữ)
        if fill is not None:
            is_white = all(c >= 0.96 for c in fill)
            if not is_white and r.width > 8 and 5 <= r.height <= 30:
                highlights.append(r)

        # Đường kẻ ngang mỏng đóng vai trò gạch chân đáp án
        if fill is None and color is not None and r.width > 8 and r.height <= 3.0:
            underlines.append(r)

    # Kiểm tra thêm PDF highlight/underline annotations (nếu có)
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        for annot in page.annots() or []:
            if annot.type[0] in (8, 9):
                r = fitz.Rect(annot.rect)
                if not r.is_empty:
                    if annot.type[0] == 8:
                        highlights.append(r)
                    else:
                        underlines.append(r)

    return underlines, highlights


def is_span_underlined(span_rect: fitz.Rect, underlines: List[fitz.Rect]) -> bool:
    """Kiểm tra span có đường gạch chân nằm ngay sát cạnh dưới hay không."""
    if span_rect.width <= 1:
        return False
    for ul in underlines:
        # Gạch chân nằm gần đáy của span (sai số [-3.5, +4.5] pt)
        if (span_rect.y1 - 3.5) <= ul.y0 <= (span_rect.y1 + 4.5):
            overlap_x = min(span_rect.x1, ul.x1) - max(span_rect.x0, ul.x0)
            if overlap_x >= min(8.0, span_rect.width * 0.4):
                return True
    return False


def is_span_highlighted(span_rect: fitz.Rect, highlights: List[fitz.Rect]) -> bool:
    """Kiểm tra span có nằm trong vùng tô màu highlight hay không."""
    if span_rect.width <= 1 or span_rect.height <= 1:
        return False
    span_area = span_rect.width * span_rect.height
    for hl in highlights:
        inter = span_rect & hl
        if not inter.is_empty:
            inter_area = inter.width * inter.height
            if inter_area >= span_area * 0.35:
                return True
    return False


def extract_rich_lines(doc: fitz.Document, page_range: range) -> List[RichLine]:
    """Đọc toàn bộ dòng văn bản kèm thuộc tính đậm/nghiêng/màu/gạch chân/highlight."""
    all_lines: List[RichLine] = []

    for pi in page_range:
        page = doc[pi]
        page_h = page.rect.height
        underlines, highlights = extract_page_decorations(page)

        raw_lines: List[RichLine] = []
        blocks = page.get_text("dict").get("blocks", [])
        for b in blocks:
            if b.get("type") != 0:
                continue
            for line in b.get("lines", []):
                lb = tuple(line["bbox"])
                rich_spans: List[RichSpan] = []
                for s in line.get("spans", []):
                    txt = s.get("text", "")
                    if not txt:
                        continue
                    sb = fitz.Rect(s["bbox"])
                    flags = s.get("flags", 0)
                    font_l = s.get("font", "").lower()
                    is_bold = bool(flags & 16) or ("bold" in font_l) or ("black" in font_l)
                    is_italic = bool(flags & 2) or ("italic" in font_l) or ("oblique" in font_l)
                    color = int(s.get("color", 0))
                    ul = is_span_underlined(sb, underlines)
                    hl = is_span_highlighted(sb, highlights)
                    rich_spans.append(
                        RichSpan(
                            text=txt,
                            bbox=tuple(s["bbox"]),
                            bold=is_bold,
                            italic=is_italic,
                            color=color,
                            underlined=ul,
                            highlighted=hl,
                        )
                    )

                if not rich_spans:
                    continue

                line_txt = "".join(s.text for s in rich_spans).strip()
                if not line_txt:
                    continue

                # Lọc số trang đứng một mình ở sát mép dưới / mép trên trang
                if re.fullmatch(r"\d{1,3}", line_txt) and (lb[1] > page_h - 80 or lb[3] < 50):
                    continue

                raw_lines.append(RichLine(page_num=pi + 1, bbox=lb, spans=rich_spans))

        # Sắp xếp dòng theo thứ tự đọc tự nhiên từ trên xuống dưới, trái sang phải
        raw_lines.sort(key=lambda ln: (round(ln.bbox[1], 1), round(ln.bbox[0], 1)))
        all_lines.extend(raw_lines)

    return all_lines


# ---------------------------------------------------------------------------
# Option Line Splitting (hỗ trợ cả 1 phương án/dòng và nhiều phương án trên 1 dòng)
# ---------------------------------------------------------------------------

# Mẫu đầu phương án ở đầu dòng: "A. ...", "a. ...", "A) ...", "A.6", "B 4"
OPT_START_RE = re.compile(r"^\s*([A-Ea-e])(?:\s*[.)]\s*|\s+(?=\d))(.*)$")

# Mẫu tách nhiều phương án nằm trên cùng 1 dòng (VD: "A. Anh     B. Mỹ    C. Nhật    D. Đức" hoặc "A.6   B 4   C. 3   D. 5")
INLINE_OPT_SPLIT_RE = re.compile(
    r"(?:^|\s{2,})([A-Ea-e])(?:\s*[.)]\s*|\s+(?=\d))"
)

# Mẫu tách phương án B/C/D bị dính vào cuối dòng tiếp nối của phương án trước đó (VD: "...cơ sở kinh tế B. Được sinh ra...")
MIDLINE_NEXT_OPT_RE = re.compile(r"\s+([B-Db-d])\.\s+(?=[A-ZÀ-Ỹ0-9\"'“])")

# Mẫu tách phương án A. bị dính ngay sau dấu ? hoặc : ở cuối thân câu hỏi
INLINE_OPT_A_IN_STEM_RE = re.compile(r"([?:])\s+(A)\.\s+")


def split_rich_line_into_segments(
    line: RichLine,
    existing_letters: Optional[set] = None,
    in_question_stem: bool = False,
) -> List[Tuple[Optional[str], List[Tuple[str, RichSpan]]]]:
    """
    Tách 1 RichLine thành 1 hoặc nhiều segment (option_letter_or_None, [(char_slice, span), ...]).
    Hỗ trợ:
      - Phương án có khoảng trắng thụt lề đầu dòng ("   a. ...")
      - Nhiều phương án nằm ngang trên cùng 1 dòng ("A. Anh   B. Mỹ   C. Nhật   D. Đức")
      - Phương án A. bị dính cuối dòng câu hỏi ("...cơ cấu nào sau đây? A. Cơ cấu dân số.")
      - Phương án B/C/D bị dính cuối dòng phương án trước ("...cơ sở kinh tế B. Được sinh ra...")
    """
    char_spans: List[Tuple[str, RichSpan]] = []
    for sp in line.spans:
        cleaned = re.sub(r"[\u200b\u200c\u200d\ufeff\xad]", "", sp.text)
        for ch in cleaned:
            char_spans.append((ch, sp))

    # Bỏ khoảng trắng đầu dòng để regex ^ khớp chính xác cả khi dòng bị thụt lề
    lead = 0
    while lead < len(char_spans) and char_spans[lead][0].isspace():
        lead += 1
    char_spans = char_spans[lead:]
    if not char_spans:
        return []

    full_text = "".join(ch for ch, _ in char_spans)

    # Trường hợp 1: Đang ở thân câu hỏi và phương án A. bị dính cuối dòng câu hỏi
    if in_question_stem:
        m_stem_a = INLINE_OPT_A_IN_STEM_RE.search(full_text)
        if m_stem_a:
            stem_end = m_stem_a.start() + 1  # giữ lại dấu ? hoặc :
            a_content_start = m_stem_a.end()
            return [
                (None, char_spans[:stem_end]),
                ("A", char_spans[a_content_start:]),
            ]

    matches = list(INLINE_OPT_SPLIT_RE.finditer(full_text))

    # Trường hợp 2: Không bắt đầu bằng nhãn phương án, kiểm tra xem có B./C./D. bị dính giữa dòng không
    if not matches or matches[0].start() != 0:
        if not in_question_stem and existing_letters is not None:
            m_mid = MIDLINE_NEXT_OPT_RE.search(full_text)
            if m_mid:
                letter = m_mid.group(1).upper()
                after = full_text[m_mid.end():m_mid.end() + 8].strip().lower()
                if letter not in existing_letters and not (letter == "C" and after.startswith("mác")):
                    return [
                        (None, char_spans[:m_mid.start()]),
                        (letter, char_spans[m_mid.end():]),
                    ]
        return [(None, char_spans)]

    valid_matches = [matches[0]]
    seen_letters = {matches[0].group(1).upper()}
    for m in matches[1:]:
        letter = m.group(1).upper()
        if letter not in seen_letters and letter in ("B", "C", "D", "E"):
            after = full_text[m.end():m.end() + 8].strip().lower()
            if letter == "C" and after.startswith("mác"):
                continue
            valid_matches.append(m)
            seen_letters.add(letter)

    segments: List[Tuple[Optional[str], List[Tuple[str, RichSpan]]]] = []
    for idx, m in enumerate(valid_matches):
        letter = m.group(1).upper()
        content_start = m.end()
        content_end = valid_matches[idx + 1].start() if idx + 1 < len(valid_matches) else len(full_text)
        seg_chars = char_spans[content_start:content_end]
        segments.append((letter, seg_chars))

    return segments


def compute_option_mark_scores(char_spans: List[Tuple[str, RichSpan]]) -> Dict[str, float]:
    """Tính tỷ lệ ký tự có nội dung của 1 phương án được in đậm / nghiêng / gạch chân / tô màu / highlight."""
    content_spans = [sp for ch, sp in char_spans if ch.strip() and ch not in ".:;,"]
    total = len(content_spans)
    if total == 0:
        return {"bold": 0.0, "italic": 0.0, "underline": 0.0, "highlight": 0.0, "colored": 0.0}

    return {
        "bold": sum(1 for s in content_spans if s.bold) / total,
        "italic": sum(1 for s in content_spans if s.italic) / total,
        "underline": sum(1 for s in content_spans if s.underlined) / total,
        "highlight": sum(1 for s in content_spans if s.highlighted) / total,
        "colored": sum(1 for s in content_spans if s.color not in (0, 0x000000)) / total,
    }


def detect_marked_answer(option_scores: Dict[str, Dict[str, float]]) -> Optional[str]:
    """
    Suy luận phương án đúng dựa trên dấu hiệu định dạng nổi bật duy nhất (hoặc rõ rệt nhất)
    so với các phương án còn lại: gạch chân, in nghiêng, in đậm, tô sáng hoặc đổi màu chữ.
    """
    if not option_scores:
        return None

    # Thứ tự ưu tiên các tín hiệu đánh dấu đáp án chuẩn xác nhất trong bộ PDF này:
    # 1. Underline (gạch chân)
    # 2. Italic (in nghiêng)
    # 3. Bold (in đậm)
    # 4. Colored text (chữ màu đỏ/xanh)
    # 5. Highlight (tô nền)
    for signal, threshold in (
        ("underline", 0.35),
        ("italic", 0.45),
        ("bold", 0.45),
        ("colored", 0.45),
        ("highlight", 0.35),
    ):
        flagged = [
            (letter, scores[signal])
            for letter, scores in option_scores.items()
            if scores[signal] >= threshold
        ]
        # Trường hợp lý tưởng: đúng 1 phương án mang dấu hiệu này
        if len(flagged) == 1:
            return flagged[0][0]

    # Fallback: tính tổng điểm trọng số nếu 1 phương án vượt trội hẳn (ví dụ vừa gạch chân vừa nghiêng)
    combined = {}
    for letter, sc in option_scores.items():
        combined[letter] = (
            sc["underline"] * 2.0
            + sc["italic"] * 1.5
            + sc["bold"] * 1.5
            + sc["colored"] * 1.5
            + sc["highlight"] * 1.0
        )
    ranked = sorted(combined.items(), key=lambda x: x[1], reverse=True)
    if len(ranked) >= 2 and ranked[0][1] >= 0.6 and (ranked[0][1] - ranked[1][1]) >= 0.4:
        return ranked[0][0]

    return None


# ---------------------------------------------------------------------------
# Dedicated Parsers
# ---------------------------------------------------------------------------

def parse_215_answer_key(doc: fitz.Document) -> Dict[int, str]:
    """Đọc bảng đáp án ở 2 trang cuối của file 215 câu hỏi."""
    answer_map: Dict[int, str] = {}
    start_page = max(0, len(doc) - 2)
    for pi in range(start_page, len(doc)):
        txt = doc[pi].get_text("text")
        for num_str, letter in re.findall(r"(\d+)\.?\s+([A-D])\b", txt):
            answer_map[int(num_str)] = letter.upper()
    return answer_map


def is_question_header_line(text: str, mode: str) -> Optional[Tuple[int, str]]:
    """
    Nhận diện dòng bắt đầu 1 câu hỏi mới.
    Trả về (question_number, remainder_text) hoặc None.
    """
    t = re.sub(r"[\u200b\u200c\u200d\ufeff\xad]", "", text).strip()

    # Dạng chuẩn: "Câu 1. ...", "Câu 1: ...", "Câu 1 ...", "Câu hỏi 19", "Câu hỏi 20: ..."
    m = re.match(r"^Câu(?:\s+hỏi)?\s*(\d+)\s*(?:[:.\-)]+\s*|\s+|$)(.*)$", t, flags=re.IGNORECASE)
    if m:
        return int(m.group(1)), m.group(2).strip()

    # Trong file trắc nghiệm giữa kì, nhiều câu bắt đầu trực tiếp bằng "1. Thước đo..."
    if mode == "midterm":
        m2 = re.match(r"^(\d{1,3})\.\s+(.+)$", t)
        if m2:
            return int(m2.group(1)), m2.group(2).strip()

    return None


def is_noise_header(text: str) -> bool:
    """Bỏ qua tiêu đề file / tiêu đề chương / lời tựa không thuộc nội dung câu hỏi."""
    t = clean_text(text)
    if not t:
        return True
    upper = t.upper()
    noise_exact = {
        "PHẦN III",
        "CHỦ NGHĨA XÃ HỘI KHOA HỌC",
        "A - CÂU HỎI TRẮC NGHIỆM",
        "TRẮC NGHIỆM GIỮA KÌ CNXHKH",
        "CÂU HỎI ÔN TẬP TRẮC NGHIỆM CHỦ NGHĨA XÃ HỘI",
        "KHOA HỌC",
        "BIÊN SOẠN CỦA VÕ NGUYỄN TẤN PHÁT",
    }
    if upper in noise_exact:
        return True
    if re.match(r"^CHƯƠNG\s+\d+\s*[:.\-]", upper):
        return True
    return False


def parse_mcq_pdf(pdf_path: Path) -> List[dict]:
    """
    Bóc tách toàn bộ câu hỏi từ 1 file PDF đề trắc nghiệm.
    Tự nhận diện chế độ:
      - 'bank_215': file 215 câu có bảng đáp án 2 trang cuối
      - 'midterm': file trắc nghiệm giữa kì
      - 'vntp': file tổng hợp câu hỏi ôn tập (đánh dấu bằng italic/underline/bold)
    """
    fname = pdf_path.name
    fname_lower = fname.lower()
    doc = fitz.open(pdf_path)

    is_215 = "215" in fname_lower
    is_midterm = "giữa kì" in fname_lower or "giua ki" in fname_lower
    mode = "bank_215" if is_215 else ("midterm" if is_midterm else "vntp")

    answer_key_215: Dict[int, str] = {}
    if is_215:
        answer_key_215 = parse_215_answer_key(doc)
        body_pages = range(0, max(0, len(doc) - 2))
    else:
        body_pages = range(0, len(doc))

    lines = extract_rich_lines(doc, body_pages)

    questions: List[dict] = []
    current_q: Optional[dict] = None
    current_opt_letter: Optional[str] = None
    current_chapter_hint: Optional[int] = None

    def flush_current():
        nonlocal current_q, current_opt_letter
        if current_q is None:
            return

        q_text = clean_text(current_q["question_raw"])
        # Gộp & chuẩn hóa text từng phương án
        opts_map: Dict[str, str] = {}
        opt_scores: Dict[str, Dict[str, float]] = {}

        for letter, char_spans in current_q["options_chars"].items():
            raw_opt = "".join(ch for ch, _ in char_spans)
            opts_map[letter] = clean_text(raw_opt)
            opt_scores[letter] = compute_option_mark_scores(char_spans)

        # Chỉ lưu nếu có nội dung câu hỏi và ít nhất 2 phương án
        if q_text and len(opts_map) >= 2:
            if is_215:
                ans_letter = answer_key_215.get(current_q["source_num"])
                answer_source = "answer_table_last_2_pages" if ans_letter else "missing"
            else:
                ans_letter = detect_marked_answer(opt_scores)
                answer_source = "visual_style" if ans_letter else "missing"

            # Chuẩn hóa về mảng 4 phương án A, B, C, D (nếu có E thì lưu thêm vào extra_options)
            ordered_options = [opts_map.get(lt, "") for lt in LETTERS]
            extra_options = {
                lt: txt for lt, txt in opts_map.items() if lt not in LETTERS and txt
            }

            correct_index: Optional[int] = None
            if ans_letter in LETTERS:
                correct_index = LETTERS.index(ans_letter)
            elif ans_letter and ans_letter in extra_options:
                # Câu có 5 phương án (A-E) và đáp án là E: giữ thông tin rõ ràng
                ordered_options.append(extra_options[ans_letter])
                correct_index = len(ordered_options) - 1

            questions.append(
                {
                    "source_file": fname,
                    "source_number": current_q["source_num"],
                    "source_page": current_q["page_num"],
                    "chapter_hint": current_q["chapter_hint"],
                    "question": q_text,
                    "options": ordered_options,
                    "answer_letter": ans_letter,
                    "correct_index": correct_index,
                    "answer_source": answer_source,
                    "missing_options": [lt for lt in LETTERS if not opts_map.get(lt)],
                }
            )

        current_q = None
        current_opt_letter = None

    for line in lines:
        raw_line_text = line.text
        stripped = clean_text(raw_line_text)
        if not stripped:
            continue

        # Ghi nhận tiêu đề chương nếu xuất hiện trong đề (VD: "Chương 7: Vấn đề gia đình...")
        chap_m = re.match(r"^Chương\s*(\d+)\b", stripped, flags=re.IGNORECASE)
        if chap_m:
            current_chapter_hint = int(chap_m.group(1))
            continue

        if is_noise_header(stripped):
            continue

        # Kiểm tra xem có phải bắt đầu câu hỏi mới không
        q_header = is_question_header_line(raw_line_text, mode=mode)
        if q_header is not None:
            flush_current()
            q_num, remainder = q_header
            current_q = {
                "source_num": q_num,
                "page_num": line.page_num,
                "chapter_hint": current_chapter_hint,
                "question_raw": remainder,
                "options_chars": {},  # letter -> List[(char, RichSpan)]
            }
            current_opt_letter = None
            continue

        if current_q is None:
            continue

        # Kiểm tra xem dòng có bắt đầu phương án A/B/C/D (hoặc nhiều phương án trên 1 dòng / dính cuối dòng)
        existing_letters = set(current_q["options_chars"].keys())
        segments = split_rich_line_into_segments(
            line,
            existing_letters=existing_letters,
            in_question_stem=(current_opt_letter is None),
        )
        for seg_letter, seg_chars in segments:
            if seg_letter is None:
                seg_text = clean_text("".join(ch for ch, _ in seg_chars))
                if not seg_text:
                    continue
                if current_opt_letter is not None:
                    current_q["options_chars"][current_opt_letter].append((" ", line.spans[0]))
                    current_q["options_chars"][current_opt_letter].extend(seg_chars)
                else:
                    if current_q["question_raw"]:
                        current_q["question_raw"] += " " + seg_text
                    else:
                        current_q["question_raw"] = seg_text
            else:
                target_letter = seg_letter
                # Xử lý lỗi gõ trùng nhãn trong PDF gốc (VD: a., b., b., d. -> b thứ 2 là C)
                if target_letter in current_q["options_chars"] and len(current_q["options_chars"]) < 4:
                    next_missing = next(
                        (lt for lt in LETTERS if lt not in current_q["options_chars"]),
                        None,
                    )
                    if next_missing:
                        target_letter = next_missing

                if target_letter not in current_q["options_chars"]:
                    current_q["options_chars"][target_letter] = list(seg_chars)
                else:
                    current_q["options_chars"][target_letter].append(
                        (" ", seg_chars[0][1]) if seg_chars else (" ", line.spans[0])
                    )
                    current_q["options_chars"][target_letter].extend(seg_chars)
                current_opt_letter = target_letter

    flush_current()
    doc.close()
    return questions


# ---------------------------------------------------------------------------
# File Discovery & Deduplication Pipeline
# ---------------------------------------------------------------------------

def is_exam_mcq_pdf(pdf_path: Path) -> bool:
    """
    Tự động phân biệt file đề trắc nghiệm với slide bài giảng / đề cương lý thuyết.
    Tiêu chí:
      - Không phải file đề cương lý thuyết (decuong / đề cương).
      - Có mật độ lớn các dòng phương án A./B./C./D. (>= 40 dòng) và tiêu đề câu hỏi (>= 15 câu).
    """
    name_l = pdf_path.name.lower()
    if "decuong" in name_l or "đề cương" in name_l or "de cuong" in name_l:
        return False

    doc = fitz.open(pdf_path)
    sample_text = "\n".join(page.get_text("text") for page in doc)
    doc.close()
    opt_count = len(re.findall(r"(?im)^\s*[a-d][\.\)]\s*\S", sample_text))
    q_count = len(re.findall(r"(?im)^\s*(?:câu(?:\s+hỏi)?\s*\d+|\d{1,3}\.\s+\S)", sample_text))
    return opt_count >= 40 and q_count >= 15


def quality_score(q: dict) -> Tuple[int, int, int, int]:
    """
    Chấm điểm chất lượng bản ghi câu hỏi khi lọc trùng để giữ lại bản tốt nhất:
    1. Có đáp án đúng (ưu tiên cao nhất)
    2. Đủ cả 4 phương án A/B/C/D không bị trống
    3. Ưu tiên đáp án từ bảng đáp án chính thức (file 215 câu) hơn style
    4. Tổng độ dài nội dung đầy đủ hơn
    """
    has_answer = 1 if q["correct_index"] is not None else 0
    full_four = 1 if len(q["missing_options"]) == 0 else 0
    from_table = 1 if q["answer_source"] == "answer_table_last_2_pages" else 0
    text_len = len(q["question"]) + sum(len(o) for o in q["options"])
    return (has_answer, full_four, from_table, text_len)


def deduplicate_questions(all_raw: List[dict]) -> Tuple[List[dict], int, List[dict]]:
    """
    Lọc trùng câu hỏi theo nội dung câu hỏi đã chuẩn hóa (có xét trường hợp
    cùng thân câu hỏi ngắn như 'Điền từ còn thiếu vào chỗ trống:' nhưng nội dung/đáp án khác nhau).
    """
    unique_map: Dict[str, dict] = {}
    duplicates: List[dict] = []

    for q in all_raw:
        q_key = normalize_for_dedup(q["question"])
        # Nếu thân câu hỏi quá ngắn/chung chung (vd: "Điền vào chỗ trống"), ghép thêm tập phương án vào khóa
        if len(q_key) < 35:
            opts_sig = "|".join(sorted(normalize_for_dedup(o) for o in q["options"] if o))
            dedup_key = f"{q_key}##{opts_sig}"
        else:
            dedup_key = q_key

        if dedup_key not in unique_map:
            q_copy = dict(q)
            q_copy["also_in_files"] = []
            unique_map[dedup_key] = q_copy
        else:
            existing = unique_map[dedup_key]
            # So sánh chất lượng: nếu bản mới tốt hơn (vd bản cũ thiếu đáp án, bản mới có đáp án) thì thay thế
            if quality_score(q) > quality_score(existing):
                kept = dict(q)
                other_files = set(existing.get("also_in_files", []))
                if existing["source_file"] != kept["source_file"]:
                    other_files.add(existing["source_file"])
                kept["also_in_files"] = sorted(other_files)
                duplicates.append(existing)
                unique_map[dedup_key] = kept
            else:
                if q["source_file"] != existing["source_file"]:
                    s = set(existing.get("also_in_files", []))
                    s.add(q["source_file"])
                    existing["also_in_files"] = sorted(s)
                duplicates.append(q)

    result = list(unique_map.values())
    for idx, item in enumerate(result, start=1):
        item["id"] = f"raw-q-{idx:04d}"

    return result, len(duplicates), duplicates


def main() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")

    if not RAW_DOCS_DIR.exists():
        print(f"[LỖI] Không tìm thấy thư mục: {RAW_DOCS_DIR}")
        sys.exit(1)

    # Sắp xếp ưu tiên tên file chuẩn (đẩy các bản copy dạng "(1).pdf" xuống sau để giữ source_file gọn đẹp)
    pdf_files = sorted(
        (p for p in RAW_DOCS_DIR.iterdir() if p.suffix.lower() == ".pdf"),
        key=lambda p: ("(1)" in p.name, p.name.lower()),
    )
    if not pdf_files:
        print(f"[LỖI] Không có file PDF nào trong {RAW_DOCS_DIR}")
        sys.exit(1)

    print("=" * 72)
    print("BÓC TÁCH CÂU HỎI TRẮC NGHIỆM CNXHKH TỪ raw_docs/")
    print("=" * 72)

    all_raw_questions: List[dict] = []
    skipped_files: List[str] = []

    for pdf_path in pdf_files:
        if not is_exam_mcq_pdf(pdf_path):
            skipped_files.append(pdf_path.name)
            continue

        extracted = parse_mcq_pdf(pdf_path)
        missing_ans_in_file = sum(1 for q in extracted if q["correct_index"] is None)
        print(
            f"  [ĐỌC ĐỀ] {pdf_path.name}\n"
            f"           -> Bóc tách được: {len(extracted)} câu | Thiếu đáp án: {missing_ans_in_file} câu"
        )
        all_raw_questions.extend(extracted)

    if skipped_files:
        print("\n[BỎ QUA - Không phải file đề trắc nghiệm]")
        for name in skipped_files:
            print(f"  - {name}")

    unique_questions, duplicate_count, _ = deduplicate_questions(all_raw_questions)

    missing_answer_questions = [q for q in unique_questions if q["correct_index"] is None]
    incomplete_option_questions = [q for q in unique_questions if len(q["missing_options"]) > 0]

    # Xuất JSON
    OUTPUT_JSON_PATH.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "meta": {
            "total_raw_extracted": len(all_raw_questions),
            "duplicates_removed": duplicate_count,
            "total_unique_questions": len(unique_questions),
            "missing_answer_count": len(missing_answer_questions),
            "incomplete_options_count": len(incomplete_option_questions),
        },
        "questions": unique_questions,
    }
    with open(OUTPUT_JSON_PATH, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)

    # In báo cáo thống kê ra terminal
    print("\n" + "=" * 72)
    print("THỐNG KÊ KẾT QUẢ BÓC TÁCH")
    print("=" * 72)
    print(f"• Tổng số câu đọc được (trước lọc trùng) : {len(all_raw_questions)}")
    print(f"• Số câu đã lọc trùng                    : {duplicate_count}")
    print(f"• Tổng số câu DUY NHẤT lấy được          : {len(unique_questions)}")
    print(f"• Số câu có đủ đáp án đúng               : {len(unique_questions) - len(missing_answer_questions)}")
    print(f"• Số câu bị thiếu đáp án                 : {len(missing_answer_questions)}")
    print(f"• Số câu bị thiếu phương án (A/B/C/D)    : {len(incomplete_option_questions)}")
    print(f"• File JSON đã xuất                      : {OUTPUT_JSON_PATH}")

    if missing_answer_questions:
        print("\n" + "-" * 72)
        print(f"DANH SÁCH CÂU BỊ THIẾU ĐÁP ÁN ({len(missing_answer_questions)} câu):")
        print("-" * 72)
        for q in missing_answer_questions:
            preview = q["question"][:90] + ("..." if len(q["question"]) > 90 else "")
            print(
                f"  - [{q['id']}] {q['source_file']} | Câu {q['source_number']} (Trang {q['source_page']}): {preview}"
            )
    else:
        print("\n✓ Tuyệt vời! Không có câu hỏi nào bị thiếu đáp án.")

    if incomplete_option_questions:
        print("\n" + "-" * 72)
        print(f"LƯU Ý - CÂU THIẾU PHƯƠNG ÁN A/B/C/D ({len(incomplete_option_questions)} câu):")
        print("-" * 72)
        for q in incomplete_option_questions:
            preview = q["question"][:80] + ("..." if len(q["question"]) > 80 else "")
            print(
                f"  - [{q['id']}] {q['source_file']} | Câu {q['source_number']} (Trang {q['source_page']}) | Thiếu {q['missing_options']}: {preview}"
            )

    print("=" * 72)


if __name__ == "__main__":
    main()
