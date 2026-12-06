import json
import urllib.error
import urllib.request

BASE = "http://127.0.0.1:8011/api/v1"


def call(path, method="GET", body=None, token=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(BASE + path, data=data, method=method)
    req.add_header("Content-Type", "application/json")
    if token:
        req.add_header("Authorization", "Bearer " + token)
    try:
        with urllib.request.urlopen(req) as resp:
            return resp.status, json.loads(resp.read().decode())
    except urllib.error.HTTPError as err:
        return err.code, json.loads(err.read().decode())


for email in ["admin@qualifil.gov.ph", "brgy.hawaiian@qualifil.gov.ph", "lgu.cswdo@qualifil.gov.ph"]:
    status, body = call("/auth/login", "POST", {"email": email, "password": "qualifil123"})
    print("login", email, status, body["user"]["role"], "|", body["user"]["scope_label"])

status, body = call("/auth/login", "POST", {"email": "admin@qualifil.gov.ph", "password": "qualifil123"})
token = body["token"]
print("admin dashboard", call("/dashboard/summary", token=token)[0])
print("admin personnel", call("/admin/personnel", token=token)[0])
print("admin settings", call("/admin/settings", token=token)[0])

print("signup", call("/auth/signup", "POST", {
    "full_name": "Test Person",
    "email": "test.person@qualifil.gov.ph",
    "password": "password123",
    "role": "LGU",
    "position": "Aide",
})[0])

status, personnel = call("/admin/personnel", token=token)
pending = [r for r in personnel["requests"] if r["status"] == "PENDING"]
print("pending count", len(pending))
print("approve", call(f"/admin/requests/{pending[0]['id']}/approve", "POST", {}, token)[0])
print("login approved", call("/auth/login", "POST", {"email": pending[0]["email"], "password": "qualifil123"})[0])

# Role guards
bstatus, bbody = call("/auth/login", "POST", {"email": "brgy.hawaiian@qualifil.gov.ph", "password": "qualifil123"})
btoken = bbody["token"]
print("brgy -> admin personnel (expect 403)", call("/admin/personnel", token=btoken)[0])
print("brgy dashboard", call("/dashboard/summary", token=btoken)[0])
ls, lb = call("/auth/login", "POST", {"email": "lgu.cswdo@qualifil.gov.ph", "password": "qualifil123"})
print("lgu dashboard", call("/dashboard/summary", token=lb["token"])[0])
print("residents scope", call("/residents", token=btoken)[0], call("/residents", token=lb["token"])[0])
