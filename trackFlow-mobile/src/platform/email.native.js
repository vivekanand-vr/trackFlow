// Opening a draft in a mail app. On Android the resume can be attached straight away.
import { Linking } from 'react-native';
import { gmailUrl } from '../utils/mailLinks';
import { composeEmail } from './files';

export const canAttach = true;

// app: 'gmail' | 'mail'. Resolves to { opened, attached }.
export const openDraft = async ({ app, attachment, ...email }) => {
  const opened = await composeEmail({ ...email, attachment, packageName: app === 'gmail' ? 'com.google.android.gm' : null });
  if (opened) return { opened, attached: Boolean(attachment) };
  if (app !== 'gmail') return { opened: false, attached: false };
  // No Gmail app: use the website, which can't be given a file.
  await Linking.openURL(gmailUrl(email));
  return { opened: true, attached: false };
};
