#!/usr/bin/env python3
"""Static checks for the site. Run before every deploy.

Always checked: every page links the MIIT filing site in its footer, and no
page or stylesheet loads anything from another host (fonts, scripts, styles,
images must be served by this site; links to other sites are fine).

With --release it also fails while filing placeholders are still in place.
"""
import argparse
import pathlib
import re
import sys

SITE = pathlib.Path(__file__).resolve().parent.parent / "site"
PLACEHOLDERS = ["ICP备案号待填写", "公网安备号待填写"]
LOADERS = re.compile(r'<(?:script|img|source|iframe)\b[^>]*\bsrc="(https?:)?//|<link\b(?=[^>]*\brel="(?:stylesheet|preload|icon|modulepreload)")[^>]*\bhref="(https?:)?//', re.I)
CSS_REMOTE = re.compile(r'url\(\s*["\']?(https?:)?//', re.I)
INLINE = re.compile(r'<script(?![^>]*\bsrc=)[^>]*>|\sstyle="|\son[a-z]+="', re.I)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--release", action="store_true")
    args = ap.parse_args()
    problems = []
    for page in sorted(SITE.rglob("*.html")):
        text = page.read_text(encoding="utf-8")
        rel = page.relative_to(SITE)
        if "https://beian.miit.gov.cn/" not in text:
            problems.append(f"{rel}: footer has no link to https://beian.miit.gov.cn/")
        if LOADERS.search(text):
            problems.append(f"{rel}: loads a resource from another host")
        if INLINE.search(text):
            problems.append(f"{rel}: inline script, style attribute or on* handler (blocked by the CSP)")
        if args.release:
            for p in PLACEHOLDERS:
                if p in text:
                    problems.append(f"{rel}: placeholder still present: {p}")
    for css in sorted(SITE.rglob("*.css")):
        if CSS_REMOTE.search(css.read_text(encoding="utf-8")):
            problems.append(f"{css.relative_to(SITE)}: url() points at another host")
    for p in problems:
        print("FAIL", p)
    print("ok" if not problems else f"{len(problems)} problem(s)")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
