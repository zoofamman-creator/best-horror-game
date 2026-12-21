#!/usr/bin/env python3
"""Lays the four screenshots out the way the judge is shown them: the cover inside 768x480, the rest small in a row."""
import sys
from pathlib import Path
from PIL import Image

shots = sorted(Path(__file__).resolve().parent.parent.joinpath("screenshots").glob("*.jpg"))
sheet = Image.new("RGB", (768, 650), (0, 0, 0))
cover = Image.open(shots[0]).convert("RGB")
cover.thumbnail((768, 480))
sheet.paste(cover, ((768 - cover.width) // 2, 0))
for index, path in enumerate(shots[1:]):
    small = Image.open(path).convert("RGB")
    small.thumbnail((256, 160))
    sheet.paste(small, (index * 256, 485))
out = sys.argv[1] if len(sys.argv) > 1 else "contact-sheet.jpg"
sheet.save(out, quality=85)
print(out)
