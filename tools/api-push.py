# -*- coding: utf-8 -*-
import base64, json, os, subprocess, sys
REPO = "z11254117-crypto/nufe435"
ROOT = r"E:/xin/dshwork/nufe-insurance"
BASE = "fe3d218dfc93863fbcddd547527b233bb2a53400"
DIFF_BASE = "bdedb7e"

def gh(method, path, payload=None):
    cmd = ["gh", "api", "--method", method, path]
    if payload is not None:
        cmd += ["--input", "-"]
    p = subprocess.run(cmd, cwd=ROOT, input=json.dumps(payload).encode() if payload is not None else None, capture_output=True)
    if p.returncode != 0:
        print("FAIL", method, path, p.stderr.decode()[:400])
        sys.exit(1)
    out = p.stdout.decode().strip()
    return json.loads(out) if out else {}

base_commit = gh("GET", "repos/%s/git/commits/%s" % (REPO, BASE))
base_tree = base_commit["tree"]["sha"]
changed = subprocess.check_output(["git", "diff", "--name-only", DIFF_BASE, "HEAD"], cwd=ROOT).decode().split()
print("changed files:", len(changed), "base tree:", base_tree[:10])

entries = []
for path in changed:
    full = os.path.join(ROOT, path)
    if not os.path.exists(full):
        print("skip missing", path); continue
    data = open(full, "rb").read()
    blob = gh("POST", "repos/%s/git/blobs" % REPO, {"content": base64.b64encode(data).decode(), "encoding": "base64"})
    mode = subprocess.check_output(["git", "ls-tree", "HEAD", "--", path], cwd=ROOT).decode().split()[0]
    entries.append({"path": path, "mode": mode, "type": "blob", "sha": blob["sha"]})
    print("  blob", path, len(data), mode)

tree = gh("POST", "repos/%s/git/trees" % REPO, {"base_tree": base_tree, "tree": entries})
commit = gh("POST", "repos/%s/git/commits" % REPO, {
    "message": "v1.1.0：新增模拟考试（按 435 真题结构组卷、计时、交卷自评出估分、历史试卷）；首页改版；APK 版本号 2",
    "tree": tree["sha"], "parents": [BASE]})
gh("PATCH", "repos/%s/git/refs/heads/main" % REPO, {"sha": commit["sha"], "force": False})
print("NEW_COMMIT", commit["sha"])
