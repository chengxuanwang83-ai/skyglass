"""SkyGlass Windows desktop adapter. Python 3 standard library."""
import argparse

import hashlib
import json
import os
from pathlib import Path

import struct
import subprocess
import tempfile
from contextlib import contextmanager

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
MARK = b"/* SkyGlass Antigravity adapter */"


def digest(data):
    return hashlib.sha256(data).hexdigest()


def unpack(data):
    size, header, pickled, length = struct.unpack_from("<4I", data)
    if size != 4 or header != pickled + 4 or length > header - 8 or 8 + header > len(data):
        raise ValueError("Unsupported ASAR header")
    return json.loads(data[16:16 + length]), data[8 + header:]


def pack(tree, body):
    raw = json.dumps(tree, ensure_ascii=False, separators=(",", ":")).encode()
    padding = bytes(-len(raw) % 4)
    length = len(raw) + len(padding)
    return struct.pack("<4I", 4, length + 8, length + 4, len(raw)) + raw + padding + body


def member(body, entry):
    offset, size = int(entry["offset"]), entry["size"]
    if offset < 0 or size < 0 or offset + size > len(body):
        raise ValueError("Invalid ASAR member")
    return body[offset:offset + size]


def inspect(data):
    tree, body = unpack(data)
    files = tree["files"]
    pkg = json.loads(member(body, files["package.json"]))
    if pkg["name"].lower() != "antigravity" or pkg["main"] != "dist/main.js":
        raise ValueError("Unrecognized Antigravity desktop package")
    entry = files["dist"]["files"]["preload.js"]
    original = member(body, entry)
    if entry.get("integrity", {}).get("hash") != digest(original):
        raise ValueError("Preload integrity mismatch")
    return tree, body, entry, original, pkg["version"]


def payload():
    def read(path):
        return path.read_text(encoding="utf-8")
    def module(path, symbol):
        source = read(ROOT / path).replace("export function ", "function ").replace("export class ", "class ")
        return f"const {symbol} = (() => {{\n{source}\nreturn {symbol};\n}})();\n"
    css = read(ROOT / "public/glass.css") + "\n" + read(HERE / "theme.css")
    js = module("public/sky-engine.js", "SkyEngine") + module("src/core/astronomy.js", "computeAstronomy")
    return b"\n;" + MARK + b"\n(() => {\n" + (js + "const css = " + json.dumps(css) + ";\n" +
        read(HERE / "renderer.js")).encode() + b"\n})();\n"


def patched(data):
    tree, body, entry, original, _ = inspect(data)
    if MARK in original:
        raise ValueError("Archive already contains SkyGlass")
    caption_call = b"electron_1.ipcRenderer.invoke('window:set-title-bar-overlay', options)"
    if original.count(caption_call) == 1:
        original = original.replace(caption_call, b"skyGlassSetCaption(options)")
        original += b"\n" + (HERE / "caption.js").read_bytes() + b"\n"
    content = original + payload()
    integrity = entry["integrity"]
    block = integrity["blockSize"]
    if integrity["algorithm"] != "SHA256" or block <= 0:
        raise ValueError("Unsupported integrity format")
    entry.update(offset=str(len(body)), size=len(content))
    integrity.update(hash=digest(content), blocks=[digest(content[i:i+block]) for i in range(0, len(content), block)])
    result = pack(tree, body + content)
    if inspect(result)[3] != content:
        raise ValueError("Rebuilt archive verification failed")
    return result


def atomic(path, data):
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as out:
        tmp = Path(out.name)
    try:
        with tmp.open("wb") as stream:
            stream.write(data)
            stream.flush()
            os.fsync(stream.fileno())
        if tmp.read_bytes() != data:
            raise OSError("Temporary file verification failed")
        os.replace(tmp, path)
    finally:
        tmp.unlink(missing_ok=True)


def stop(exe):
    script = """
    $ErrorActionPreference='Stop'
    $targets=@(Get-Process -Name Antigravity -ErrorAction SilentlyContinue | Where-Object Path -eq $env:SKYGLASS_TARGET)
    foreach ($p in $targets) { if ($p.MainWindowHandle) { [void]$p.CloseMainWindow() } }
    if ($targets) { Start-Sleep -Seconds 3 }
    Get-Process -Name Antigravity -ErrorAction SilentlyContinue | Where-Object Path -eq $env:SKYGLASS_TARGET | Stop-Process -Force
    Start-Sleep -Milliseconds 350
    if (Get-Process -Name Antigravity -ErrorAction SilentlyContinue | Where-Object Path -eq $env:SKYGLASS_TARGET) {throw 'Antigravity is still running'}
    exit 0
    """
    subprocess.run(["powershell.exe", "-NoProfile", "-Command", script], check=True,
                   env={**os.environ, "SKYGLASS_TARGET": str(exe)})


def preflight(exe):
    signature = b"dL7pKGdnNz796PbbjQWNKmHXBZaB9tsX"
    with exe.open("rb") as stream:
        import mmap
        with mmap.mmap(stream.fileno(), 0, access=mmap.ACCESS_READ) as image:
            pos = image.find(signature)
            i = pos + len(signature)
            if pos < 0 or image[i] != 1 or image[i+1] < 5 or image[i+6:i+7] != b"0":
                raise ValueError("Unsupported client or embedded archive integrity enforcement")


