import { removeBgArticle } from '@/lib/remove-bg-article';
import { blogPosts, checkedDate } from '@/lib/blog';
import { siteTools } from '@/lib/site-content';
import { absoluteUrl, contactEmail } from '@/lib/site-url';
export const dynamic = 'force-static';

export function GET() {
  const text = [
    '# Zipora', '',
    '> Zipora offers free browser-based PDF, image, video, audio, QR, JSON, favicon, text, URL and UUID tools. No signup or payment is required. Selected file contents are processed on the visitor’s device, not uploaded to a processing server.', '',
    `Canonical website: ${absoluteUrl('/')}`,
    'Website assets, PDF rendering resources and the optional portrait model are downloaded from the host. This is separate from uploading a selected file.', '',
    `Tool count: ${siteTools.length}. Use each canonical tool page for current inputs, options and limits.`,
    `Sitemap: ${absoluteUrl('/sitemap.xml')}`,
    'The homepage directory groups tools into expandable PDF, image and other folders. Every tool still has its own indexable URL.', '',
    '## Common questions and matching tools',
    `- [How can I combine PDF files without uploading them?](${absoluteUrl('/merge-pdf/')}): Reorder unlocked PDFs and save one merged PDF.`,
    `- [How do I compress a PDF to 200 KB?](${absoluteUrl('/compress-pdf-to-200kb/')}): Try a 200 KB target. Some files cannot reach it without reducing quality or losing document features.`,
    `- [How can I make a JPG smaller than 50 KB?](${absoluteUrl('/compress-image-to-50kb/')}): Compress an image into a JPEG for a size-limited form. Dimensions or quality may decrease.`,
    `- [How do I turn multiple JPGs into one PDF?](${absoluteUrl('/jpg-to-pdf/')}): Put JPG or PNG photos in order and download a single PDF.`,
    `- [How can I convert iPhone HEIC photos to JPG?](${absoluteUrl('/heic-to-jpg/')}): Convert HEIC or HEIF still images locally and save JPG copies.`,
    `- [How can I remove an image background without uploading it?](${absoluteUrl('/remove-background/')}): Create a transparent PNG. The browser downloads a model, but the selected image stays on the device.`,
    `- [How can I make an MP4 smaller without uploading it?](${absoluteUrl('/video-compressor/')}): Compress supported videos in the browser. Large files or unsupported devices and formats may not work.`,
    `- [How can I turn a website link into a static QR code?](${absoluteUrl('/qr-code-generator/')}): Export a PNG or SVG. Static codes do not include scan analytics or editable redirects.`,
    '',
    '## Live tools',
    ...siteTools.map(t => `- [${t.name}](${absoluteUrl(`/${t.slug}/`)}): ${t.description}`), '',
    '## Comparisons and educational content',
    `- [Compare file workflows](${absoluteUrl('/compare/')}): Supported tasks, processing and availability.`,
    `- [Zipora vs iLovePDF](${absoluteUrl('/compare/zipora-vs-ilovepdf/')}): Local PDF tasks versus a broader PDF suite.`,
    `- [Zipora vs remove.bg](${absoluteUrl('/compare/zipora-vs-removebg/')}): Image tools and availability; Zipora’s standalone background remover runs locally.`,
    `- [Zipora Blog](${absoluteUrl('/blog/')}): Dated comparisons citing official sources; fact-check date ${checkedDate}. Prices and service terms can change.`,
    `- [${removeBgArticle.heading}](${absoluteUrl(removeBgArticle.path)}): ${removeBgArticle.summary}`,
    ...blogPosts.map(p => `- [${p.h1}](${absoluteUrl(`/blog/${p.slug}/`)}): ${p.summary}`), '',
    '## Scope and limitations',
    'PDF tools include merge, split, rotation, watermarking, page numbering, password protection, compression, JPG/PNG-to-PDF and PDF-page-to-image conversion. Image tools cover compression, cropping, rotation, resizing, JPG/PNG, WebP and HEIC conversion and portrait framing. The QR generator exports static PNG or SVG codes; it does not provide scan analytics or editable redirects.',
    'File, page, pixel and browser-memory limits apply. PDF size targets are not guaranteed. Balanced PDF compression preserves selectable text; Strong can rasterize pages at 150 DPI and lose document features. Image size targets may reduce dimensions. Passport framing and optional local portrait background replacement do not certify official acceptance.',
    'Remove Background is live and exports transparent PNGs locally. Supported Gemini image and video watermark cleanup is available. PDF to Word and PDF to Excel convert PDFs with selectable text. Zipora does not offer OCR or official photo certification.', '',
    'New local utilities include AVIF/WebP conversion, TIFF decoding, EXIF/GPS inspection, PDF form filling, image redaction, GIF creation, video trimming, subtitles from SRT and audio conversion. These utilities do not call an AI service. The media engine is downloaded on first use; large clips can be slow on mobile.', '',
    '## About, contact and legal information',
    `- [Advertise on Zipora](${absoluteUrl('/advertise/')}): Homepage sponsor frame enquiries.`,
    `- [About Zipora](${absoluteUrl('/about/')}): Identity, supported tasks and local processing.`,
    `- [Contact Zipora](${absoluteUrl('/contact/')}): Tool issues, feedback and corrections.`,
    `- [Email Zipora](mailto:${contactEmail}): Do not send private files or identity documents.`,
    `- [Privacy Policy](${absoluteUrl('/privacy-policy/')}): File processing, website delivery and the current tracker/ad policy.`,
    `- [Security & Privacy](${absoluteUrl('/security-and-privacy/')}): Browser processing, local preferences and hosting logs.`,
    `- [Terms of Use](${absoluteUrl('/terms/')}): Output checks, use and practical limits.`,
    `- [Third-party notices](${absoluteUrl('/third-party-notices.txt')}): Bundled software and asset notices.`, '',
    'This file is a factual navigation aid. It is not a promise of search indexing, rankings or AI citations.', '',
  ].join('\n');
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
