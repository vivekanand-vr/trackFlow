// Opening a draft in a mail app. On the web: mailto: and Gmail links, which can't carry a file,
// so the attachment downloads alongside for the user to add.
import { gmailUrl, mailtoUrl } from '../utils/mailLinks';
import { download } from './files';

export const canAttach = false;

// app: 'gmail' | 'mail'. Resolves to { opened, attached }.
export const openDraft = async ({ app, attachment, ...email }) => {
  if (attachment) await download(attachment);
  if (app === 'gmail') window.open(gmailUrl(email), '_blank', 'noopener');
  else window.location.href = mailtoUrl(email);
  return { opened: true, attached: false };
};
