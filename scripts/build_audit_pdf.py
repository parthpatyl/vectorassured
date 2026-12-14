"""Deterministic Markdown-to-PDF builder for the VectorAssured formal audit report.

Converts docs/live-site-company-audit.md into a print-formatted HTML5 document
using Python standard library modules only, then exports an A4 PDF via headless
Google Chrome (--print-to-pdf --no-pdf-header-footer).
"""

from __future__ import annotations

import argparse
import html
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_INPUT_MD = REPO_ROOT / "docs" / "live-site-company-audit.md"
DEFAULT_OUTPUT_PDF = REPO_ROOT / "docs" / "VectorAssured-Live-Site-Company-Audit.pdf"
DEFAULT_CHROME_PATH = Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe")
DEFAULT_HEADER_TITLE = "VECTORASSURED — LIVE WEBSITE INTELLIGENCE AUDIT"
DEFAULT_KICKER = "Company & Product Intelligence Audit · Production Web Verification"
DEFAULT_SUBTITLE = "Factual synthesis of published positioning, workflow claims, security architecture, and undisclosed gaps."

_INLINE_CODE_RE = re.compile(r"`([^`]+)`")
_LINK_RE = re.compile(r"\[([^\]]+)\]\(([^)]+)\)")
_BOLD_ITALIC_RE = re.compile(r"\*\*\*([^*]+)\*\*\*")
_BOLD_RE = re.compile(r"\*\*([^*]+)\*\*")
_ITALIC_RE = re.compile(r"(?<!\*)\*([^*]+)\*(?!\*)")
_HEADING_RE = re.compile(r"^(#{1,3})\s+(.*)$")
_UL_RE = re.compile(r"^(\s*)[-*]\s+(.*)$")
_OL_RE = re.compile(r"^(\s*)\d+\.\s+(.*)$")
_TABLE_SEP_RE = re.compile(r"^\s*\|?(?:\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?\s*$")


def _format_inline(text: str) -> str:
    """Convert inline Markdown spans safely with full HTML escaping."""
    code_tokens: list[str] = []
    link_tokens: list[str] = []

    def _stash_code(match: re.Match[str]) -> str:
        idx = len(code_tokens)
        escaped = html.escape(match.group(1), quote=False)
        code_tokens.append(f"<code>{escaped}</code>")
        return f"\x00CODE{idx}\x00"

    def _stash_link(match: re.Match[str]) -> str:
        idx = len(link_tokens)
        label = html.escape(match.group(1), quote=False)
        raw_href = match.group(2)
        if raw_href.startswith(("http://", "https://", "mailto:")):
            href = html.escape(raw_href, quote=True)
            link_tokens.append(f'<a href="{href}">{label}</a>')
        else:
            link_tokens.append(f"<code>{label}</code>")
        return f"\x00LINK{idx}\x00"

    protected = _INLINE_CODE_RE.sub(_stash_code, text)
    protected = _LINK_RE.sub(_stash_link, protected)
    escaped_text = html.escape(protected, quote=False)

    escaped_text = _BOLD_ITALIC_RE.sub(r"<strong><em>\1</em></strong>", escaped_text)
    escaped_text = _BOLD_RE.sub(r"<strong>\1</strong>", escaped_text)
    escaped_text = _ITALIC_RE.sub(r"<em>\1</em>", escaped_text)

    for idx, token_html in enumerate(link_tokens):
        escaped_text = escaped_text.replace(f"\x00LINK{idx}\x00", token_html)
    for idx, token_html in enumerate(code_tokens):
        escaped_text = escaped_text.replace(f"\x00CODE{idx}\x00", token_html)
    return escaped_text


def _split_table_row(line: str) -> list[str]:
    """Split a GFM pipe table row into trimmed cell strings."""
    stripped = line.strip()
    if stripped.startswith("|"):
        stripped = stripped[1:]
    if stripped.endswith("|"):
        stripped = stripped[:-1]
    return [cell.strip() for cell in stripped.split("|")]


