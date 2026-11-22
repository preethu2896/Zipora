# Zipora tool expansion — 22 November 2026

## Scope
Reviewed the public ihateimg.cv catalog with REA browser network and DOM captures. Added 90 client-side, deterministic tools to the existing 42-tool catalog (132 total). Existing AI-based tools remain unchanged; none of the new tools calls an AI service. No production deployment or checkout changes were made.

REA DOM evidence: ev_cc4f36b44f0723c097fc9c9bdae96747f1d26cb7bc27767882c63fb197928454. DOM SHA-256: df542bb238d502bfeaad4234798ebee2c288168a18d1e541d3256771d90aeda0.
Reference: https://www.ihateimg.cv/

## Deliberate limits
- OCR and AI subject detection were excluded. Blur/redaction uses a user-selected rectangle.
- Add Text to PDF adds overlays; it does not edit arbitrary existing text. Rewrite PDF resaves readable documents; it cannot promise to repair corrupt input.
- PDF slides and image exports are rasterized; source text and form interactivity do not survive those conversions. Crop boxes hide content; Redact PDF rasterizes to remove the source text layer.
- Sign PDF places a visual signature, not a cryptographic certificate. Handwriting uses local fonts. Fingerprint/impression resizing only works with the user's uploaded scan.
- Media inputs are limited to 100 MB combined and five-minute clips, with tighter limits for buffered effects. Conversions run locally and can be slow on phones. Compression is not guaranteed to reduce every file.
- TIFF conversion uses the first image in a multi-page TIFF. Print presets require the user to check official requirements.

## Loading changes
- Navigation imports a compact catalog rather than full SEO/FAQ/how-to documents.
- Disabled automatic prefetch for the large home directory/footer collections.
- PDF, AVIF, PowerPoint and FFmpeg processing runtimes load on demand. Browser checks confirm no WASM/bin/PowerPoint runtime request on initial Video Converter load.
- Navbar logo: 168,554 → 1,276 bytes. Wordmark: 224,251 → 2,846 bytes. Original high-resolution assets remain available.
- Static asset cache headers added. FFmpeg WASM is split into four files below Cloudflare Pages' per-file limit.
These are verified asset/code changes, not a claimed production Lighthouse score or measured percentage speedup.

## New tools

### Image

- HEIC to PNG — `/heic-to-png/`
- Image to WebP — `/image-to-webp/`
- Image to AVIF — `/image-to-avif/`
- AVIF to JPG — `/avif-to-jpg/`
- Image to Base64 — `/image-to-base64/`
- BMP & TIFF Converter — `/bmp-tiff-converter/`
- Compress JPG — `/compress-jpg/`
- Compress PNG — `/compress-png/`
- Compress WebP — `/compress-webp/`
- Compress to Target KB — `/compress-to-exact-kb/`
- Image Size Checker — `/image-size-checker/`
- Bulk Crop — `/bulk-crop/`
- Social Media Resizer — `/social-media-resizer/`
- Resize to cm or mm — `/resize-to-cm-mm/`
- Circle Crop — `/circle-crop/`
- Add Border — `/add-border/`
- Photo Collage — `/photo-collage/`
- EXIF Viewer — `/exif-viewer/`
- Remove Image Metadata — `/remove-metadata/`
- Photo GPS Extractor — `/photo-gps-extractor/`
- Blur Image Region — `/blur-face/`
- Redact Image — `/redact-image/`
- Add Image Watermark — `/add-watermark/`
- Bulk Watermark — `/bulk-watermark/`
- App Icon Generator — `/app-icon-generator/`
- OG Image Generator — `/og-image-generator/`
- Colour Palette Extractor — `/colour-palette-extractor/`
- Colour Picker — `/colour-picker/`
- SVG Optimiser — `/svg-optimiser/`
- Sprite Sheet Generator — `/sprite-sheet-generator/`
- Placeholder Generator — `/placeholder-generator/`
- Meme Generator — `/meme-generator/`
- Screenshot Beautifier — `/screenshot-beautifier/`
- Text on Image — `/text-on-image/`
- Photo Filters — `/photo-filters/`
- Photo & Signature Joiner — `/photo-signature-joiner/`
- Signature Resizer — `/signature-resizer/`
- Exam Photo Resizer — `/exam-photo-resizer/`
- Portal Photo Presets — `/portal-presets/`
- Thumb Impression Preparer — `/thumb-impression-maker/`
- Passport Photo Sheet — `/passport-photo-sheet/`

### Pdf

