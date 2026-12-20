import React from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {useTheme} from '@react-navigation/native';
import {Theme} from '../@types/theme';
import {FONTS_FAMILIES, SIZES} from '../constants/theme';
import {useNoteSuggestions} from '../api/hooks/useAdminServices';

export const ADMIN_NOTE_MAX_LENGTH = 500;

type Props = {
  value: string;
  onChange: (value: string) => void;
  editable?: boolean;
};

const toLines = (text: string) =>
  text
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean);

/**
 * Note written when a booking is accepted: tap a suggestion to add or remove
 * it, or type freely. Suggestions are managed on the web admin.
 */
const AdminNoteInput = ({value, onChange, editable = true}: Props) => {
  const theme = useTheme() as Theme;
  const styles = createStyles(theme);
  const {data} = useNoteSuggestions();
  const suggestions = data?.data_body?.suggestions ?? [];
  const lines = toLines(value);

  const toggle = (label: string) => {
    const next = lines.includes(label)
      ? lines.filter(line => line !== label)
      : [...lines, label];
    onChange(next.join('\n').slice(0, ADMIN_NOTE_MAX_LENGTH));
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Catatan untuk pesanan (opsional)</Text>
      <Text style={styles.hint}>
        Ketuk saran untuk menambahkan, atau ketik sendiri. Catatan tampil untuk
        admin, teknisi, dan customer, dan tidak bisa diubah setelah disimpan.
      </Text>
      {suggestions.length > 0 && (
        <View style={styles.chips}>
          {suggestions.map(item => {
            const selected = lines.includes(item.label);
            return (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.8}
                disabled={!editable}
                accessibilityRole="button"
                accessibilityState={{selected}}
                onPress={() => toggle(item.label)}
                style={[styles.chip, selected && styles.chipSelected]}>
                <Text
                  style={[
                    styles.chipText,
                    selected && styles.chipTextSelected,
                  ]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
      <TextInput
        value={value}
        onChangeText={onChange}
        editable={editable}
        multiline
        maxLength={ADMIN_NOTE_MAX_LENGTH}
        placeholder="Tulis catatan…"
        placeholderTextColor={theme.colors.placeHolder}
        style={styles.input}
        textAlignVertical="top"
      />
      <Text style={styles.counter}>
        {value.length}/{ADMIN_NOTE_MAX_LENGTH}
      </Text>
    </View>
  );
};

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {marginTop: 8, marginBottom: 12},
    label: {
      fontFamily: FONTS_FAMILIES.medium,
      fontSize: SIZES.fontSm,
      color: theme.colors.text,
      marginBottom: 4,
    },
    hint: {
      fontFamily: FONTS_FAMILIES.regular,
      fontSize: SIZES.fontXs,
      color: '#6B7A8C',
      marginBottom: 8,
    },
    chips: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10},
    chip: {
      minHeight: 36,
      paddingHorizontal: 12,
      borderRadius: 18,
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: '#BFE0F2',
      backgroundColor: '#EEF6FB',
    },
    chipSelected: {
      backgroundColor: theme.colors.primary,
      borderColor: theme.colors.primary,
    },
    chipText: {
      fontFamily: FONTS_FAMILIES.regular,
      fontSize: SIZES.fontSm,
      color: '#0B6FA3',
    },
    chipTextSelected: {color: '#FFFFFF', fontFamily: FONTS_FAMILIES.medium},
    input: {
      minHeight: 110,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontFamily: FONTS_FAMILIES.regular,
      fontSize: SIZES.fontSm,
      color: theme.colors.text,
    },
    counter: {
      alignSelf: 'flex-end',
      marginTop: 4,
      fontFamily: FONTS_FAMILIES.regular,
      fontSize: SIZES.fontXs,
      color: '#6B7A8C',
    },
  });

export default AdminNoteInput;