def _parse_list_block(lines: list[str], start: int, base_indent: int) -> tuple[str, int]:
    """Parse contiguous unordered or ordered list items, supporting one nested level."""
    first_ul = _UL_RE.match(lines[start])
    tag = "ul" if first_ul else "ol"
    parts: list[str] = [f"<{tag}>"]
    i = start

    while i < len(lines):
        line = lines[i]
        if not line.strip():
            break
        ul_m = _UL_RE.match(line)
        ol_m = _OL_RE.match(line)
        m = ul_m or ol_m
        if not m:
            break
        indent = len(m.group(1))
        if indent < base_indent:
            break
        if indent > base_indent:
            nested_html, i = _parse_list_block(lines, i, indent)
            if len(parts) > 1 and parts[-1].endswith("</li>"):
                parts[-1] = parts[-1][:-5] + nested_html + "</li>"
            else:
                parts.append(f"<li>{nested_html}</li>")
            continue

        current_tag = "ul" if ul_m else "ol"
        if current_tag != tag:
            break
        item_html = _format_inline(m.group(2).strip())
        parts.append(f"<li>{item_html}</li>")
        i += 1

    parts.append(f"</{tag}>")
    return "\n".join(parts), i


def markdown_to_html(md_text: str) -> str:
    """Convert structured Markdown text into semantic HTML5 body markup."""
    lines = md_text.splitlines()
    blocks: list[str] = []
    i = 0

    while i < len(lines):
        line = lines[i]
        stripped = line.strip()

        if not stripped:
            i += 1
            continue

        if stripped == "---":
            blocks.append('<hr class="section-rule">')
            i += 1
            continue

        heading_m = _HEADING_RE.match(stripped)
        if heading_m:
            level = len(heading_m.group(1))
            text = _format_inline(heading_m.group(2).strip())
            blocks.append(f"<h{level}>{text}</h{level}>")
            i += 1
            continue

        # GFM pipe table
        if "|" in stripped and i + 1 < len(lines) and _TABLE_SEP_RE.match(lines[i + 1]):
            headers = _split_table_row(lines[i])
            i += 2
            rows: list[list[str]] = []
            while i < len(lines) and "|" in lines[i] and lines[i].strip():
                rows.append(_split_table_row(lines[i]))
                i += 1
            thead = "".join(f"<th>{_format_inline(h)}</th>" for h in headers)
            tbody_rows = []
            for row in rows:
                cells = "".join(f"<td>{_format_inline(c)}</td>" for c in row)
                tbody_rows.append(f"<tr>{cells}</tr>")
            blocks.append(
                "<table>\n"
                f"  <thead><tr>{thead}</tr></thead>\n"
                f"  <tbody>{''.join(tbody_rows)}</tbody>\n"
                "</table>"
            )
            continue

        # Blockquote
        if stripped.startswith(">"):
            quote_lines: list[str] = []
            while i < len(lines) and lines[i].strip().startswith(">"):
                quote_lines.append(lines[i].strip().lstrip(">").strip())
                i += 1
            blocks.append(f"<blockquote><p>{_format_inline(' '.join(quote_lines))}</p></blockquote>")
            continue

        # Ordered or unordered list
        if _UL_RE.match(line) or _OL_RE.match(line):
            m = _UL_RE.match(line) or _OL_RE.match(line)
            assert m is not None
            list_html, i = _parse_list_block(lines, i, len(m.group(1)))
            blocks.append(list_html)
            continue

        # Paragraph
        para_lines: list[str] = []
        while i < len(lines):
            cur = lines[i]
            cur_s = cur.strip()
            if (
                not cur_s
                or cur_s == "---"
                or _HEADING_RE.match(cur_s)
                or cur_s.startswith(">")
                or _UL_RE.match(cur)
                or _OL_RE.match(cur)
                or ("|" in cur_s and i + 1 < len(lines) and _TABLE_SEP_RE.match(lines[i + 1]))
            ):
                break
            para_lines.append(cur_s)
            i += 1
        para_text = " ".join(para_lines)
        cls_attr = ' class="lead-in"' if para_text.endswith(":") else ""
        blocks.append(f"<p{cls_attr}>{_format_inline(para_text)}</p>")

    return "\n".join(blocks)


