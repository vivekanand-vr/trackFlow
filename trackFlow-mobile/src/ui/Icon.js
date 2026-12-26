import Feather from '@expo/vector-icons/Feather';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useTheme } from './theme';

export const ICON_FONTS = { ...Feather.font, ...MaterialCommunityIcons.font };

// Feather by default; names starting with "mci:" come from Material Community Icons (brands and stages).
const Icon = ({ name, size = 18, color, style }) => {
  const { c } = useTheme();
  const isMci = name.startsWith('mci:');
  const Set = isMci ? MaterialCommunityIcons : Feather;
  return (
    <Set
      name={isMci ? name.slice(4) : name}
      size={isMci ? size + 2 : size}
      color={color || c.ink}
      style={style}
      accessibilityElementsHidden
      importantForAccessibility="no"
    />
  );
};

export default Icon;
