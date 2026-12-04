import json
import pathlib
import sys
import tempfile
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import fetch_repos  # noqa: E402

SAMPLE = [
    {"name": "old", "html_url": "https://github.com/u/old", "description": None, "language": "Python",
     "stargazers_count": 2, "pushed_at": "2026-01-01T00:00:00Z", "fork": False, "private": False},
    {"name": "new", "html_url": "https://github.com/u/new", "description": "<b>hi</b>", "language": None,
     "stargazers_count": 0, "pushed_at": "2026-12-01T00:00:00Z", "fork": False, "private": False},
    {"name": "forked", "html_url": "https://github.com/u/forked", "fork": True, "private": False},
    {"name": "secret", "html_url": "https://github.com/u/secret", "fork": False, "private": True},
    {"name": "weird", "html_url": "javascript:alert(1)", "fork": False, "private": False},
]


class SimplifyTest(unittest.TestCase):
    def test_filters_and_sorts(self):
        repos = fetch_repos.simplify(SAMPLE)
        self.assertEqual([r["name"] for r in repos], ["new", "old"])
        self.assertEqual(repos[0]["description"], "<b>hi</b>")  # kept as text; the page renders it with textContent
        self.assertEqual(repos[1]["stars"], 2)
        self.assertEqual(repos[1]["description"], "")

    def test_cli_from_file_and_keeps_old_on_error(self):
        with tempfile.TemporaryDirectory() as d:
            d = pathlib.Path(d)
            src, out = d / "api.json", d / "data" / "repos.json"
            src.write_text(json.dumps(SAMPLE), encoding="utf-8")
            self.assertEqual(fetch_repos.main(["--user", "u", "--from-file", str(src), "--out", str(out)]), 0)
            data = json.loads(out.read_text(encoding="utf-8"))
            self.assertEqual(data["user"], "u")
            self.assertEqual(len(data["repos"]), 2)
            before = out.read_text(encoding="utf-8")
            src.write_text('{"message": "rate limited"}', encoding="utf-8")
            self.assertEqual(fetch_repos.main(["--user", "u", "--from-file", str(src), "--out", str(out)]), 1)
            self.assertEqual(out.read_text(encoding="utf-8"), before)
            self.assertEqual(sorted(p.name for p in out.parent.iterdir()), ["repos.json"])


if __name__ == "__main__":
    unittest.main()
