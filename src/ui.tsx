// Shared retro form controls — one place to keep the postal look consistent.
import { forwardRef } from 'react';
import {
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  View,
  ActivityIndicator,
  type TextInputProps,
} from 'react-native';
import { colors, fonts, spacing } from './theme';

export function FieldLabel({ children }: { children: string }) {
  return <Text style={styles.label}>{children}</Text>;
}

export const Field = forwardRef<TextInput, TextInputProps>(function Field(props, ref) {
  return (
    <TextInput
      ref={ref}
      placeholderTextColor={colors.muted}
      {...props}
      style={[styles.field, props.style]}
    />
  );
});

export function PostalButton({
  title,
  onPress,
  busy,
  variant = 'primary',
}: {
  title: string;
  onPress: () => void;
  busy?: boolean;
  variant?: 'primary' | 'ghost';
}) {
  return (
    <Pressable
      onPress={busy ? undefined : onPress}
      style={[styles.button, variant === 'ghost' && styles.ghost]}
    >
      {busy ? (
        <ActivityIndicator color={variant === 'ghost' ? colors.postalRed : colors.paper} />
      ) : (
        <Text style={[styles.buttonText, variant === 'ghost' && styles.ghostText]}>{title}</Text>
      )}
    </Pressable>
  );
}

export function ErrorNote({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <View style={styles.errorBox}>
      <Text style={styles.errorText}>⚠ {message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    fontFamily: fonts.chrome,
    fontSize: 11,
    letterSpacing: 2,
    color: colors.inkFaded,
    marginBottom: spacing(0.5),
    textTransform: 'uppercase',
  },
  field: {
    fontFamily: fonts.typewriter,
    fontSize: 16,
    color: colors.ink,
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.line,
    borderBottomWidth: 2,
    borderBottomColor: colors.inkFaded,
    borderRadius: 2,
    paddingHorizontal: spacing(1.5),
    paddingVertical: spacing(1.25),
    marginBottom: spacing(2),
    outlineWidth: 0, // kill the browser focus ring on web; we style our own
  },
  button: {
    backgroundColor: colors.postalRed,
    paddingVertical: spacing(1.75),
    alignItems: 'center',
    borderRadius: 3,
    marginTop: spacing(1),
  },
  buttonText: {
    fontFamily: fonts.chrome,
    color: colors.paper,
    fontSize: 13,
    letterSpacing: 3,
    fontWeight: '700',
  },
  ghost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.postalRed },
  ghostText: { color: colors.postalRed },
  errorBox: {
    borderWidth: 1,
    borderColor: colors.postalRed,
    backgroundColor: '#F7E5E2',
    borderRadius: 2,
    padding: spacing(1.5),
    marginBottom: spacing(2),
  },
  errorText: { fontFamily: fonts.chrome, color: colors.postalRed, fontSize: 13 },
});
