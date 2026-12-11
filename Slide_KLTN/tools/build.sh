#!/bin/sh
# Dựng bộ slide KLTN -> kiểm tra file -> xuất ảnh bằng PowerPoint (Save As JPEG) -> ghép ảnh tổng quan.
# Chạy từ bất kỳ đâu: sh G:/ToeicMind/Slide_KLTN/tools/build.sh
set -e
W="G:/ToeicMind/Slide_KLTN"
PPTX_SKILL="C:/Users/Admin/.claude/skills/synced/e54b8e55-fccd-40e7-847c-efebceab23f1_68e08a96-5a66-486e-808a-7e00f5694c3c/pptx"
cd "$W"
NODE_PATH="C:/Users/Admin/.claude/skills/slides-spec/node_modules" node build_kltn.js out/KLTN_ToeicMind.pptx
py "$PPTX_SKILL/scripts/office/validate.py" out/KLTN_ToeicMind.pptx
powershell -NoProfile -ExecutionPolicy Bypass -File "$W/tools/render_ppt.ps1" -File "$W/out/KLTN_ToeicMind.pptx" -Out "$W/out/render" > /dev/null
py "C:/Users/Admin/.claude/skills/slides-pptxgenjs/scripts/create_montage.py" --input_dir "$W/out/render" --output_file "$W/out/montage.png" --num_col 3 --label_mode number
