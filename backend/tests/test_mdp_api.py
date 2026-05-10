"""Backend API tests for MDP evidencia (shifts, places, records)."""
import os
import pytest
import requests

BASE_URL = os.environ.get('EXPO_PUBLIC_BACKEND_URL', 'https://work-mobile-app.preview.emergentagent.com').rstrip('/')
API = f"{BASE_URL}/api"


@pytest.fixture(scope="module")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="module")
def created_ids():
    return {"shift": None, "place": None, "record": None}


# ---------------- Shifts ----------------
class TestShifts:
    def test_root(self, session):
        r = session.get(f"{API}/")
        assert r.status_code == 200

    def test_create_shift(self, session, created_ids):
        payload = {"date": "2026-02-15", "shift_type": "denna",
                   "officers": ["TEST_Jan Novak", "TEST_Peter Kovac"]}
        r = session.post(f"{API}/shifts", json=payload)
        assert r.status_code == 200, r.text
        data = r.json()
        assert "_id" not in data
        assert data["date"] == "2026-02-15"
        assert data["shift_type"] == "denna"
        assert data["officers"] == payload["officers"]
        assert "id" in data and "created_at" in data
        created_ids["shift"] = data["id"]

    def test_list_shifts_sorted(self, session, created_ids):
        r = session.get(f"{API}/shifts")
        assert r.status_code == 200
        arr = r.json()
        assert isinstance(arr, list)
        assert any(s["id"] == created_ids["shift"] for s in arr)
        for s in arr:
            assert "_id" not in s
        # check created_at desc
        if len(arr) >= 2:
            assert arr[0]["created_at"] >= arr[1]["created_at"]

    def test_get_shift_full_empty(self, session, created_ids):
        sid = created_ids["shift"]
        r = session.get(f"{API}/shifts/{sid}")
        assert r.status_code == 200
        data = r.json()
        assert data["id"] == sid
        assert data["places"] == []
        assert "_id" not in data

    def test_get_shift_404(self, session):
        r = session.get(f"{API}/shifts/nonexistent-id-xyz")
        assert r.status_code == 404


# ---------------- Places ----------------
class TestPlaces:
    def test_add_place(self, session, created_ids):
        sid = created_ids["shift"]
        r = session.post(f"{API}/shifts/{sid}/places", json={"name": "TEST_Bratislava D1"})
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["name"] == "TEST_Bratislava D1"
        assert data["shift_id"] == sid
        assert "_id" not in data
        created_ids["place"] = data["id"]

    def test_add_place_invalid_shift(self, session):
        r = session.post(f"{API}/shifts/nonexistent/places", json={"name": "X"})
        assert r.status_code == 404

    def test_get_place(self, session, created_ids):
        pid = created_ids["place"]
        r = session.get(f"{API}/places/{pid}")
        assert r.status_code == 200
        data = r.json()
        assert data["id"] == pid
        assert data["records"] == []

    def test_get_place_404(self, session):
        r = session.get(f"{API}/places/nope-xyz")
        assert r.status_code == 404


# ---------------- Records ----------------
class TestRecords:
    def test_add_record(self, session, created_ids):
        pid = created_ids["place"]
        payload = {
            "ecv": "BA123AB", "vehicle_type": "osobne",
            "driver_first_name": "TEST_Jozef", "driver_last_name": "Mrkva",
            "scope": "Doklady, technicky stav", "result": "Negativne",
            "start_time": "10:00", "end_time": "10:15",
            "stopped_by": "TEST_Jan Novak", "controlled_by": "TEST_Peter Kovac",
        }
        r = session.post(f"{API}/places/{pid}/records", json=payload)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["ecv"] == "BA123AB"
        assert data["place_id"] == pid
        assert "_id" not in data
        created_ids["record"] = data["id"]

    def test_add_record_invalid_place(self, session):
        r = session.post(f"{API}/places/nope/records", json={
            "ecv": "X", "vehicle_type": "osobne", "driver_first_name": "a",
            "driver_last_name": "b", "scope": "x", "result": "Negativne",
            "start_time": "10:00", "end_time": "10:15",
            "stopped_by": "a", "controlled_by": "b"})
        assert r.status_code == 404

    def test_shift_nested_contains_record(self, session, created_ids):
        sid = created_ids["shift"]
        r = session.get(f"{API}/shifts/{sid}")
        assert r.status_code == 200
        data = r.json()
        assert len(data["places"]) == 1
        assert len(data["places"][0]["records"]) == 1
        assert data["places"][0]["records"][0]["id"] == created_ids["record"]

    def test_delete_record(self, session, created_ids):
        rid = created_ids["record"]
        r = session.delete(f"{API}/records/{rid}")
        assert r.status_code == 200
        # idempotency check -> 404 second time
        r2 = session.delete(f"{API}/records/{rid}")
        assert r2.status_code == 404


# ---------------- Cascading Delete ----------------
class TestCascade:
    def test_cascade_delete_shift(self, session):
        # Create shift -> place -> record, then delete shift
        s = session.post(f"{API}/shifts", json={
            "date": "2026-03-01", "shift_type": "nocna",
            "officers": ["TEST_A", "TEST_B"]}).json()
        p = session.post(f"{API}/shifts/{s['id']}/places", json={"name": "TEST_P"}).json()
        rec = session.post(f"{API}/places/{p['id']}/records", json={
            "ecv": "TT999XX", "vehicle_type": "kamion",
            "driver_first_name": "X", "driver_last_name": "Y",
            "scope": "doklady", "result": "Blokova pokuta",
            "start_time": "22:00", "end_time": "22:30",
            "stopped_by": "TEST_A", "controlled_by": "TEST_B"}).json()

        d = session.delete(f"{API}/shifts/{s['id']}")
        assert d.status_code == 200

        assert session.get(f"{API}/shifts/{s['id']}").status_code == 404
        assert session.get(f"{API}/places/{p['id']}").status_code == 404
        # record gone too -> delete returns 404
        assert session.delete(f"{API}/records/{rec['id']}").status_code == 404

    def test_cascade_delete_place(self, session):
        s = session.post(f"{API}/shifts", json={
            "date": "2026-03-02", "shift_type": "denna",
            "officers": ["TEST_A"]}).json()
        p = session.post(f"{API}/shifts/{s['id']}/places", json={"name": "TEST_P2"}).json()
        rec = session.post(f"{API}/places/{p['id']}/records", json={
            "ecv": "ZA111BB", "vehicle_type": "dodavka",
            "driver_first_name": "X", "driver_last_name": "Y",
            "scope": "x", "result": "Negativne",
            "start_time": "08:00", "end_time": "08:10",
            "stopped_by": "TEST_A", "controlled_by": "TEST_A"}).json()

        d = session.delete(f"{API}/places/{p['id']}")
        assert d.status_code == 200
        assert session.get(f"{API}/places/{p['id']}").status_code == 404
        assert session.delete(f"{API}/records/{rec['id']}").status_code == 404
        # cleanup
        session.delete(f"{API}/shifts/{s['id']}")


# ---------------- Cleanup ----------------
def test_zz_cleanup(session, created_ids):
    if created_ids["shift"]:
        session.delete(f"{API}/shifts/{created_ids['shift']}")
