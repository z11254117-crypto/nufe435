# -*- coding: utf-8 -*-
import zipfile
p = r"E:/xin/dshwork/nufe-insurance/dist/nufe435.apk"
z = zipfile.ZipFile(p)
names = z.namelist()
print("entries", len(names))
for key in ["AndroidManifest.xml", "classes.dex", "resources.arsc"]:
    print(key, "OK" if key in names else "MISSING")
www = [n for n in names if n.startswith("assets/www/")]
print("assets/www files", len(www))
for n in www[:12]: print("  ", n, z.getinfo(n).file_size)
print("dex size", z.getinfo("classes.dex").file_size)
print("mipmaps", len([n for n in names if n.startswith("res/") and n.endswith(".png")]))
