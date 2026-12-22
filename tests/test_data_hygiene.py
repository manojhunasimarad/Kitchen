"""Regression tests for the repository's local/private data ignore rules."""

from pathlib import Path
import shutil
import subprocess
import unittest


REPO_ROOT = Path(__file__).resolve().parents[1]


def git_ignores(path: str) -> bool:
    """Ask Git itself whether a prospective path is ignored by this checkout."""
    result = subprocess.run(
        ["git", "check-ignore", "--no-index", "-q", "--", path],
        cwd=REPO_ROOT,
        capture_output=True,
        text=True,
        check=False,
    )
    if result.returncode not in (0, 1):
        raise RuntimeError(result.stderr.strip() or "git check-ignore failed")
    return result.returncode == 0


@unittest.skipUnless(shutil.which("git"), "Git is required to test .gitignore rules")
class DataHygieneTests(unittest.TestCase):
    def test_private_corpus_and_derived_artifacts_are_ignored(self):
        private_paths = [
            "books/owned-cookbook.pdf",
            "services/culinary-rag/corpus-private/source.pdf",
            "services/culinary-rag/ocr-cache/page-0001.txt",
            "services/culinary-rag/ingestion-cache/job.json",
            "services/culinary-rag/vectorstore/chroma.sqlite3",
            "services/culinary-rag/data/local-index.sqlite",
            "services/culinary-rag/data/private.duckdb",
            "private-exports/corpus-manifest.json",
            "services/culinary-rag/traces-private/run.jsonl",
            "services/culinary-rag/logs/debug.log",
            ".env",
            ".env.local",
        ]
        for path in private_paths:
            with self.subTest(path=path):
                self.assertTrue(git_ignores(path), f"Expected Git to ignore {path}")

    def test_project_source_and_approved_metadata_remain_trackable(self):
        public_paths = [
            ".env.example",
            "services/culinary-rag/.env.example",
            "services/culinary-rag/pyproject.toml",
            "docs/privacy/CORPUS-DATA-POLICY.md",
            "tests/test_data_hygiene.py",
            "data/data.json",
        ]
        for path in public_paths:
            with self.subTest(path=path):
                self.assertFalse(git_ignores(path), f"Git must not ignore {path}")


if __name__ == "__main__":
    unittest.main()
