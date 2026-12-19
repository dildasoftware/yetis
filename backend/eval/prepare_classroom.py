"""Create a fresh synthetic classroom: python -m eval.prepare_classroom <new-db-path>."""

import argparse
import os
import shutil
from pathlib import Path
from tempfile import TemporaryDirectory

from fastapi.testclient import TestClient


def prepare(target: Path) -> None:
    """Publish the finished database only after the complete classroom flow succeeds."""
    if target.exists():
        raise FileExistsError(target)
    with TemporaryDirectory(dir=target.parent) as staging:
        database = Path(staging) / "classroom.sqlite"
        os.environ.update(DB_PATH=str(database), DEMO_MODE="1", FEATURE_JOURNEY="1")
        from app.config import get_settings
        from app.main import create_app

        get_settings.cache_clear()
        with TestClient(create_app()) as client:
            base = "/api/v1/packages"
            body = {"date": "2026-12-14", "slot_id": "MON-2-6A"}
            draft = client.post(base + "/generate", json=body).raise_for_status().json()
            url = base + "/" + draft["id"]
            update = dict(draft)
            update["summary"] = draft["summary"].replace(
                "Önce kırmızıyla gösterilen rakamları toplarız", "Bu rakamları toplarız"
            )
            first = update["questions"][0]
            first["answer_index"] = first["choices"].index("315")
            checked = client.put(url, json=update).raise_for_status().json()
            if checked["quality"]["verdict"] != "PASS":
                raise ValueError("Classroom sample did not pass quality checks")
            client.post(url + "/approve", json={"acknowledged_warnings": False}).raise_for_status()
            for student, count in [("S6A-01", 1), ("S6A-02", 3)]:
                for question in checked["questions"][:count]:
                    client.post(
                        "/api/v1/progress",
                        json={
                            "student_id": student,
                            "package_id": draft["id"],
                            "question_id": question["id"],
                            "choice_index": question["answer_index"],
                            "channel": "app",
                        },
                    ).raise_for_status()
            science = (
                client.post(base + "/generate", json={"date": "2026-12-16", "slot_id": "WED-3-6A"})
                .raise_for_status()
                .json()
            )
            if science["quality"]["verdict"] != "PASS":
                raise ValueError("Science sample did not pass quality checks")
            client.post(
                base + "/" + science["id"] + "/approve", json={"acknowledged_warnings": False}
            ).raise_for_status()
        with database.open("rb") as source, target.open("xb") as output:
            shutil.copyfileobj(source, output)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("database", type=Path)
    prepare(parser.parse_args().database.resolve())
