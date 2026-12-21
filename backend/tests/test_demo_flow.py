import time

from app.ai.provider import FIXTURES_DIR


def test_demo_flow_end_to_end_offline(client):
    """DEMO_MODE=1 ile internetsiz generate -> REJECT -> düzelt -> PASS -> approve akışı."""
    started = time.monotonic()
    gen_res = client.post(
        "/api/v1/packages/generate",
        json={"slot_id": "MON-2-6A", "date": "2026-12-14"},
    )
    elapsed_s = time.monotonic() - started

    assert gen_res.status_code == 200
    assert elapsed_s < 2.0

    v1 = gen_res.json()
    assert v1["id"] == "PKG-2026-12-14-MON-2-6A"
    assert v1["status"] == "review"
    assert v1["version"] == 1
    assert v1["quality"]["mode"] == "DEMO"
    assert v1["quality"]["verdict"] == "REJECT"

    checks_v1 = {c["id"]: c for c in v1["quality"]["checks"]}
    assert checks_v1["ANSWER"]["status"] == "FAIL"
    assert checks_v1["ANSWER"]["findings"][0]["evidence"] == "214"
    assert checks_v1["VISUAL"]["status"] == "FAIL"
    assert checks_v1["VISUAL"]["findings"][0]["evidence"] == "kırmızıyla gösterilen rakamları"
    assert checks_v1["OUTCOME"]["status"] == "PASS"
    assert checks_v1["ACCESS"]["status"] == "PASS"
    assert checks_v1["LANGUAGE"]["status"] == "PASS"

    # İki bulgu düzeltilir: renk bağımlılığı kalkar ve Q1 anahtarı 315 (index=1) yapılır.
    fixed_questions = [dict(q) for q in v1["questions"]]
    fixed_questions[0]["answer_index"] = 1
    fixed_summary = v1["summary"].replace(
        "Önce kırmızıyla gösterilen rakamları toplarız",
        "Bu rakamları toplarız",
    )

    put_res = client.put(
        f"/api/v1/packages/{v1['id']}",
        json={**v1, "summary": fixed_summary, "questions": fixed_questions},
    )
    assert put_res.status_code == 200
    v2 = put_res.json()
    assert v2["version"] == 2
    assert v2["quality"]["mode"] == "DEMO"
    assert v2["quality"]["verdict"] == "PASS"
    assert all(c["status"] == "PASS" for c in v2["quality"]["checks"])

    approve_res = client.post(
        f"/api/v1/packages/{v1['id']}/approve",
        json={"acknowledged_warnings": False},
    )
    assert approve_res.status_code == 200
    assert approve_res.json()["status"] == "approved"

    get_res = client.get(f"/api/v1/packages/{v1['id']}")
    assert get_res.status_code == 200
    assert get_res.json()["status"] == "approved"
    assert get_res.json()["version"] == 2


def test_science_demo_flow_offline(client):
    """DEMO_MODE=1 ile fen (FB.6.6.1) gerçek Gemini kayıtları çevrimdışı PASS ve onaylanır."""
    started = time.monotonic()
    res = client.post(
        "/api/v1/packages/generate",
        json={"slot_id": "WED-3-6A", "date": "2026-12-16"},
    )
    elapsed_s = time.monotonic() - started

    assert res.status_code == 200
    assert elapsed_s < 2.0
    pkg = res.json()
    assert pkg["id"] == "PKG-2026-12-16-WED-3-6A"
    assert pkg["status"] == "review"
    assert pkg["match"]["outcome_id"] == "FB.6.6.1"
    assert pkg["quality"]["mode"] == "DEMO"
    assert pkg["quality"]["verdict"] == "PASS"
    assert all(c["status"] == "PASS" for c in pkg["quality"]["checks"])
    assert len(pkg["content_link_ids"]) >= 1

    approve_res = client.post(
        f"/api/v1/packages/{pkg['id']}/approve",
        json={"acknowledged_warnings": False},
    )
    assert approve_res.status_code == 200
    assert approve_res.json()["status"] == "approved"


def test_fixtures_contain_no_pii_or_secrets():
    forbidden = ("AIza", "Ahmet", "Zeynep", "Mert", "Elif", "S6A-")
    files = list(FIXTURES_DIR.glob("*.json"))
    assert len(files) >= 12
    for path in files:
        content = path.read_text(encoding="utf-8")
        for token in forbidden:
            assert token not in content, f"{path.name} içinde yasaklı ifade: {token}"
