import type { Metadata } from 'next';
import { absoluteUrl, contactEmail } from './site-url';

export const siteDescription = 'Free browser-based PDF, image and QR tools. Merge, split, compress, resize and convert files without signup or file uploads.';
export const organizationId = absoluteUrl('/#organization');
export const websiteId = absoluteUrl('/#website');
export const socialImage = { url: absoluteUrl('/zipora-social-2026-11.png'), width: 1735, height: 906, alt: 'Zipora — Every file tool you need. 132 free tools for PDFs, images and videos. Files stay on your device.' };

export function pageMetadata(path: string, title: string, description: string, article?: { publishedTime: string; modifiedTime: string }): Metadata {
  const url = absoluteUrl(path);
  return {
    title, description, alternates: { canonical: url },
    openGraph: { title, description, url, siteName: 'Zipora', locale: 'en_US', images: [socialImage], ...(article ? { type: 'article' as const, ...article } : { type: 'website' as const }) },
    twitter: { card: 'summary_large_image', title, description, images: [{ url: socialImage.url, alt: socialImage.alt }] },
  };
}

export function siteSchema() {
  return { '@context': 'https://schema.org', '@graph': [
    { '@type': 'Organization', '@id': organizationId, name: 'Zipora', url: absoluteUrl('/'), description: siteDescription, logo: { '@type': 'ImageObject', url: absoluteUrl('/logo.png') }, email: contactEmail },
    { '@type': 'WebSite', '@id': websiteId, name: 'Zipora', url: absoluteUrl('/'), description: siteDescription, inLanguage: 'en', publisher: { '@id': organizationId } },
  ] };
}

export function webPageSchema(path: string, name: string, description: string, type = 'WebPage') {
  return { '@type': type, '@id': absoluteUrl(`${path}#webpage`), url: absoluteUrl(path), name, description, inLanguage: 'en', isPartOf: { '@id': websiteId }, publisher: { '@id': organizationId } };
}

export function breadcrumbSchema(items: { name: string; path: string }[]) {
  return { '@type': 'BreadcrumbList', itemListElement: items.map(({ name, path }, i) => ({ '@type': 'ListItem', position: i + 1, name, item: absoluteUrl(path) })) };
}

export function faqSchema(path: string, faqs: { question: string; answer: string }[]) {
  return {
    '@type': 'FAQPage', '@id': absoluteUrl(`${path}#faq`),
    mainEntity: faqs.map(({ question, answer }) => ({
      '@type': 'Question', name: question,
      acceptedAnswer: { '@type': 'Answer', text: answer },
    })),
  };
}

export function howToSchema(path: string, name: string, steps: [string, string][]) {
  return {
    '@type': 'HowTo', '@id': absoluteUrl(`${path}#how-it-works`), name,
    step: steps.map(([name, text]) => ({ '@type': 'HowToStep', name, text })),
  };
}
