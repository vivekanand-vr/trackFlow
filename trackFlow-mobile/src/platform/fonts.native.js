// Inter is built into the app by the expo-font plugin in app.json; only the icons need loading.
import { useFonts } from 'expo-font';
import { ICON_FONTS } from '../ui/Icon';

export const useAppFonts = () => {
  const [loaded, error] = useFonts(ICON_FONTS);
  return loaded || Boolean(error);
};
