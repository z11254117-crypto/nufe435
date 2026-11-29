# -*- coding: utf-8 -*-
import base64, json, subprocess, sys
REPO = "z11254117-crypto/nufe435"; ROOT = r"E:/xin/dshwork/nufe-insurance"; PATH = "README.md"
def gh(method, path, payload=None):
    cmd = ["gh", "api", "--method", method, path]
    if payload is not None: cmd += ["--input", "-"]
    p = subprocess.run(cmd, cwd=ROOT, input=json.dumps(payload).encode() if payload is not None else None, capture_output=True)
    if p.returncode != 0: print("FAIL", path, p.stderr.decode()[:300]); sys.exit(1)
    o = p.stdout.decode().strip(); return json.loads(o) if o else {}
head = gh("GET", "repos/%s/git/ref/heads/main" % REPO)["object"]["sha"]
tree = gh("GET", "repos/%s/git/commits/%s" % (REPO, head))["tree"]["sha"]
blob = gh("POST", "repos/%s/git/blobs" % REPO, {"content": base64.b64encode(open(ROOT + "/" + PATH, "rb").read()).decode(), "encoding": "base64"})
t2 = gh("POST", "repos/%s/git/trees" % REPO, {"base_tree": tree, "tree": [{"path": PATH, "mode": "100644", "type": "blob", "sha": blob["sha"]}]})
c = gh("POST", "repos/%s/git/commits" % REPO, {"message": "README：补充 v1.1.0 与签名说明", "tree": t2["sha"], "parents": [head]})
gh("PATCH", "repos/%s/git/refs/heads/main" % REPO, {"sha": c["sha"], "force": False})
print("README_COMMIT", c["sha"])
