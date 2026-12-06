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


_, admin = call("/auth/login", "POST", {"email": "admin@qualifil.gov.ph", "password": "qualifil123"})
token = admin["token"]

status, body = call("/auth/signup", "POST", {
    "full_name": "Barangay Test Official",
    "email": "brgy.test@qualifil.gov.ph",
    "password": "password123",
    "role": "BARANGAY",
    "position": "Barangay Secretary",
    "note": "Needs residency queue access.",
})
print("signup", status)
print("pending login message", call("/auth/login", "POST", {"email": "brgy.test@qualifil.gov.ph", "password": "password123"}))

_, personnel = call("/admin/personnel", token=token)
request = next(r for r in personnel["requests"] if r["email"] == "brgy.test@qualifil.gov.ph")
print("approve", call(f"/admin/requests/{request['id']}/approve", "POST", {}, token)[0])

status, login = call("/auth/login", "POST", {"email": "brgy.test@qualifil.gov.ph", "password": "password123"})
print("approved login", status, login["user"]["lgu_id"], login["user"]["barangay_name"])
new_token = login["token"]
status, programs = call("/programs", token=new_token)
print("approved brgy programs", status, len(programs["programs"]))
status, dash = call("/dashboard/summary", token=new_token)
print("approved brgy dashboard", status, dash["role"], len(dash.get("closing_soon", [])))

# deactivate then verify login blocked
status, updated = call(f"/admin/personnel/{login['user']['id']}/status", "POST", {"is_active": False}, token)
print("deactivate", status)
print("deactivated login", call("/auth/login", "POST", {"email": "brgy.test@qualifil.gov.ph", "password": "password123"}))
