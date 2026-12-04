import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch as mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import patch as sg


def fixture(version):
    package = json.dumps(dict(name="antigravity", main="dist/main.js", version=version)).encode()
    preload = b"// synthetic desktop preload"
    entry = dict(offset=str(len(package)), size=len(preload), integrity=dict(
        algorithm="SHA256", hash=sg.digest(preload), blocks=[sg.digest(preload)], blockSize=4194304))
    return sg.pack({"files": {"package.json": dict(offset="0", size=len(package)),
        "dist": {"files": {"preload.js": entry}}}}, package + preload)


class Roundtrip(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.path = Path(temp.name) / "app.asar"
        self.base = fixture("1.0")
        self.path.write_bytes(self.base)

    def run_mode(self, mode):
        sg.operate(self.path, mode, lambda: None)

    def test_roundtrip_update_and_repeat(self):
        self.run_mode("dry-run")
        self.assertEqual(list(self.path.parent.iterdir()), [self.path])
        self.run_mode("install")
        first = self.path.read_bytes()
        self.run_mode("install")
        self.assertEqual(first, self.path.read_bytes())
        self.run_mode("uninstall")
        self.assertEqual(self.path.read_bytes(), self.base)
        updated = fixture("2.0")
        self.path.write_bytes(updated)
        self.run_mode("install")
        self.run_mode("uninstall")
        self.assertEqual(self.path.read_bytes(), updated)

    def test_corrupt_backup(self):
        self.run_mode("install")
        first = self.path.read_bytes()
        self.path.with_suffix(".asar.skyglass-bak").write_bytes(b"broken")
        with self.assertRaises(ValueError):
            self.run_mode("uninstall")
        self.assertEqual(first, self.path.read_bytes())

    def test_interrupted_install(self):
        write = sg.atomic
        def interrupt(path, data):
            if path == self.path:
                raise OSError("interrupted")
            write(path, data)
        with mock.object(sg, "atomic", interrupt), self.assertRaises(OSError):
            self.run_mode("install")
        self.run_mode("install")
        self.run_mode("uninstall")
        self.assertEqual(self.path.read_bytes(), self.base)
