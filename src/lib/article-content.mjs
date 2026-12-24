import sanitizeHtml from 'sanitize-html';
import { decodeHTML } from 'entities';

const richTags = /<\/?(?:p|div|h[1-6]|br|strong|b|em|i|u|s|ul|ol|li|blockquote|pre|code|a|img|hr|script|style|iframe)\b[^>]*>/i;
const escapeHtml = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function articleHtml(value = '') {
  const text = String(value ?? '');
  const html = richTags.test(text) ? text : text.split(/\n\s*\n/).map(part => `<p>${escapeHtml(part).replace(/\n/g, '<br>')}</p>`).join('');
  return sanitizeHtml(html, {
    allowedTags: ['p', 'h2', 'h3', 'strong', 'b', 'em', 'i', 'u', 's', 'ul', 'ol', 'li', 'blockquote', 'pre', 'code', 'br', 'hr', 'a', 'img'],
    allowedAttributes: { a: ['href', 'target', 'rel'], img: ['src', 'alt', 'title'], ol: ['start'] },
    allowedSchemes: ['https', 'http', 'mailto'],
    allowedSchemesByTag: { img: ['https', 'http'] },
    allowProtocolRelative: false,
    transformTags: { a: sanitizeHtml.simpleTransform('a', { target: '_blank', rel: 'noopener noreferrer' }) },
  });
}

export function articleText(value = '') {
  const html = articleHtml(value).replace(/<br\s*\/?\s*>|<\/(?:p|h2|h3|li|blockquote|pre)>/g, '\n');
  return decodeHTML(sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} })).replace(/\n{3,}/g, '\n\n').trim();
}

export function articleHasContent(value = '') {
  return articleText(value).length > 0 || /<img\b[^>]*\bsrc=/.test(articleHtml(value));
}