# -*- coding: utf-8 -*-
import json, subprocess, sys
REPO = "z11254117-crypto/nufe435"; ROOT = r"E:/xin/dshwork/nufe-insurance"
def gh(method, path, payload=None):
    cmd = ["gh", "api", "--method", method, path]
    if payload is not None: cmd += ["--input", "-"]
    p = subprocess.run(cmd, cwd=ROOT, input=json.dumps(payload).encode() if payload is not None else None, capture_output=True)
    if p.returncode != 0: print("FAIL", path, p.stderr.decode()[:200]); sys.exit(1)
    o = p.stdout.decode().strip(); return json.loads(o) if o else {}
head = gh("GET", "repos/%s/git/ref/heads/main" % REPO)["object"]["sha"]
base_tree = gh("GET", "repos/%s/git/commits/%s" % (REPO, head))["tree"]["sha"]
dels = ["tools/prepare-api.py", "tools/_put_index.json"]
entries = [{"path": p, "mode": "100644", "type": "blob", "sha": None} for p in dels]
tree = gh("POST", "repos/%s/git/trees" % REPO, {"base_tree": base_tree, "tree": entries})
commit = gh("POST", "repos/%s/git/commits" % REPO, {"message": "清理临时脚本", "tree": tree["sha"], "parents": [head]})
gh("PATCH", "repos/%s/git/refs/heads/main" % REPO, {"sha": commit["sha"], "force": False})
print("CLEAN_COMMIT", commit["sha"])
