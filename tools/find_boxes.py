#!/usr/bin/env python3
"""Propose chart crop boxes: connected blobs of ink on a rendered page. usage: find_boxes.py PNG [scale] [dilate] -> json list of [x0,y0,x1,y1]"""
import sys, json
import numpy as np
from PIL import Image, ImageFilter
from collections import deque
def boxes(path, k=4, dil=5, minw=120, minh=60):
    im = Image.open(path).convert("L"); W, H = im.size
    sm = im.resize((W // k, H // k), Image.BOX)
    m = Image.fromarray(((np.asarray(sm) < 235) * 255).astype("uint8")).filter(ImageFilter.MaxFilter(dil))
    a = np.asarray(m) > 0; h, w = a.shape; lab = np.zeros((h, w), int); out = []; n = 0
    for y in range(h):
        for x in range(w):
            if a[y, x] and not lab[y, x]:
                n += 1; q = deque([(y, x)]); lab[y, x] = n; x0 = x1 = x; y0 = y1 = y
                while q:
                    cy, cx = q.popleft()
                    x0 = min(x0, cx); x1 = max(x1, cx); y0 = min(y0, cy); y1 = max(y1, cy)
                    for ny, nx in ((cy+1, cx), (cy-1, cx), (cy, cx+1), (cy, cx-1)):
                        if 0 <= ny < h and 0 <= nx < w and a[ny, nx] and not lab[ny, nx]: lab[ny, nx] = n; q.append((ny, nx))
                r = dil // 2
                b = [max(0, (x0 + r) * k - 6), max(0, (y0 + r) * k - 6), min(W, (x1 - r + 1) * k + 6), min(H, (y1 - r + 1) * k + 6)]
                if b[2] - b[0] >= minw and b[3] - b[1] >= minh: out.append(b)
    out.sort(key=lambda b: (b[1] // 40, b[0]))
    return out
if __name__ == "__main__":
    print(json.dumps(boxes(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 4, int(sys.argv[3]) if len(sys.argv) > 3 else 5)))
