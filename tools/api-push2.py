# -*- coding: utf-8 -*-
import base64, json, os, subprocess, sys
REPO = "z11254117-crypto/nufe435"
ROOT = r"E:/xin/dshwork/nufe-insurance"
BASE = "7af76a84e03cf7f0baf782649ebd1250652fcc41"
DIFF_BASE = "bdedb7e"
EXTRA_DELETE = [".tmp/signing/nufe435.keystore", "tools/_keystore.b64"]

def gh(method, path, payload=None):
    cmd = ["gh", "api", "--method", method, path]
    if payload is not None: cmd += ["--input", "-"]
    p = subprocess.run(cmd, cwd=ROOT, input=json.dumps(payload).encode() if payload is not None else None, capture_output=True)
    if p.returncode != 0:
        print("FAIL", method, path, p.stderr.decode()[:300]); sys.exit(1)
    out = p.stdout.decode().strip()
    return json.loads(out) if out else {}

base_tree = gh("GET", "repos/%s/git/commits/%s" % (REPO, BASE))["tree"]["sha"]
raw = subprocess.check_output(["git", "-c", "core.quotepath=false", "diff", "--name-status", "-z", DIFF_BASE, "HEAD"], cwd=ROOT)
toks = [t for t in raw.decode().split("\x00") if t != ""]
entries, deleted, changed = [], [], 0
i = 0
while i < len(toks):
    status = toks[i]; path = toks[i + 1]; i += 2
    if status.startswith("R") or status.startswith("C"):
        i += 1
    full = os.path.join(ROOT, path)
    if status.startswith("D") or not os.path.exists(full):
        entries.append({"path": path, "mode": "100644", "type": "blob", "sha": None}); deleted.append(path)
        continue
    data = open(full, "rb").read()
    blob = gh("POST", "repos/%s/git/blobs" % REPO, {"content": base64.b64encode(data).decode(), "encoding": "base64"})
    mode = subprocess.check_output(["git", "ls-tree", "HEAD", "--", path], cwd=ROOT).decode().split()[0]
    entries.append({"path": path, "mode": mode, "type": "blob", "sha": blob["sha"]})
    changed += 1
for p in EXTRA_DELETE:
    if p not in deleted:
        entries.append({"path": p, "mode": "100644", "type": "blob", "sha": None}); deleted.append(p)
print("updated", changed, "deleted", len(deleted), deleted)

tree = gh("POST", "repos/%s/git/trees" % REPO, {"base_tree": base_tree, "tree": entries})
commit = gh("POST", "repos/%s/git/commits" % REPO, {"message": "v1.1.0 清理版：移除误提交的密钥文件，补全 unicode 文件名与模考改动", "tree": tree["sha"], "parents": [BASE]})
gh("PATCH", "repos/%s/git/refs/heads/main" % REPO, {"sha": commit["sha"], "force": False})
print("NEW_COMMIT", commit["sha"])
