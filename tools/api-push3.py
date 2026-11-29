# -*- coding: utf-8 -*-
import base64, json, subprocess, sys
REPO = "z11254117-crypto/nufe435"; ROOT = r"E:/xin/dshwork/nufe-insurance"

def gh(method, path, payload=None):
    cmd = ["gh", "api", "--method", method, path]
    if payload is not None: cmd += ["--input", "-"]
    p = subprocess.run(cmd, cwd=ROOT, input=json.dumps(payload).encode() if payload is not None else None, capture_output=True)
    if p.returncode != 0: print("FAIL", method, path, p.stderr.decode()[:300]); sys.exit(1)
    o = p.stdout.decode().strip(); return json.loads(o) if o else {}

head = gh("GET", "repos/%s/git/ref/heads/main" % REPO)["object"]["sha"]
base_commit = gh("GET", "repos/%s/git/commits/%s" % (REPO, head))
base_tree = base_commit["tree"]["sha"]
remote = {}
tree = gh("GET", "repos/%s/git/trees/%s?recursive=1" % (REPO, base_tree))
for e in tree["tree"]:
    if e["type"] == "blob": remote[e["path"]] = e["sha"]
local = {}
out = subprocess.check_output(["git", "-c", "core.quotepath=false", "ls-tree", "-r", "-z", "HEAD"], cwd=ROOT)
for chunk in out.decode().split("\x00"):
    if not chunk.strip(): continue
    meta, path = chunk.split("\t", 1)
    mode, typ, sha = meta.split()
    local[path] = sha
changed = [p for p, s in local.items() if remote.get(p) != s]
deleted = [p for p in remote if p not in local]
print("changed", len(changed), "deleted", len(deleted))
entries = []
for p in changed:
    data = subprocess.check_output(["git", "cat-file", "blob", local[p]], cwd=ROOT)
    blob = gh("POST", "repos/%s/git/blobs" % REPO, {"content": base64.b64encode(data).decode(), "encoding": "base64"})
    mode = subprocess.check_output(["git", "ls-tree", "HEAD", "--", p], cwd=ROOT).decode().split()[0]
    entries.append({"path": p, "mode": mode, "type": "blob", "sha": blob["sha"]})
for p in deleted:
    entries.append({"path": p, "mode": "100644", "type": "blob", "sha": None})
t2 = gh("POST", "repos/%s/git/trees" % REPO, {"base_tree": base_tree, "tree": entries})
c = gh("POST", "repos/%s/git/commits" % REPO, {"message": "v1.2.0：模考暂停续考、复盘报告、章节练习/错题本、公式速记 45 张", "tree": t2["sha"], "parents": [head]})
gh("PATCH", "repos/%s/git/refs/heads/main" % REPO, {"sha": c["sha"], "force": False})
print("NEW_COMMIT", c["sha"])
