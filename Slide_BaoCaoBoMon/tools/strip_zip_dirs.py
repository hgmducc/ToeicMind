"""Repack a .pptx without ZIP folder entries (content and part order unchanged).

pptxgenjs (build_deck.js) writes folder entries such as 'ppt/' into the archive;
some cloud services (OneDrive/SharePoint) fail to open such files.

Usage: py strip_zip_dirs.py in.pptx out.pptx
"""
import sys
import zipfile

src, dst = sys.argv[1], sys.argv[2]
if src == dst:
    sys.exit("in and out must differ")
dropped = 0
with zipfile.ZipFile(src) as zin, zipfile.ZipFile(dst, "w", zipfile.ZIP_DEFLATED) as zout:
    for info in zin.infolist():
        if info.filename.endswith("/"):
            dropped += 1
            continue
        zout.writestr(info, zin.read(info.filename), compress_type=zipfile.ZIP_DEFLATED)
print(f"dropped {dropped} folder entries -> {dst}")
