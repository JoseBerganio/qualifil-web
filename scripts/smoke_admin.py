import json
import urllib.error
import urllib.request

BASE = "http://127.0.0.1:8000/api/v1"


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


def check(label, ok, detail=""):
    print(("PASS " if ok else "FAIL ") + label + (f"  [{detail}]" if detail else ""))
    return ok


results = []

_, admin = call("/auth/login", "POST", {"email": "admin@qualifil.gov.ph", "password": "qualifil123"})
admin_token = admin["token"]

# 1. Role switching keeps a valid scoped session.
_, accounts = call("/staff/accounts", token=admin_token)
by_role = {a["role"]: a for a in accounts["accounts"]}
status, brgy_switch = call("/auth/switch-role", "POST", {"user_id": by_role["BARANGAY"]["id"]}, admin_token)
results.append(check("switch ADMIN -> BARANGAY", status == 200 and brgy_switch["user"]["role"] == "BARANGAY"))
status, brgy_dash = call("/dashboard/summary", token=brgy_switch["token"])
results.append(check("switched BARANGAY can read dashboard", status == 200 and brgy_dash["role"] == "BARANGAY"))

status, lgu_switch = call("/auth/switch-role", "POST", {"user_id": by_role["LGU"]["id"]}, brgy_switch["token"])
results.append(check("switch BARANGAY -> LGU", status == 200 and lgu_switch["user"]["role"] == "LGU"))
status, programs = call("/programs", token=lgu_switch["token"])
results.append(check("switched LGU sees 6 programs", status == 200 and len(programs["programs"]) == 6))

# 2. Role guards after switching.
status, _ = call("/admin/personnel", token=lgu_switch["token"])
results.append(check("LGU blocked from /admin/personnel", status == 403, str(status)))

# 3. Admin settings round-trip.
status, before = call("/admin/settings", token=admin_token)
original = before["settings"].get("audit_retention_days", "365")
status, saved = call("/admin/settings", "PUT", {"audit_retention_days": "400"}, admin_token)
ok = status == 200 and saved["settings"]["audit_retention_days"] == "400"
_, after = call("/admin/settings", token=admin_token)
results.append(check("settings save persists", ok and after["settings"]["audit_retention_days"] == "400"))
call("/admin/settings", "PUT", {"audit_retention_days": original}, admin_token)

# 4. Reject a pending access request; it must not create a login.
_, personnel = call("/admin/personnel", token=admin_token)
pending = [r for r in personnel["requests"] if r["status"] == "PENDING"]
target = pending[-1]
status, _ = call(f"/admin/requests/{target['id']}/reject", "POST", {"note": "Verify with CSWDO first."}, admin_token)
results.append(check("reject pending request", status == 200, str(status)))
status, body = call("/auth/login", "POST", {"email": target["email"], "password": "qualifil123"})
results.append(check("rejected requester cannot sign in", status in (401, 403), str(status)))

# 5. Second admin cannot be created through sign-up.
status, _ = call("/auth/signup", "POST", {
    "full_name": "Rogue Admin", "email": "rogue.admin@qualifil.gov.ph",
    "password": "password123", "role": "ADMIN",
})
results.append(check("signup rejects ADMIN role", status in (400, 422), str(status)))

print(f"\n{sum(results)}/{len(results)} checks passed")
raise SystemExit(0 if all(results) else 1)
