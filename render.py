"""Render index.html into entry.png (1024x1024, at most 1 MiB).

Serves this folder on a local port, screenshots the fixed-size page with
Playwright's Chromium, then re-encodes the shot with Pillow as an
optimised PNG. The page is fully static — no scripts, no web fonts, no
network calls — so repeated renders produce identical bytes.
"""

import glob
import os
import subprocess
import sys
import time
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
PORT = 8947
RAW = os.path.join(HERE, "_raw_shot.png")
FINAL = os.path.join(HERE, "entry.png")


def find_chromium() -> str:
    candidates = sorted(glob.glob(os.path.expanduser(
        "~/.cache/ms-playwright/chromium-*/chrome-linux/chrome")))
    if not candidates:
        raise SystemExit("render: no Chromium under ~/.cache/ms-playwright")
    return candidates[-1]


def wait_for_page() -> None:
    url = f"http://127.0.0.1:{PORT}/index.html"
    for _ in range(60):
        try:
            urllib.request.urlopen(url, timeout=1)
            return
        except Exception:
            time.sleep(0.2)
    raise SystemExit("render: local server never came up")


def main() -> int:
    server = subprocess.Popen(
        [sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"],
        cwd=HERE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        wait_for_page()
        from playwright.sync_api import sync_playwright
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=find_chromium())
            page = browser.new_page(viewport={"width": 1024, "height": 1024})
            page.goto(f"http://127.0.0.1:{PORT}/index.html")
            page.wait_for_timeout(600)
            page.screenshot(path=RAW)
            browser.close()
    finally:
        server.terminate()

    from PIL import Image
    shot = Image.open(RAW).convert("RGB")
    if shot.size != (1024, 1024):
        raise SystemExit(f"render: unexpected size {shot.size}")
    shot.save(FINAL, optimize=True)
    os.remove(RAW)
    size = os.path.getsize(FINAL)
    print(f"render: entry.png is {size} bytes (cap 1048576)")
    return 0 if size <= 1_048_576 else 1


if __name__ == "__main__":
    sys.exit(main())
