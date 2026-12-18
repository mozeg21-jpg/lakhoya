import hashlib, json, os, time, urllib.request, urllib.error

ROOT = '/data/home/thanks'
TOKEN = open(os.path.join(ROOT, '.secrets/vercel')).read().strip()
AUTH = {"Authorization": "Bearer " + TOKEN}

FILES = ['index.html', 'app.js', 'fonts.css', 'three.module.min.js',
         'fonts/amiri-400-arabic.woff2', 'fonts/amiri-400-latin.woff2',
         'fonts/amiri-700-arabic.woff2', 'fonts/amiri-700-latin.woff2', 'og.png', 'garden-bg.jpg', 'garden-mid.jpg', 'garden-front.png', 'garden-bloom.png']


def upload(rel):
    p = os.path.join(ROOT, rel)
    data = open(p, 'rb').read()
    sha = hashlib.sha1(data).hexdigest()
    req = urllib.request.Request(
        "https://api.vercel.com/v2/files", data=data, method="POST",
        headers={**AUTH, "x-vercel-digest": sha,
                 "Content-Type": "application/octet-stream"})
    with urllib.request.urlopen(req, timeout=180) as r:
        r.read()
    print("uploaded", rel, len(data), sha[:8])
    return {"file": rel, "sha": sha, "size": len(data)}


entries = [upload(f) for f in FILES]

body = json.dumps({
    "name": "lakhoya",
    "target": "production",
    "files": entries,
    "projectSettings": {"framework": None},
}).encode()

req = urllib.request.Request(
    "https://api.vercel.com/v13/deployments?forceNew=1", data=body,
    headers={**AUTH, "Content-Type": "application/json"})
try:
    d = json.load(urllib.request.urlopen(req, timeout=180))
except urllib.error.HTTPError as e:
    print("HTTP", e.code, e.read().decode()[:1000])
    raise SystemExit(1)

dep_id = d.get('id')
print("created", dep_id, d.get('url'), d.get('readyState'))

for _ in range(30):
    time.sleep(4)
    req = urllib.request.Request("https://api.vercel.com/v13/deployments/" + dep_id, headers=AUTH)
    s = json.load(urllib.request.urlopen(req, timeout=60))
    state = s.get('readyState')
    print("state", state)
    if state in ('READY', 'ERROR', 'CANCELED'):
        print("FINAL", json.dumps({"state": state, "url": s.get('url'),
                                   "alias": s.get('alias'), "error": s.get('errorMessage')}))
        break
