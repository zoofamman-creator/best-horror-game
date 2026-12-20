"""Prints pixel samples and the brightness extrema of an image (a quick check that a screenshot is not black)."""
import sys
from PIL import Image

im = Image.open(sys.argv[1]).convert('RGB')
print(im.size, im.getextrema())
px = im.load()
w, h = im.size
for y in (int(h * 0.2), int(h * 0.5), int(h * 0.8)):
    print([px[int(w * f), y] for f in (0.1, 0.3, 0.5, 0.7, 0.9)])
