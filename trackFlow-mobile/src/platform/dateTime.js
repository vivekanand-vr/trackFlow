// The browser's own date and time fields.
import { createElement } from 'react';
import { useTheme } from '../ui/theme';

const Picker = ({ type, value, onChange, label }) => {
  const { c, dark } = useTheme();
  return createElement('input', {
    type,
    value: value || '',
    'aria-label': label,
    onChange: (e) => onChange(e.target.value),
    style: {
      height: 46, width: '100%', boxSizing: 'border-box', padding: '0 12px', borderRadius: 12, outlineColor: c.ink,
      border: `1px solid ${c.border}`, background: c.field, color: value ? c.ink : c.faint,
      font: '400 15px Inter_400Regular', colorScheme: dark ? 'dark' : 'light',
    },
  });
};

export const DateInput = (props) => <Picker type="date" {...props} />;
export const TimeInput = (props) => <Picker type="time" {...props} />;
