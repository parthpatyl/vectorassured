"""TDD test suite for the formal VectorAssured audit report and PDF pipeline.

Covers Phase 3 requirements in docs/specs/audit-pdf/spec.md:
1. Formal /unslop prose compliance and verbatim fact preservation.
2. Pure stdlib Markdown-to-HTML print transformation and escaping.
3. Headless Chrome A4 PDF export, pagination metadata, and error handling.
"""

from __future__ import annotations

import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

import pymupdf

REPO_ROOT = Path(__file__).resolve().parent.parent
AUDIT_MD = REPO_ROOT / "docs" / "live-site-company-audit.md"
AUDIT_PDF = REPO_ROOT / "docs" / "VectorAssured-Live-Site-Company-Audit.pdf"
INTEL_MD = REPO_ROOT / "docs" / "VectorAssured-Company-Product-Intelligence-Report.md"
INTEL_PDF = REPO_ROOT / "docs" / "VectorAssured-Company-Product-Intelligence-Report.pdf"
UNSLOP_SCRIPTS = Path(r"C:\Users\parth\.gemini\config\skills\unslop\scripts")
SCRIPTS_DIR = REPO_ROOT / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))


def _run_unslop_scanner(script_name: str, text: str) -> dict[str, object]:
    """Run an unslop JSON scanner against stdin text and return parsed output."""
    proc = subprocess.run(
        [sys.executable, str(UNSLOP_SCRIPTS / script_name)],
        input=text,
        text=True,
        encoding="utf-8",
        capture_output=True,
        check=True,
    )
    return json.loads(proc.stdout)


class TestAuditProseFormalUnslop(unittest.TestCase):
    """Verify formal /unslop prose quality and fact preservation on the audit MD."""

    @classmethod
    def setUpClass(cls) -> None:
        cls.markdown = AUDIT_MD.read_text(encoding="utf-8")

    def test_unslop_banned_phrases_zero(self) -> None:
        result = _run_unslop_scanner("banned_phrase_scan.py", self.markdown)
        self.assertEqual(result["total_violations"], 0, msg=f"Banned phrases found: {result}")

    def test_unslop_structure_scan_clean(self) -> None:
        result = _run_unslop_scanner("structure_scan.py", self.markdown)
        self.assertEqual(result["flags"], [], msg=f"Structure flags found: {result}")

    def test_formal_register_markers(self) -> None:
        self.assertIn("Undisclosed Specifications & Verification Gaps", self.markdown)
        for informal_phrase in (
            "Document Control",
            "Not Disclosed / Unknowns",
            "It is critical to",
            "toy client-side formula",
            "high-consequence",
            "ECR/ECOs",
            "cryptographically/logically",
        ):
            self.assertNotIn(informal_phrase, self.markdown)

    def test_verbatim_facts_and_quotes_preserved(self) -> None:
        required_tokens = [
            "https://www.vectorassured.com/",
            "founders@vectorassured.com",
            "2026-12-08",
            "Vercel",
            "12-week",
            "2027",
            "CR-0042",
            "CR-0043",
            "CR-0044",
            "CR-0045",
            "Microsoft Entra ID",
            "Okta",
            "Claude",
            "1.38",
            "1.50",
            "404",
        ]
        for token in required_tokens:
            self.assertIn(token, self.markdown, msg=f"Missing required fact token: {token}")


class TestMarkdownToHtmlConverter(unittest.TestCase):
    """Verify pure stdlib Markdown-to-HTML conversion and CSS @page rules."""

    def test_markdown_to_html_tables_and_lists(self) -> None:
        import build_audit_pdf  # noqa: PLC0415

        sample = (
            "# Title\n\n"
            "## Section One\n\n"
            "Lead paragraph with **bold**, *italic*, `code`, and "
            "[link](https://www.vectorassured.com/).\n\n"
            "| Col A | Col B |\n"
            "| --- | --- |\n"
            "| `CR-0042` | Hold · High risk |\n\n"
            "- Item one\n"
            "  1. Sub-item\n"
        )
        rendered = build_audit_pdf.markdown_to_html(sample)
        self.assertIn("<table>", rendered)
        self.assertIn("<thead>", rendered)
        self.assertIn("<tbody>", rendered)
        self.assertIn("<strong>bold</strong>", rendered)
        self.assertIn("<em>italic</em>", rendered)
        self.assertIn("<code>code</code>", rendered)
        self.assertIn('href="https://www.vectorassured.com/"', rendered)
        self.assertIn("<ul>", rendered)
        self.assertIn("<ol>", rendered)
        self.assertNotIn("| --- |", rendered)
        self.assertNotIn("**bold**", rendered)

    def test_html_special_character_escaping(self) -> None:
        import build_audit_pdf  # noqa: PLC0415

        sample = "Check `High >= 60` and `4K -> 6K` with A & B < C.\n"
        rendered = build_audit_pdf.markdown_to_html(sample)
        self.assertIn("<code>High &gt;= 60</code>", rendered)
        self.assertIn("<code>4K -&gt; 6K</code>", rendered)
        self.assertIn("A &amp; B &lt; C.", rendered)

    def test_print_document_contains_formal_page_css(self) -> None:
        import build_audit_pdf  # noqa: PLC0415

        html_doc = build_audit_pdf.build_html_document("# Audit Report\n\nBody text.\n")
        self.assertIn("@page", html_doc)
        self.assertIn("size: A4 portrait", html_doc)
        self.assertIn("18mm", html_doc)
        self.assertIn("counter(page)", html_doc)
        self.assertIn("counter(pages)", html_doc)
        self.assertIn("break-inside: avoid", html_doc)
        self.assertIn("break-after: avoid", html_doc)
        # Strictly monochrome formal report style: no colored banners, headlines, or links
        for forbidden_color in ("#0f172a", "#1d4ed8", "#93c5fd"):
            self.assertNotIn(forbidden_color, html_doc.lower())


