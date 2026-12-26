import { Linking } from 'react-native';

// Resolves to whether something opened. Only web, mail and phone links are followed, because
// links can come from imported files.
export const openLink = async (url) => {
  if (!/^(https?|mailto|tel):/i.test(url || '')) return false;
  try {
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
};
