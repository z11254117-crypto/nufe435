# -*- coding: utf-8 -*-
"""从 app/icons/icon-512.png 生成 Android 各密度启动图标"""
import os
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "app", "icons", "icon-512.png")
RES = os.path.join(ROOT, "android", "res")
MIPMAP = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
img = Image.open(SRC).convert("RGBA")
for density, size in MIPMAP.items():
    d = os.path.join(RES, "mipmap-" + density)
    os.makedirs(d, exist_ok=True)
    img.resize((size, size), Image.LANCZOS).save(os.path.join(d, "ic_launcher.png"))
print("mipmaps ok:", ", ".join(MIPMAP))
