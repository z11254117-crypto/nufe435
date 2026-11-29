# -*- coding: utf-8 -*-
import os
from PIL import Image, ImageDraw, ImageFont
OUT = r"E:/xin/dshwork/nufe-insurance/app/icons"
os.makedirs(OUT, exist_ok=True)
FONT_B = r"C:/Windows/Fonts/msyhbd.ttc"
FONT_R = r"C:/Windows/Fonts/msyh.ttc"

def make(size, maskable=False):
    S = 1024
    img = Image.new("RGBA", (S, S), (0,0,0,0))
    d = ImageDraw.Draw(img)
    # 背景圆角方形（maskable 铺满）
    r = 0 if maskable else 220
    grad = Image.new("RGBA", (S, S))
    gd = ImageDraw.Draw(grad)
    for y in range(S):
        t = y / S
        c = (int(18 + (10-18)*t), int(122 + (78-122)*t), int(96 + (62-96)*t), 255)
        gd.line([(0,y),(S,y)], fill=c)
    mask = Image.new("L", (S, S), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0,0,S-1,S-1], radius=r, fill=255)
    img.paste(grad, (0,0), mask)
    # 金色细框
    if not maskable:
        d.rounded_rectangle([26,26,S-27,S-27], radius=r-26 if r>60 else 180, outline=(206,166,96,190), width=6)
    else:
        d.rounded_rectangle([70,70,S-71,S-71], radius=180, outline=(206,166,96,150), width=5)
    # 435
    f1 = ImageFont.truetype(FONT_B, 400)
    txt = "435"
    bb = d.textbbox((0,0), txt, font=f1)
    w, h = bb[2]-bb[0], bb[3]-bb[1]
    d.text(((S-w)/2 - bb[0], S*0.455 - h/2 - bb[1]), txt, font=f1, fill=(238,206,140,255))
    # 南财保险
    f2 = ImageFont.truetype(FONT_R, 118)
    t2 = "南财保险"
    bb2 = d.textbbox((0,0), t2, font=f2)
    w2, h2 = bb2[2]-bb2[0], bb2[3]-bb2[1]
    d.text(((S-w2)/2 - bb2[0], S*0.71 - h2/2 - bb2[1]), t2, font=f2, fill=(247,242,229,235))
    img = img.resize((size, size), Image.LANCZOS)
    return img

make(192).save(os.path.join(OUT,"icon-192.png"))
make(512).save(os.path.join(OUT,"icon-512.png"))
make(180).save(os.path.join(OUT,"icon-180.png"))
make(512, maskable=True).save(os.path.join(OUT,"icon-maskable-512.png"))
print("ok", os.listdir(OUT))
