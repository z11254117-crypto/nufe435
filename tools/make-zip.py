# -*- coding: utf-8 -*-
import os, zipfile
ROOT = r"E:/xin/dshwork"
APP = os.path.join(ROOT, "nufe-insurance", "app")
OUT = os.path.join(ROOT, "南财保险435-手机版.zip")
def add(z, base, arc):
    for dirpath, dirnames, filenames in os.walk(base):
        if ".shots" in dirpath or "__pycache__" in dirpath: continue
        for f in filenames:
            full = os.path.join(dirpath, f)
            z.write(full, os.path.join(arc, os.path.relpath(full, base)))
with zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED) as z:
    z.write(os.path.join(ROOT, "南财保险435.apk"), "南财保险435.apk")
    z.write(os.path.join(ROOT, "南财保险435-单文件版.html"), "南财保险435-单文件版.html")
    z.write(os.path.join(ROOT, "nufe-insurance", "README.md"), "README.md")
    z.write(os.path.join(ROOT, "nufe-insurance", "serve.mjs"), "serve.mjs")
    add(z, APP, "app")
    z.write(os.path.join(ROOT, "nufe-insurance", "data", "cards.json"), "data/cards.json")
print("zip", round(os.path.getsize(OUT)/1024,1), "KB")
