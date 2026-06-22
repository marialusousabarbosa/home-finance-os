"""Backend API tests for Kontas finance app."""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://institution-flow-7.preview.emergentagent.com').rstrip('/')
API = f"{BASE_URL}/api"

DEMO_EMAIL = "demo@kontas.io"
DEMO_PASSWORD = "demo123456"


@pytest.fixture(scope="module")
def auth():
    s = requests.Session()
    r = s.post(f"{API}/auth/login", json={"email": DEMO_EMAIL, "password": DEMO_PASSWORD})
    assert r.status_code == 200, f"Login failed: {r.text}"
    data = r.json()
    token = data["token"]
    s.headers.update({"Authorization": f"Bearer {token}", "Content-Type": "application/json"})
    return s


# ===== AUTH =====
def test_health():
    r = requests.get(f"{API}/")
    assert r.status_code == 200
    assert "message" in r.json()


def test_signup_and_login():
    email = f"test_{uuid.uuid4().hex[:8]}@kontas.io"
    r = requests.post(f"{API}/auth/signup", json={"email": email, "name": "Test", "password": "pw12345678"})
    assert r.status_code == 200
    j = r.json()
    assert j["token"] and j["user"]["email"] == email

    # duplicate
    r2 = requests.post(f"{API}/auth/signup", json={"email": email, "name": "X", "password": "pw12345678"})
    assert r2.status_code == 400

    # login
    r3 = requests.post(f"{API}/auth/login", json={"email": email, "password": "pw12345678"})
    assert r3.status_code == 200
    # wrong pw
    r4 = requests.post(f"{API}/auth/login", json={"email": email, "password": "bad"})
    assert r4.status_code == 401


def test_me_requires_auth():
    r = requests.get(f"{API}/auth/me")
    assert r.status_code == 401


def test_me_with_token(auth):
    r = auth.get(f"{API}/auth/me")
    assert r.status_code == 200
    assert r.json()["email"] == DEMO_EMAIL


# ===== CATEGORIES =====
def test_category_crud_and_delete_blocked(auth):
    name = f"TEST_cat_{uuid.uuid4().hex[:6]}"
    r = auth.post(f"{API}/categories", json={"name": name, "color": "#FF0000"})
    assert r.status_code == 200
    cat = r.json()
    assert cat["name"] == name and cat["color"] == "#FF0000"
    cat_id = cat["category_id"]

    # list
    rl = auth.get(f"{API}/categories")
    assert rl.status_code == 200
    assert any(c["category_id"] == cat_id for c in rl.json())

    # update
    ru = auth.put(f"{API}/categories/{cat_id}", json={"name": name + "_u", "color": "#00FF00"})
    assert ru.status_code == 200
    assert ru.json()["name"].endswith("_u")

    # delete (no tx linked) → ok
    rd = auth.delete(f"{API}/categories/{cat_id}")
    assert rd.status_code == 200


def test_category_delete_blocked_when_linked(auth):
    cname = f"TEST_catlnk_{uuid.uuid4().hex[:6]}"
    cat = auth.post(f"{API}/categories", json={"name": cname}).json()
    tx = auth.post(f"{API}/transactions", json={
        "type": "saida", "name": "TEST_txlnk", "category_id": cat["category_id"],
        "amount_to_pay": 10, "due_date": "2026-01-15", "is_recurring": False
    }).json()

    rd = auth.delete(f"{API}/categories/{cat['category_id']}")
    assert rd.status_code == 400
    assert "vinculada" in rd.json().get("detail", "").lower()

    # cleanup
    auth.delete(f"{API}/transactions/{tx['transaction_id']}")
    auth.delete(f"{API}/categories/{cat['category_id']}")


