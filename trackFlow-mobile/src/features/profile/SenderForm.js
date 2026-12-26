import { StyleSheet, View } from 'react-native';
import { PLACE } from '../../platform/files';
import { NOTICE_PERIOD_OPTIONS } from '../../utils/profiles';
import { useProfiles } from '../../utils/profilesContext';
import Field, { Input, SuggestInput } from '../../ui/Field';
import Text from '../../ui/Text';
import { useTheme } from '../../ui/theme';

const URL_PROPS = { keyboardType: 'url', autoCapitalize: 'none', autoCorrect: false };

// "Your details": who the emails are from. Saved as you type.
const SenderForm = () => {
  const { c } = useTheme();
  const { sender, setSender } = useProfiles();
  const bind = (field, label) => ({ label, value: sender[field], onChange: (value) => setSender(prev => ({ ...prev, [field]: value })) });
  return (
    <View style={styles.fields}>
      <Text variant="small" color={c.muted}>
        Used in every email&apos;s signature and introduction. Saved automatically {PLACE} and included when you export.
      </Text>
      <Field label="Full name" required>
        <Input {...bind('name', 'Full name')} autoComplete="name" autoCapitalize="words" placeholder="Alex Morgan" />
      </Field>
      <Field label="Experience" required hint={'Fills {experience} in your pitch, e.g. "3+ years"'}>
        <Input {...bind('experience', 'Experience')} placeholder="3+ years" />
      </Field>
      <Field label="Notice period" hint="You can still change it per email">
        <SuggestInput {...bind('noticePeriod', 'Notice period')} suggestions={NOTICE_PERIOD_OPTIONS} />
      </Field>
      <Field label="Phone" hint="Optional. Shown under your name in the signature">
        <Input {...bind('phone', 'Phone')} keyboardType="phone-pad" autoComplete="tel" placeholder="+91 98765 43210" />
      </Field>
      <Field label="Portfolio">
        <Input {...bind('portfolio', 'Portfolio')} {...URL_PROPS} placeholder="https://" />
      </Field>
      <Field label="LinkedIn">
        <Input {...bind('linkedin', 'LinkedIn')} {...URL_PROPS} placeholder="https://www.linkedin.com/in/…" />
      </Field>
      <Field label="GitHub">
        <Input {...bind('github', 'GitHub')} {...URL_PROPS} placeholder="https://github.com/…" />
      </Field>
    </View>
  );
};

const styles = StyleSheet.create({ fields: { gap: 18 } });

export default SenderForm;
