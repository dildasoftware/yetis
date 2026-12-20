"""Yerel okul hesabı oluşturur. PIN etkileşimli olarak alınır."""

import argparse
from getpass import getpass

from pydantic import SecretStr

from app.db import init_db
from app.services.school_auth import provision_member


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("role", choices=["student", "parent"])
    parser.add_argument("student_id")
    args = parser.parse_args()
    init_db()
    pin = getpass("Yeni Yetiş PIN’i: ")
    if pin != getpass("PIN tekrar: "):
        parser.error("PIN’ler uyuşmuyor.")
    provision_member(args.role, args.student_id, SecretStr(pin))


if __name__ == "__main__":
    main()