def build_html_document(
    md_text: str,
    header_title: str = DEFAULT_HEADER_TITLE,
    kicker: str = DEFAULT_KICKER,
    subtitle: str = DEFAULT_SUBTITLE,
) -> str:
    """Wrap converted Markdown body inside an executive A4 print HTML template."""
    lines = md_text.splitlines()
    title_text = "VectorAssured — Live Website Company & Product Intelligence Audit"
    body_md = md_text
    if lines and lines[0].startswith("# "):
        title_text = lines[0][2:].strip()
        body_md = "\n".join(lines[1:])

    body_html = markdown_to_html(body_md)
    escaped_title = html.escape(title_text, quote=False)
    escaped_header = header_title.replace("\\", "\\\\").replace('"', '\\"')
    escaped_kicker = html.escape(kicker, quote=False)
    escaped_subtitle = html.escape(subtitle, quote=False)

    return f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>{escaped_title}</title>
  <style>
    @page {{
      size: A4 portrait;
      margin: 18mm 17mm 20mm 17mm;
      @top-left {{
        content: "{escaped_header}";
        font-family: "Segoe UI", Arial, sans-serif;
        font-size: 7.2pt;
        font-weight: 600;
        letter-spacing: 0.08em;
        color: #555555;
        border-bottom: 0.5pt solid #bdbdbd;
        padding-bottom: 4pt;
        margin-bottom: 6pt;
      }}
      @top-right {{
        content: "https://www.vectorassured.com/";
        font-family: "Consolas", "Courier New", monospace;
        font-size: 7.2pt;
        color: #555555;
        border-bottom: 0.5pt solid #bdbdbd;
        padding-bottom: 4pt;
        margin-bottom: 6pt;
      }}
      @bottom-left {{
        content: "Evidence-Anchored Assessment · Observed 2026-12-14";
        font-family: "Segoe UI", Arial, sans-serif;
        font-size: 7.2pt;
        color: #555555;
        border-top: 0.5pt solid #bdbdbd;
        padding-top: 4pt;
      }}
      @bottom-right {{
        content: "Page " counter(page) " of " counter(pages);
        font-family: "Segoe UI", Arial, sans-serif;
        font-size: 7.2pt;
        font-weight: 600;
        color: #111111;
        border-top: 0.5pt solid #bdbdbd;
        padding-top: 4pt;
      }}
    }}

    @page :first {{
      @top-left {{ content: none; border: none; }}
      @top-right {{ content: none; border: none; }}
    }}

    * {{
      box-sizing: border-box;
    }}

    body {{
      margin: 0;
      padding: 0;
      font-family: "Georgia", "Cambria", "Times New Roman", serif;
      font-size: 9.8pt;
      line-height: 1.5;
      color: #111111;
      background: #ffffff;
    }}

    .report-banner {{
      background: #ffffff;
      color: #111111;
      padding: 2pt 0 11pt 0;
      border-top: 2pt solid #111111;
      border-bottom: 1pt solid #111111;
      margin-bottom: 14pt;
      break-inside: avoid;
    }}

    .report-kicker {{
      font-family: "Segoe UI", Arial, sans-serif;
      font-size: 7.5pt;
      font-weight: 600;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: #444444;
      margin: 8pt 0 5pt 0;
    }}

    .report-title {{
      font-family: "Georgia", "Cambria", "Times New Roman", serif;
      font-size: 17pt;
      font-weight: 700;
      line-height: 1.22;
      color: #000000;
      margin: 0 0 5pt 0;
    }}

    .report-subtitle {{
      font-family: "Georgia", "Cambria", "Times New Roman", serif;
      font-size: 9.2pt;
      font-style: italic;
      color: #333333;
      margin: 0;
    }}

    h1, h2, h3 {{
      font-family: "Georgia", "Cambria", "Times New Roman", serif;
      color: #000000;
      break-after: avoid;
      page-break-after: avoid;
    }}

    h2 {{
      font-size: 11.4pt;
      font-weight: 700;
      margin: 14pt 0 6pt 0;
      padding-bottom: 3pt;
      border-bottom: 0.75pt solid #888888;
      letter-spacing: 0;
    }}

    h3 {{
      font-size: 10pt;
      font-weight: 700;
      margin: 10pt 0 4pt 0;
      color: #111111;
    }}

    p {{
      margin: 0 0 6.5pt 0;
      text-align: left;
      orphans: 3;
      widows: 3;
    }}

    p.lead-in {{
      break-after: avoid;
      page-break-after: avoid;
    }}

    ul, ol {{
      margin: 0 0 8pt 0;
      padding-left: 17pt;
    }}

    li {{
      margin-bottom: 3.5pt;
      break-inside: avoid;
    }}

    li > ul, li > ol {{
      margin-top: 3pt;
      margin-bottom: 2pt;
    }}

    strong {{
      color: #000000;
      font-weight: 700;
    }}

    code {{
      font-family: "Consolas", "Courier New", monospace;
      font-size: 8.6pt;
      background: transparent;
      color: #111111;
      padding: 0;
      border: none;
      overflow-wrap: anywhere;
    }}

    td code {{
      overflow-wrap: normal;
      white-space: nowrap;
    }}

    a {{
      color: #111111;
      text-decoration: underline;
      text-decoration-color: #777777;
      text-underline-offset: 2pt;
    }}

    blockquote {{
      margin: 8pt 0;
      padding: 6pt 10pt;
      background: #fafafa;
      border-left: 2pt solid #444444;
      color: #222222;
      break-inside: avoid;
    }}

    blockquote p {{
      margin: 0;
    }}

    hr.section-rule {{
      display: none;
    }}

    table {{
      width: 100%;
      border-collapse: collapse;
      margin: 7pt 0 11pt 0;
      font-family: "Segoe UI", Arial, sans-serif;
      font-size: 8.6pt;
      line-height: 1.42;
      border-top: 1.2pt solid #111111;
      border-bottom: 1.2pt solid #111111;
      break-inside: avoid;
    }}

    thead {{
      display: table-header-group;
    }}

    tr {{
      break-inside: avoid;
    }}

    th {{
      background: #f3f3f3;
      color: #000000;
      font-weight: 600;
      text-align: left;
      padding: 5.5pt 7pt;
      border-bottom: 0.8pt solid #111111;
      border-left: none;
      border-right: none;
    }}

    td {{
      padding: 5pt 7pt;
      border-bottom: 0.5pt solid #d9d9d9;
      border-left: none;
      border-right: none;
      vertical-align: top;
      color: #111111;
    }}

    tbody tr:last-child td {{
      border-bottom: none;
    }}
  </style>
