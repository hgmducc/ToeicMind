#!/bin/sh
# Pipeline for the main deck (building-powerpoint-decks): build+check -> table style -> lint -> PowerPoint render -> contact sheet
set -e
cd "$(dirname "$0")/.."
SK="C:/Users/Admin/.claude/skills/building-powerpoint-decks/scripts"
py "$SK/build_deck.py" toeicmind_deck.json --out build_A/deck_A_raw.pptx --check > build_A/check.log 2>&1 || { tail -30 build_A/check.log; exit 1; }
grep -E "^problems|  warn |  error " build_A/check.log || true
py tools/style_tables.py build_A/deck_A_raw.pptx build_A/deck_A.pptx
py "$SK/lint_deck.py" build_A/deck_A.pptx > build_A/lint.log 2>&1 || true
grep -v "word_budget\|grid_monotony" build_A/lint.log
powershell -NoProfile -ExecutionPolicy Bypass -File tools/render_ppt.ps1 -File build_A/deck_A.pptx -Out build_A/render > /dev/null
py "$SK/contact_sheet.py" --renders build_A/render --cols 3 --out build_A/contact_A.png
