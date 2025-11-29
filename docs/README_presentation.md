# Generate Presentation and Report

This repository includes `docs/presentation.md` (slide content in Markdown) and `docs/report.md` (detailed report). You can convert them to PPTX/PDF using Pandoc.

## Install Pandoc

- On Windows: https://pandoc.org/installing.html

## Convert presentation.md -> presentation.pptx

Open PowerShell in the repo root and run:

```powershell
# Generate PPTX
pandoc docs/presentation.md -t pptx -o docs/presentation.pptx --slide-level=1

# Or generate PDF
pandoc docs/presentation.md -o docs/presentation.pdf --pdf-engine=wkhtmltopdf
```

## Convert report.md -> report.pdf

```powershell
pandoc docs/report.md -o docs/report.pdf
```

Notes:
- For PDF generation you may need a PDF engine (wkhtmltopdf, wkhtmltopdf, or LaTeX).
- The generated PPTX will be editable in PowerPoint and you can copy speaker notes into the notes pane.
