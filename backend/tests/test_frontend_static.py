from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.main import mount_frontend


def test_frontend_refresh_assets_and_missing_api(tmp_path):
    app = FastAPI()
    mount_frontend(app, tmp_path)
    client = TestClient(app)
    assert client.get("/teacher").status_code == 404
    (tmp_path / "assets").mkdir()
    (tmp_path / "assets/main.js").write_text("export default 1")
    (tmp_path / "index.html").write_text("<main>Demo</main>")
    (tmp_path / "journey").mkdir()
    (tmp_path / "student").mkdir()
    (tmp_path / "student/sw.js").write_text("self.onfetch = () => {}")
    (tmp_path / "fenlab").mkdir()
    (tmp_path / "fenlab/deney1-isi.html").write_text("<main>FenLab</main>")
    (tmp_path / "matlab").mkdir()
    (tmp_path / "matlab/tema1-sayilar.html").write_text("<main>MatLab</main>")
    (tmp_path / "games").mkdir()
    (tmp_path / "games/beceri-adasi.html").write_text("<main>Beceri</main>")
    (tmp_path / "journey/earth.jpg").write_bytes(b"texture")
    mount_frontend(app, tmp_path)
    worker = client.get("/student/sw.js")
    assert worker.headers["content-type"].startswith("application/javascript")
    assert worker.text == "self.onfetch = () => {}"
    assert client.get("/journey/earth.jpg").content == b"texture"
    assert client.get("/fenlab/deney1-isi.html").text == "<main>FenLab</main>"
    assert client.get("/fenlab/missing.js").status_code == 404
    assert client.get("/matlab/tema1-sayilar.html").text == "<main>MatLab</main>"
    assert client.get("/matlab/missing.js").status_code == 404
    assert client.get("/games/beceri-adasi.html").text == "<main>Beceri</main>"
    assert client.get("/games/missing.html").status_code == 404
    assert client.get("/journey/missing.jpg").status_code == 404
    assert client.get("/teacher/package/demo").text == "<main>Demo</main>"
    assert client.get("/assets/main.js").text == "export default 1"
    assert client.get("/assets/missing.js").status_code == 404
    assert client.get("/api/v1/missing").status_code == 404