class TestPdfExportAndVerification(unittest.TestCase):
    """Verify PDF export error handling and generated PDF structural integrity."""

    def test_missing_input_raises_file_not_found(self) -> None:
        import build_audit_pdf  # noqa: PLC0415

        with tempfile.TemporaryDirectory() as tmp:
            missing_md = Path(tmp) / "does-not-exist.md"
            out_pdf = Path(tmp) / "out.pdf"
            with self.assertRaises(FileNotFoundError):
                build_audit_pdf.build_pdf(input_path=missing_md, output_path=out_pdf)

    def test_missing_chrome_raises_file_not_found(self) -> None:
        import build_audit_pdf  # noqa: PLC0415

        with tempfile.TemporaryDirectory() as tmp:
            sample_md = Path(tmp) / "sample.md"
            sample_md.write_text("# Test\n\nBody.\n", encoding="utf-8")
            out_pdf = Path(tmp) / "out.pdf"
            missing_chrome = Path(tmp) / "missing-chrome.exe"
            with self.assertRaises(FileNotFoundError):
                build_audit_pdf.build_pdf(
                    input_path=sample_md,
                    output_path=out_pdf,
                    chrome_path=missing_chrome,
                )

    def test_generated_pdf_valid_and_searchable(self) -> None:
        self.assertTrue(AUDIT_PDF.exists(), msg=f"Missing PDF at {AUDIT_PDF}")
        raw_header = AUDIT_PDF.read_bytes()[:8]
        self.assertTrue(raw_header.startswith(b"%PDF-"), msg=f"Invalid PDF header: {raw_header!r}")

        with pymupdf.open(AUDIT_PDF) as doc:
            self.assertGreaterEqual(doc.page_count, 2, msg="Formal report PDF should span >= 2 A4 pages")
            first_rect = doc[0].rect
            # A4 portrait is ~595 x 842 points
            self.assertAlmostEqual(first_rect.width, 595.28, delta=5.0)
            self.assertAlmostEqual(first_rect.height, 841.89, delta=5.0)

            full_text = "\n".join(page.get_text("text") for page in doc)
            for expected in (
                "VectorAssured",
                "Executive Summary",
                "https://www.vectorassured.com/",
                "founders@vectorassured.com",
                "CR-0042",
                "Undisclosed Specifications & Verification Gaps",
            ):
                self.assertIn(expected, full_text, msg=f"Missing text in PDF: {expected}")
            self.assertNotIn("Document Control", full_text)

    def test_intelligence_report_pdf_valid_and_unslopped(self) -> None:
        intel_md = INTEL_MD.read_text(encoding="utf-8")
        self.assertEqual(_run_unslop_scanner("banned_phrase_scan.py", intel_md)["total_violations"], 0)
        self.assertEqual(_run_unslop_scanner("structure_scan.py", intel_md)["flags"], [])
        self.assertNotIn("Document Control", intel_md)
        self.assertNotIn("Website Footprint", intel_md)
        self.assertNotIn("Vercel", intel_md)
        self.assertTrue(INTEL_PDF.exists(), msg=f"Missing PDF at {INTEL_PDF}")
        self.assertTrue(INTEL_PDF.read_bytes()[:8].startswith(b"%PDF-"))

        with pymupdf.open(INTEL_PDF) as doc:
            self.assertGreaterEqual(doc.page_count, 3)
            full_text = "\n".join(page.get_text("text") for page in doc)
            self.assertNotIn("Document Control", full_text)
            self.assertNotIn("Website Footprint", full_text)
            for expected in (
                "Executive Understanding",
                "Engineering Change Problem & PLM Gap",
                "Product Intelligence",
                "Flight-Hardware Scenarios",
                "CR-0042",
                "CR-0045",
                "Undisclosed Commercial, Technical & Compliance Specifications",
            ):
                self.assertIn(expected, full_text, msg=f"Missing text in Intel PDF: {expected}")


if __name__ == "__main__":
    unittest.main()
