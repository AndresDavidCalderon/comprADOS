import getpass

import bcrypt


def hash_password(password: str) -> str:
    password_bytes = password.encode("utf-8")
    if not password_bytes:
        raise ValueError("Password must not be empty.")
    if len(password_bytes) > 72:
        raise ValueError("Password must be at most 72 UTF-8 bytes for bcrypt.")

    return bcrypt.hashpw(password_bytes, bcrypt.gensalt()).decode("ascii")


def main() -> None:
    password = getpass.getpass("Administrator password: ")
    confirmation = getpass.getpass("Confirm password: ")
    if password != confirmation:
        raise SystemExit("Passwords do not match.")

    try:
        print(hash_password(password))
    except ValueError as error:
        raise SystemExit(str(error)) from error


if __name__ == "__main__":
    main()
