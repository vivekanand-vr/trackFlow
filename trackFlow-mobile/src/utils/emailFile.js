import { randomUUID } from '../platform/random';
import { bytesToBase64 } from './base64';

// Builds an .eml file: a complete email with its attachment, for mail apps that can't be opened directly.
// "X-Unsent: 1" asks the mail app to open it as a draft instead of a received message.

const CRLF = '\r\n';

const toBase64 = (text) => bytesToBase64(new TextEncoder().encode(text));

const wrap = (base64) => base64.match(/.{1,76}/g)?.join(CRLF) || '';

// Line breaks would end the header early.
const oneLine = (text) => text.replace(/[\r\n]+/g, ' ').trim();

// Non-ASCII headers are sent as base64 "encoded words" of at most 75 characters each.
const encodeHeader = (text) => {
  const value = oneLine(text);
  if (/^[\x20-\x7e]*$/.test(value)) return value;
  const words = [''];
  Array.from(value).forEach(char => {
    const last = words.length - 1;
    if (toBase64(words[last] + char).length > 60) words.push(char);
    else words[last] += char;
  });
  return words.map(word => `=?UTF-8?B?${toBase64(word)}?=`).join(`${CRLF} `);
};

// A plain name for older mail apps, and the exact name for the rest (RFC 2231).
const encodeFilename = (name) => {
  const plain = oneLine(name).replace(/[^\x20-\x7e]|["\\]/g, '_');
  const exact = encodeURIComponent(oneLine(name)).replace(/['()*]/g, c => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  return `filename="${plain}";${CRLF} filename*=UTF-8''${exact}`;
};

// attachment: { name, type, base64 }. Returns the file's text, which is all ASCII.
export const buildEmailFile = ({ to, subject, body, attachment }) => {
  const boundary = `trackflow-${randomUUID()}`;
  const lines = [
    ...(to ? [`To: ${oneLine(to)}`] : []),
    `Subject: ${encodeHeader(subject)}`,
    'X-Unsent: 1',
    'MIME-Version: 1.0',
    `Content-Type: multipart/mixed; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    wrap(toBase64(body.replace(/\r?\n/g, CRLF))),
    `--${boundary}`,
    `Content-Type: ${attachment.type}`,
    'Content-Transfer-Encoding: base64',
    `Content-Disposition: attachment; ${encodeFilename(attachment.name)}`,
    '',
    wrap(attachment.base64),
    `--${boundary}--`,
    '',
  ];
  return lines.join(CRLF);
};