@contextmanager
def lock(path):
    import msvcrt
    with path.open("a+b") as handle:
        handle.seek(0)
        msvcrt.locking(handle.fileno(), msvcrt.LK_NBLCK, 1)
        try:
            yield
        finally:
            handle.seek(0)
            msvcrt.locking(handle.fileno(), msvcrt.LK_UNLCK, 1)


def operate(path, mode, close):
    backup = path.with_suffix(".asar.skyglass-bak")
    manifest = path.with_suffix(".asar.skyglass.json")
    data = path.read_bytes()
    current = digest(data)
    _, _, _, original, version = inspect(data)
    state = json.loads(manifest.read_text()) if manifest.exists() else {}
    is_patched = MARK in original
    print(f"Antigravity {version} | {path} | SkyGlass {'on' if is_patched else 'off'}")
    if mode == "status":
        return
    if is_patched and current not in (state.get("patched"), state.get("previous")):
        raise ValueError("Unknown patched archive; inspect backup before proceeding")
    if is_patched:
        base = backup.read_bytes()
        if digest(base) != state["original"]:
            raise ValueError("Backup verification failed")
    else:
        base = data
    if mode == "uninstall" and not is_patched:
        return
    result = base if mode == "uninstall" else patched(base)
    if mode == "dry-run" or result == data:
        return
    if backup.exists() and backup.read_bytes() != base:
        old = backup.read_bytes()
        if digest(old) != state.get("original") or version == state.get("version"):
            raise ValueError("Conflicting backup or unrecognized same-version change")
        archived = backup.with_name(backup.name + "." + digest(old))
        atomic(archived, old)
    close()
    if path.read_bytes() != data:
        raise ValueError("Archive changed during preflight")
    if mode == "install":
        atomic(backup, base)
        next_state = dict(version=version, original=digest(base), patched=digest(result), previous=current if is_patched else None)
        atomic(manifest, json.dumps(next_state).encode())
    atomic(path, result)
    if path.read_bytes() != result:
        raise OSError("Final verification failed")
    print("Verified", mode, digest(result))


def locate(arg):
    if arg:
        p = Path(arg).resolve()
        if p.is_dir():
            p = p / "Antigravity.exe"
        return p.parent / "resources/app.asar" if p.suffix.lower() == ".exe" else p
    for parent in (Path(os.environ["LOCALAPPDATA"]) / "Programs", Path(os.environ["ProgramFiles"])):
        p = parent / "Antigravity/resources/app.asar"
        if p.is_file():
            return p
    raise ValueError("Drag Antigravity.exe or resources/app.asar onto the batch file")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=["install", "uninstall", "status", "dry-run", "panel-status", "panel-install"])
    parser.add_argument("path", nargs="?")
    args = parser.parse_args()
    try:
        path = locate(args.path)
        exe = path.parents[1] / "Antigravity.exe"
        if path.name.lower() != "app.asar":
            raise ValueError("Expected resources/app.asar")
        if args.mode == "panel-status":
            _, _, _, preload, version = inspect(path.read_bytes())
            status = "ready" if preload.endswith(payload()) else "install"
            if status == "install" and path.with_suffix(".asar.skyglass.json").exists():
                status = "update"
            print(json.dumps(dict(status=status, version=version)))
            raise SystemExit(0)
        launch = args.mode == "panel-install"
        if launch:
            # Closing the host also terminates jobs launched by its language server.
            ancestry = """
            $n=Get-CimInstance Win32_Process -Filter "ProcessId=$PID" -ErrorAction Stop
            while ($n -and $n.ParentProcessId) {
                if ($n.ExecutablePath -eq $env:SKYGLASS_TARGET) {exit 42}
                $parent=Get-CimInstance Win32_Process -Filter "ProcessId=$($n.ParentProcessId)" -ErrorAction Stop
                if (!$parent -or $parent.CreationDate -gt $n.CreationDate) {break}
                $n=$parent
            }
            """
            check = subprocess.run(["powershell.exe","-NoProfile","-Command",ancestry],
                                   env={**os.environ,"SKYGLASS_TARGET":str(exe)})
            if check.returncode == 42:
                raise ValueError("面板服务由 Antigravity 启动。请停止该后台服务，在独立终端的 SkyGlass 根目录运行 npm start，再重新应用。")
            check.check_returncode()
            args.mode = "install"
        if args.mode in ("dry-run", "install"):
            preflight(exe)
        if args.mode in ("install", "uninstall"):
            with lock(path.with_suffix(".asar.skyglass.lock")):
                operate(path, args.mode, lambda: stop(exe))
        else:
            operate(path, args.mode, None)
        if launch:
            subprocess.Popen([str(exe)], cwd=exe.parent, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, close_fds=True)
    except (OSError, ValueError, KeyError, struct.error, subprocess.SubprocessError) as error:
        parser.exit(1, f"SkyGlass: {error}\n")


