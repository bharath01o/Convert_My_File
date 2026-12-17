CONVERTLY ULTRA — STATIC WEBSITE
=================================

PROJECT FILES
- index.html — complete page structure
- style.css — responsive styling, dark/light theme
- script.js — conversion logic
- README.txt — this guide

DEPLOYMENT
1. Extract this ZIP.
2. Keep index.html, style.css and script.js in the same directory.
3. Upload all three files to the root of your GitHub repository.
4. In GitHub: Settings → Pages → Deploy from a branch → select your branch and /(root).
5. Open the published HTTPS URL. A static web server is required because script.js uses JavaScript modules.

QUALITY DEFAULT
- Image quality starts at 96%.
- PNG is lossless where the browser supports decoding/encoding.
- JPEG/WebP/AVIF quality controls are passed to the browser encoder. Browser support varies.
- Resize is optional and disabled by default.
- Audio/video presets prefer high-quality settings (e.g. MP3 q=0, WAV 24-bit, FLAC, MP4 CRF 18, WebM VP9 CRF 24).
- Re-encoding lossy source files cannot restore detail that was already lost.

SUPPORTED CONVERSIONS (BEST-EFFORT)
Images:
- Image → PNG, JPEG, WebP, AVIF where supported by browser canvas.
- Transparency is preserved in PNG/WebP/AVIF where supported; JPEG is flattened onto white.
- Animated GIF is decoded as a still frame by the browser Image API. It does not preserve animation.
- TIFF and some uncommon formats may not decode in the browser.

Documents:
- TXT → PDF and DOCX.
- DOCX → TXT or PDF (text extraction; formatting, images, tables and layout are not faithfully preserved).
- PDF → TXT (selectable text only; scanned pages need OCR).
- PDF → DOCX (text extraction followed by DOCX creation; layout and embedded elements are not preserved).
- CSV → XLSX; XLSX → CSV or TXT (first sheet for CSV).
- Not a full Office suite. PPTX, XLS, ODS, EPUB and archive formats are not implemented.

Audio/video:
- FFmpeg WebAssembly attempts audio/video conversion to MP3, WAV, FLAC, AAC, M4A, OGG, MP4 and WEBM.
- Exact codec availability depends on the FFmpeg core build, browser and source file.
- This package uses the single-thread FFmpeg core for wider browser compatibility; conversions can be slow.
- MP4/MOV/MKV/AVI input decoding depends on codecs compiled into the core.
- Not all codecs/containers are supported by this browser build.

IMPORTANT LIMITATIONS
A static HTML/CSS/JS website cannot guarantee professional-grade conversion of every format or perfect document layout reconstruction. That requires large specialized engines, OCR models, fonts and/or server-side software such as LibreOffice, Ghostscript or commercial conversion services. This static project implements real browser-side conversions where available and reports unsupported operations instead of pretending they succeeded.

PERFORMANCE AND PRIVACY
- Media conversion downloads FFmpeg WebAssembly from a CDN on first use (large download; internet required).
- PDF, DOCX and spreadsheet libraries load on demand from public CDNs.
- Large files can exhaust phone memory or take a long time. Start with smaller test files.
- The selected file contents are processed in browser memory and are not sent to a Convertly backend by this code.
- Browser/CDN requests are still made to fetch libraries. For production, pin and self-host audited dependencies.
- Conversion history stores file names, formats, byte sizes and timestamps in localStorage only. It does not store file contents.
- Browser may keep downloaded outputs in the device's Downloads folder.

PRODUCTION CHECKLIST
- Self-host pinned dependency versions and FFmpeg assets.
- Add file-size and duration limits, cancellation, and robust cleanup.
- Test on the actual Android/iOS browsers you intend to support.
- Add a server or dedicated conversion engine for full-fidelity PDF/Office conversion, OCR, broad codec support and large files.


UPDATED CONVERSION FILTERING
----------------------------
The output selector now filters choices against the selected input file(s).
When multiple files are selected, only formats supported by every selected
file are offered. Unsupported combinations are hidden instead of failing
after the conversion starts.

Document conversion matrix:
- TXT -> PDF, DOCX
- DOCX -> TXT, PDF (text extraction; complex formatting is not preserved)
- PDF -> TXT, DOCX (text extraction; scanned PDFs need OCR and are not supported)
- CSV -> XLSX, TXT
- XLSX -> CSV, TXT
- Same-format selections are copied unchanged.

Image output: PNG, JPEG and WebP; AVIF is shown only when the browser reports
AVIF canvas encoding support. Animated images are converted as a still frame.

Audio/video conversion uses FFmpeg WebAssembly. Available codecs vary by the
loaded core build and source streams. A missing audio stream or unavailable
encoder can still cause a clear per-file conversion error.
