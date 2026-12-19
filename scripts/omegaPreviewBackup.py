"""Encrypt or verify the reviewed Preview backup bundle using age."""
import argparse
import getpass
import hashlib
import io
from pathlib import Path
import secrets
import tarfile
import tempfile

from pyrage import DecryptError, passphrase


FILES = (
    "data.sql", "roles.sql", "schema.sql", "storage-buckets-and-policies.json",
    "BACKUP_RECEIPT.txt", "SHA256SUMS.txt",
)


def verify(files):
    manifest = {}
    for line in files["SHA256SUMS.txt"].decode("utf-8-sig").splitlines():
        digest, name = line.split()
        if name in manifest:
            raise ValueError("Repeated manifest entry")
        manifest[name] = digest.lower()
    if set(manifest) != set(FILES[:4]):
        raise ValueError("Unexpected manifest scope")
    for name, digest in manifest.items():
        if hashlib.sha256(files[name]).hexdigest() != digest:
            raise ValueError(f"Checksum mismatch: {name}")


def pack(source):
    files = {name: (source / name).read_bytes() for name in FILES}
    verify(files)
    payload = io.BytesIO()
    with tarfile.open(fileobj=payload, mode="w:gz") as archive:
        for name, data in files.items():
            entry = tarfile.TarInfo(name)
            entry.mode = 0o600
            entry.size = len(data)
            archive.addfile(entry, io.BytesIO(data))
    return payload.getvalue()


def unpack(payload):
    with tarfile.open(fileobj=io.BytesIO(payload), mode="r:gz") as archive:
        members = archive.getmembers()
        if sorted(entry.name for entry in members) != sorted(FILES) or not all(
            entry.isfile() for entry in members
        ):
            raise ValueError("Unexpected backup archive members")
        files = {entry.name: archive.extractfile(entry).read() for entry in members}
    verify(files)
    return files


def drill(source):
    key = secrets.token_urlsafe(32)
    payload = pack(source)
    with tempfile.TemporaryDirectory(prefix="omega-age-drill-") as temp:
        path = Path(temp) / "preview-backup.tar.gz.age"
        path.write_bytes(passphrase.encrypt(payload, key))
        received = path.read_bytes()
        try:
            passphrase.decrypt(received, secrets.token_urlsafe(32))
        except DecryptError:
            pass
        else:
            raise RuntimeError("Wrong passphrase accepted")
        damaged = received[:-1] + bytes([received[-1] ^ 1])
        try:
            passphrase.decrypt(damaged, key)
        except DecryptError:
            pass
        else:
            raise RuntimeError("Damaged ciphertext accepted")
        recovered = unpack(passphrase.decrypt(received, key))
        if any(recovered[name] != (source / name).read_bytes() for name in FILES):
            raise RuntimeError("Backup round trip changed bytes")
    print("Age round trip, wrong passphrase, tamper rejection and 4/4 manifest digests passed.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("drill").add_argument("source", type=Path)
    encrypt = commands.add_parser("encrypt")
    encrypt.add_argument("source", type=Path)
    encrypt.add_argument("archive", type=Path)
    commands.add_parser("verify").add_argument("archive", type=Path)
    args = parser.parse_args()
    if args.command == "drill":
        drill(args.source)
        return
    if args.archive.suffix.lower() != ".age":
        parser.error("Use an .age filename.")
    key = getpass.getpass("Recovery passphrase: ")
    if not key:
        parser.error("A recovery passphrase is required.")
    if args.command == "encrypt":
        if getpass.getpass("Repeat recovery passphrase: ") != key:
            parser.error("Passphrases did not match.")
        ciphertext = passphrase.encrypt(pack(args.source), key)
        with args.archive.open("xb") as output:
            output.write(ciphertext)
    ciphertext = args.archive.read_bytes()
    unpack(passphrase.decrypt(ciphertext, key))
    print(f"Verified authenticated archive and 4/4 manifest digests. SHA256 {hashlib.sha256(ciphertext).hexdigest()}")


if __name__ == "__main__":
    main()
