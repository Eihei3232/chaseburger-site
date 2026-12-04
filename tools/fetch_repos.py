#!/usr/bin/env python3
"""Fetch a GitHub user's public repositories and write site/data/repos.json.

Runs on the server from a systemd timer (deploy/chaseburger-repos.timer), so
visitors' browsers never have to reach GitHub. Standard library only.

On any failure the previous file is left untouched and the exit code is 1,
so the page keeps showing the last good list.

    python3 tools/fetch_repos.py --user Eihei3232 --out site/data/repos.json
    python3 tools/fetch_repos.py --user Eihei3232 --from-file sample.json --out /tmp/x.json
"""
import argparse
import datetime as dt
import json
import os
import pathlib
import sys
import tempfile
import urllib.error
import urllib.request

API = "https://api.github.com/users/{user}/repos?type=owner&sort=pushed&per_page=100"
USER_AGENT = "chaseburger-site-repo-sync"


def fetch(user: str, token: str | None, timeout: float) -> list:
    req = urllib.request.Request(API.format(user=user), headers={
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": USER_AGENT,
    })
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        data = json.load(resp)
    if not isinstance(data, list):
        raise ValueError("GitHub answered with something other than a list")
    return data


def simplify(raw: list) -> list:
    repos = []
    for r in raw:
        if not isinstance(r, dict) or r.get("private") or r.get("fork"):
            continue
        repos.append({
            "name": str(r.get("name") or ""),
            "description": r.get("description") or "",
            "url": str(r.get("html_url") or ""),
            "language": r.get("language") or "",
            "stars": int(r.get("stargazers_count") or 0),
            "pushed_at": r.get("pushed_at") or r.get("updated_at") or "",
            "archived": bool(r.get("archived")),
        })
    repos.sort(key=lambda x: x["pushed_at"], reverse=True)
    return [r for r in repos if r["name"] and r["url"].startswith("https://github.com/")]


def write_atomic(path: pathlib.Path, payload: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(prefix=".repos-", suffix=".json", dir=path.parent)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump(payload, f, ensure_ascii=False, indent=1)
            f.write("\n")
        os.chmod(tmp, 0o644)
        os.replace(tmp, path)
    except BaseException:
        pathlib.Path(tmp).unlink(missing_ok=True)
        raise


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--user", required=True)
    ap.add_argument("--out", required=True, type=pathlib.Path)
    ap.add_argument("--from-file", type=pathlib.Path, help="read a saved API answer instead of calling GitHub")
    ap.add_argument("--timeout", type=float, default=20)
    args = ap.parse_args(argv)
    try:
        if args.from_file:
            raw = json.loads(args.from_file.read_text(encoding="utf-8"))
        else:
            raw = fetch(args.user, os.environ.get("GITHUB_TOKEN"), args.timeout)
        if not isinstance(raw, list):
            raise ValueError("expected a list of repositories")
        repos = simplify(raw)
    except (urllib.error.URLError, TimeoutError, ValueError, OSError) as exc:
        print(f"fetch_repos: kept the old file, fetch failed: {exc}", file=sys.stderr)
        return 1
    payload = {
        "user": args.user,
        "synced_at": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"),
        "repos": repos,
    }
    write_atomic(args.out, payload)
    print(f"fetch_repos: wrote {len(repos)} public repos to {args.out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
