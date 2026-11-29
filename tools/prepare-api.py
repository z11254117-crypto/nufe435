# -*- coding: utf-8 -*-
import base64, json, os
ROOT = r"E:/xin/dshwork/nufe-insurance"
html = open(os.path.join(ROOT, "index.html"), "rb").read()
json.dump({"message": "add pages entry redirect", "content": base64.b64encode(html).decode(), "branch": "main"},
          open(os.path.join(ROOT, "tools", "_put_index.json"), "w"))
key = open(r"E:/xin/dshwork/nufe-insurance/.tmp/signing/nufe435.keystore", "rb").read() if os.path.exists(r"E:/xin/dshwork/nufe-insurance/.tmp/signing/nufe435.keystore") else b""
open(os.path.join(ROOT, "tools", "_keystore.b64"), "w").write(base64.b64encode(key).decode())
print("prepared", len(html), "html bytes,", len(key), "key bytes")