</head>
<body>
  <header class="report-banner">
    <p class="report-kicker">{escaped_kicker}</p>
    <h1 class="report-title">{escaped_title}</h1>
    <p class="report-subtitle">{escaped_subtitle}</p>
  </header>
  <main>
    {body_html}
  </main>
</body>
</html>
"""


def build_pdf(
    input_path: Path = DEFAULT_INPUT_MD,
    output_path: Path = DEFAULT_OUTPUT_PDF,
    chrome_path: Path = DEFAULT_CHROME_PATH,
    header_title: str = DEFAULT_HEADER_TITLE,
    kicker: str = DEFAULT_KICKER,
    subtitle: str = DEFAULT_SUBTITLE,
) -> Path:
    """Render Markdown audit report to an A4 PDF using headless Chrome."""
    input_resolved = Path(input_path)
    output_resolved = Path(output_path)
    chrome_resolved = Path(chrome_path)

    if not input_resolved.is_file():
        raise FileNotFoundError(f"Input Markdown file not found: {input_resolved}")
    if not chrome_resolved.is_file():
        raise FileNotFoundError(f"Chrome executable not found: {chrome_resolved}")

    md_text = input_resolved.read_text(encoding="utf-8")
    html_doc = build_html_document(
        md_text,
        header_title=header_title,
        kicker=kicker,
        subtitle=subtitle,
    )
    output_resolved.parent.mkdir(parents=True, exist_ok=True)

    with tempfile.NamedTemporaryFile(
        mode="w",
        suffix=".html",
        encoding="utf-8",
        delete=False,
    ) as tmp_html:
        tmp_html.write(html_doc)
        tmp_html_path = Path(tmp_html.name)

    try:
        cmd = [
            str(chrome_resolved),
            "--headless=new",
            "--disable-gpu",
            "--no-pdf-header-footer",
            "--allow-file-access-from-files",
            f"--print-to-pdf={output_resolved.resolve()}",
            tmp_html_path.resolve().as_uri(),
        ]
        proc = subprocess.run(cmd, capture_output=True, text=True, check=False)
        if proc.returncode != 0 or not output_resolved.is_file():
            raise RuntimeError(
                f"Chrome PDF export failed (exit {proc.returncode}): {proc.stderr.strip()}"
            )
    finally:
        if tmp_html_path.exists():
            os.unlink(tmp_html_path)

    return output_resolved


def main(argv: list[str] | None = None) -> int:
    """CLI entry point for deterministic audit PDF generation."""
    parser = argparse.ArgumentParser(description="Build formal VectorAssured audit PDF.")
    parser.add_argument("--input", type=Path, default=DEFAULT_INPUT_MD)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT_PDF)
    parser.add_argument("--chrome", type=Path, default=DEFAULT_CHROME_PATH)
    parser.add_argument("--header", type=str, default=DEFAULT_HEADER_TITLE)
    parser.add_argument("--kicker", type=str, default=DEFAULT_KICKER)
    parser.add_argument("--subtitle", type=str, default=DEFAULT_SUBTITLE)
    args = parser.parse_args(argv)

    try:
        out = build_pdf(
            args.input,
            args.output,
            args.chrome,
            header_title=args.header,
            kicker=args.kicker,
            subtitle=args.subtitle,
        )
    except (FileNotFoundError, RuntimeError) as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1

    print(f"PDF generated: {out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
