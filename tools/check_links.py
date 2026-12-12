#!/usr/bin/env python3
"""Check every link in the built site: local files, #anchors and external URLs.

Looks at href, src, poster and data-src in site/*.html, absolute URLs in <meta content>,
and url(...) in the CSS (stylesheets and inline <style>). Run python3 build.py first.
"""
import re
import sys
import urllib.error
import urllib.request
from html.parser import HTMLParser
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent / "site"
# Codes some sites give scripts while serving browsers normally: the link answers.
BOT_WALLS = {999: "LinkedIn turns bots away", 429: "rate-limits bots"}
CSS_URL = re.compile(r"url\(\s*['\"]?([^'\")]+)['\"]?\s*\)")


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls, self.ids = [], set()

    def handle_starttag(self, tag, attrs):
        for k, v in attrs:
            if k == "id":
                self.ids.add(v)
            if not v:
                continue
            if k in ("href", "src", "poster", "data-src"):
                self.urls.append(v)
            elif k == "content" and v.startswith(("http://", "https://")):
                self.urls.append(v)


def check_local(base: Path, url: str):
    path = url.split("#")[0].split("?")[0]
    if not path:
        return True, "file"
    target = SITE / path.lstrip("/") if path.startswith("/") else base / path
    return target.is_file() or (target / "index.html").is_file(), "file"


def check_remote(url: str):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (link-check)"})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            code = r.status
    except urllib.error.HTTPError as e:
        code = e.code
    except Exception as e:  # DNS, TLS, timeout
        return False, repr(e)[:60]
    if code in BOT_WALLS:
        return True, f"HTTP {code} ({BOT_WALLS[code]})"
    return code == 200, f"HTTP {code}"


def main() -> int:
    if not SITE.is_dir():
        print("site/ not found: run python3 build.py first")
        return 1
    checks = []  # (file the link is in, url, directory it is relative to, ids on that page)
    for page in sorted(SITE.glob("*.html")):
        text = page.read_text(encoding="utf-8")
        p = Page()
        p.feed(text)
        for url in p.urls + CSS_URL.findall(text):
            checks.append((page.name, url, page.parent, p.ids))
    for css in sorted(SITE.rglob("*.css")):
        for url in CSS_URL.findall(css.read_text(encoding="utf-8")):
            checks.append((css.relative_to(SITE).as_posix(), url, css.parent, set()))

    bad, seen = 0, set()
    for name, url, base, ids in checks:
        if (name, url) in seen or url.startswith("data:"):
            continue
        seen.add((name, url))
        if url.startswith("#"):
            ok, msg = url[1:] in ids, "anchor"
        elif url.startswith("mailto:"):
            ok, msg = re.fullmatch(r"mailto:[^@\s]+@[^@\s]+\.\w+", url) is not None, "mailto"
        elif url.startswith(("http://", "https://")):
            ok, msg = check_remote(url)
        else:
            ok, msg = check_local(base, url)
        print(f"{'ok ' if ok else 'BAD'}  {name:14} {msg:32} {url}")
        bad += not ok
    print(f"\n{bad} problem(s)")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
