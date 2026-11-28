import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { makeStyles, px, useTheme } from '@/theme';

import { MIN_HIT_TARGET } from './Button';

const useStyles = makeStyles((theme) => ({
  // `.pa-card-line` en version champ : rayon 14, liseré au repos.
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.line,
    paddingVertical: px(10),
    paddingHorizontal: px(12),
  },
  // Au focus, le liseré passe à l'accent et s'épaissit, comme la maquette.
  focused: {
    borderWidth: px(1.5),
    borderColor: theme.colors.accent,
  },
  input: {
    flex: 1,
    padding: 0,
    ...theme.typography.bodySm,
    color: theme.colors.ink,
  },
  clear: {
    width: px(18),
    height: px(18),
    borderRadius: theme.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.bg,
  },
}));

export interface SearchFieldProps {
  value: string;
  onChangeText: (next: string) => void;
  placeholder?: string;
  accessibilityLabel?: string;
  testID?: string;
}

/** Champ de recherche du catalogue — la barre de `.pa-card-line` du design. */
export function SearchField({
  value,
  onChangeText,
  placeholder = 'Rechercher…',
  accessibilityLabel = 'Rechercher un exercice ou un programme',
  testID,
}: SearchFieldProps) {
  const styles = useStyles();
  const theme = useTheme();
  const [focused, setFocused] = React.useState(false);

  const active = focused || value.length > 0;

  return (
    <View style={[styles.root, active && styles.focused]}>
      <Ionicons
        name="search"
        size={px(16)}
        color={active ? theme.colors.accent : theme.colors.muted}
      />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.muted}
        accessibilityLabel={accessibilityLabel}
        style={styles.input}
        returnKeyType="search"
        autoCorrect={false}
        testID={testID}
      />
      {value.length > 0 ? (
        <Pressable
          onPress={() => onChangeText('')}
          accessibilityRole="button"
          accessibilityLabel="Effacer la recherche"
          hitSlop={Math.max(0, (MIN_HIT_TARGET - px(18)) / 2)}
          style={styles.clear}
        >
          <Ionicons name="close" size={px(11)} color={theme.colors.muted} />
        </Pressable>
      ) : null}
    </View>
  );
}