- Scan to PDF — `/scan-to-pdf/`
- PDF to Long Image — `/pdf-to-long-image/`
- PDF to PowerPoint — `/pdf-to-powerpoint/`
- Extract Images from PDF — `/extract-images-from-pdf/`
- Extract Text from PDF — `/extract-text-from-pdf/`
- Alternate & Mix PDF — `/alternate-mix-pdf/`
- Organize PDF Pages — `/organize-pdf/`
- Crop & Resize PDF — `/crop-resize-pdf/`
- Pages per Sheet — `/pages-per-sheet/`
- Remove Blank PDF Pages — `/remove-blank-pages/`
- Invert PDF Colors — `/invert-pdf-colors/`
- Grayscale PDF — `/grayscale-pdf/`
- Edit PDF Metadata — `/edit-pdf-metadata/`
- Redact PDF — `/redact-pdf/`
- Add Text to PDF — `/edit-pdf/`
- Fill PDF Form — `/fill-pdf-form/`
- Make PDF Fillable — `/make-pdf-fillable/`
- Flatten PDF — `/flatten-pdf/`
- Rewrite PDF — `/repair-pdf/`
- Compare PDFs — `/compare-pdf/`
- Text to Handwriting — `/text-to-handwriting/`
- Sign PDF — `/sign-pdf/`
- PDF Headers & Footers — `/headers-footers/`

### Media

- GIF Maker — `/gif-maker/`
- GIF to Frames — `/gif-to-frames/`
- Compress GIF — `/compress-gif/`
- Resize GIF — `/resize-gif/`
- Video Converter — `/video-converter/`
- Video to JPG — `/video-to-jpg/`
- Video to MP3 — `/video-to-mp3/`
- Trim Video — `/trim-video/`
- Split Screen Video — `/split-screen-video/`
- Add Subtitles to Video — `/add-subtitles-to-video/`
- Reverse Video — `/reverse-video/`
- Watermark Video — `/watermark-video/`
- Add Music to Video — `/add-music-to-video/`
- Crop Video — `/crop-video/`
- Change Video Speed — `/change-video-speed/`
- Mute Video — `/mute-video/`
- Rotate Video — `/rotate-video/`
- Merge Videos — `/merge-videos/`
- Resize Video — `/resize-video/`
- Blur Video Region — `/blur-video/`
- Video to GIF — `/video-to-gif/`
- GIF to MP4 — `/gif-to-mp4/`
- Audio to MP4 — `/mp3-to-mp4/`
- Audio Converter — `/audio-converter/`
- Cut Audio — `/cut-audio/`
- Change Audio Volume — `/change-volume/`

## Validation
- Production static build passed, including Next.js TypeScript validation and 163 generated routes.
- 26 unit tests passed, including catalog uniqueness/navigation parity, page-order parsing and replacement of PNG DPI metadata.
- All 90 new tool cases passed browser checks for usable output/downloads or the expected missing-GPS error. Tests inspect PDF contents/forms, AVIF signatures and ZIP/PPTX structure where applicable.
- The combined 97-case run passed 96 checks. Its one failure was an existing two-column tablet assertion, while the current stylesheet intentionally uses three. Updated that assertion to the current design.
- The final targeted run passed all 5 cases: actual self-hosted FFmpeg probe/MP4 output, PDF fill with a blank dropdown, mobile redaction/download, every new route at phone width plus representative desktop/mobile screenshots, and the full existing mobile navigation/public-page regression.
- Final layout review restored standard page gutters on the new workbench. Repeated result URLs are released to avoid accumulating old downloads in memory.
- Largest static asset: 23,678,474 bytes; all 1,211 exported files remain below 25 MiB. Processing engines are not part of the initial page download.
- Build retains the pre-existing MediaPipe dynamic-dependency warning from the existing background-removal tool.

Initial expansion audit completed locally. Existing sponsor booking configuration and checkout behavior were not changed.

## Release preparation
The homepage tool directory uses three collapsed native folders, with all tool links retained in server-rendered HTML. Searching opens matching folders. No individual tool title, description, canonical URL or structured data was changed by the folder update.

Shared discovery updates include a homepage ItemList with all tools, explicit AI-search crawler rules, an expanded factual llms.txt and sitemap coverage. Removed artificial build-time last-modified values from sitemap entries. These changes support discovery; indexing, rankings and AI citations are not guaranteed.

## Production verification
Commit 8e0e311 deployed successfully through GitHub Actions run 45022112121. Its install/test, build, sponsor configuration, Cloudflare Pages deployment and public sponsor-page checks all passed.

Live checks passed for collapsed/searchable folders at desktop and phone widths, public-page SEO and structured data, all 12 blog/article pages, new tool screens, and an actual Image Size Checker download. The sponsor form returned HTTP 201 and opened Dodo's real checkout session for Zipora Sponsor Frame. Dodo localized to INR; selecting USD showed a total of $30.00. No payment details were entered and no payment was submitted. Unpaid smoke-test holds expire automatically after 30 minutes; no paid sponsor was published or emailed by this check.

Smoke tests handle counted form labels, Dodo's buy-to-session redirect and localized checkout currency. An existing unpaid session can be reused via ZIPORA_EXISTING_CHECKOUT_URL to avoid further holds. The production smoke test requires explicit ZIPORA_LIVE_SMOKE=1 opt-in.
