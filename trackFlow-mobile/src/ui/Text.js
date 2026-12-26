import { Text as NativeText } from 'react-native';
import { useTheme } from './theme';

const FAMILIES = { 400: 'Inter_400Regular', 500: 'Inter_500Medium', 600: 'Inter_600SemiBold', 700: 'Inter_700Bold' };

const VARIANTS = {
  display: { fontSize: 40, lineHeight: 46, letterSpacing: -1.4, weight: 700 },
  title: { fontSize: 22, lineHeight: 28, letterSpacing: -0.5, weight: 700 },
  heading: { fontSize: 16, lineHeight: 22, letterSpacing: -0.2, weight: 600 },
  body: { fontSize: 15, lineHeight: 22, letterSpacing: -0.1, weight: 400 },
  small: { fontSize: 13, lineHeight: 18, weight: 400 },
  caption: { fontSize: 12, lineHeight: 16, weight: 400 },
};

// weight: 400–700. Nested inside another Text, `inherit` keeps the outer size.
const Text = ({ variant = 'body', weight, color, tabular, inherit, style, ...props }) => {
  const { c } = useTheme();
  const { weight: defaultWeight, ...type } = VARIANTS[variant];
  return (
    <NativeText
      {...props}
      style={[
        !inherit && type,
        { fontFamily: FAMILIES[weight || defaultWeight], color: color || c.ink },
        tabular && { fontVariant: ['tabular-nums'] },
        style,
      ]}
    />
  );
};

// A stronger phrase inside a sentence.
export const Strong = ({ weight = 600, ...props }) => <Text inherit weight={weight} {...props} />;

export default Text;