# ===== TRANSACTIONS + DASHBOARD =====
def test_transaction_crud_and_dashboard_kpis(auth):
    cat = auth.post(f"{API}/categories", json={"name": f"TEST_dash_{uuid.uuid4().hex[:6]}"}).json()
    cid = cat["category_id"]

    # Use a unique year/month to isolate KPIs
    year, month = 2030, 6
    due = f"{year}-{month:02d}-10"

    t1 = auth.post(f"{API}/transactions", json={
        "type": "saida", "name": "TEST_s1", "category_id": cid,
        "amount_to_pay": 100, "due_date": due, "is_recurring": False,
        "payment_method": "pix", "status": "pago", "amount_paid": 100
    }).json()
    t2 = auth.post(f"{API}/transactions", json={
        "type": "saida", "name": "TEST_s2", "category_id": cid,
        "amount_to_pay": 50, "due_date": due, "is_recurring": False,
        "payment_method": "dinheiro", "status": "nao_pago"
    }).json()
    t3 = auth.post(f"{API}/transactions", json={
        "type": "entrada", "name": "TEST_e1", "category_id": cid,
        "amount_to_pay": 200, "due_date": due, "is_recurring": False,
        "status": "pago"
    }).json()

    rs = auth.get(f"{API}/dashboard/summary?year={year}&month={month}")
    assert rs.status_code == 200
    s = rs.json()
    assert s["total_despesas"] == 150
    assert s["total_entradas"] == 200
    assert s["total_pago"] == 100
    assert s["total_pendente"] == 50
    assert s["total_despesas_dinheiro"] == 50
    assert s["diagnostico"] == 50

    # update transaction
    ru = auth.put(f"{API}/transactions/{t1['transaction_id']}", json={"amount_to_pay": 120})
    assert ru.status_code == 200
    assert ru.json()["amount_to_pay"] == 120

    # cleanup
    for t in (t1, t2, t3):
        auth.delete(f"{API}/transactions/{t['transaction_id']}")
    auth.delete(f"{API}/categories/{cid}")


def test_recurring_projects_to_next_month(auth):
    cat = auth.post(f"{API}/categories", json={"name": f"TEST_rec_{uuid.uuid4().hex[:6]}"}).json()
    cid = cat["category_id"]
    t = auth.post(f"{API}/transactions", json={
        "type": "saida", "name": "TEST_recur", "category_id": cid,
        "amount_to_pay": 30, "due_date": "2030-03-10", "is_recurring": True
    }).json()

    # Next month should still show it (virtual)
    r = auth.get(f"{API}/transactions?year=2030&month=4")
    assert r.status_code == 200
    items = r.json()
    found = [x for x in items if x["name"] == "TEST_recur"]
    assert len(found) >= 1
    # virtual id has suffix
    v = found[0]
    assert v["due_date"].startswith("2030-04")

    # delete should remove real (strip suffix)
    auth.delete(f"{API}/transactions/{v['transaction_id']}")
    auth.delete(f"{API}/categories/{cid}")


# ===== INSTITUTIONS =====
def test_institutions_crud(auth):
    r = auth.post(f"{API}/institutions", json={
        "name": f"TEST_inst_{uuid.uuid4().hex[:6]}",
        "participants": [
            {"name": "A", "percentage": 60},
            {"name": "B", "percentage": 40}
        ]
    })
    assert r.status_code == 200
    inst = r.json()
    iid = inst["institution_id"]

    rg = auth.get(f"{API}/institutions/{iid}")
    assert rg.status_code == 200
    assert len(rg.json()["participants"]) == 2

    rd = auth.delete(f"{API}/institutions/{iid}")
    assert rd.status_code == 200


# ===== CREDIT CARDS =====
def test_cards_crud(auth):
    r = auth.post(f"{API}/cards", json={
        "name": f"TEST_card_{uuid.uuid4().hex[:6]}", "limit": 5000, "closing_day": 10, "due_day": 20
    })
    assert r.status_code == 200
    card = r.json()
    rl = auth.get(f"{API}/cards")
    assert any(c["card_id"] == card["card_id"] for c in rl.json())
    rd = auth.delete(f"{API}/cards/{card['card_id']}")
    assert rd.status_code == 200
