import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import moment from 'moment';
import {FONTS_FAMILIES, SIZES} from '../constants/theme';

type Props = {
  note?: string | null;
  by?: string | null;
  at?: string | null;
};

/** The note the admin wrote when accepting the booking (read-only). */
const AdminNoteCard = ({note, by, at}: Props) => {
  if (!note) {
    return null;
  }
  const meta = [by, at ? moment(at).format('DD MMM YYYY, HH:mm') : null]
    .filter(Boolean)
    .join(' · ');
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Catatan admin</Text>
      <Text style={styles.note}>{note}</Text>
      {!!meta && <Text style={styles.meta}>Oleh {meta}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFBEB',
    borderColor: '#F5D78A',
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    marginVertical: 10,
    gap: 6,
  },
  title: {
    fontFamily: FONTS_FAMILIES.medium,
    fontSize: SIZES.fontSm,
    color: '#6B3A00',
  },
  note: {
    fontFamily: FONTS_FAMILIES.regular,
    fontSize: SIZES.fontSm,
    color: '#17212B',
    lineHeight: 20,
  },
  meta: {
    fontFamily: FONTS_FAMILIES.regular,
    fontSize: SIZES.fontXs,
    color: '#6B5A3A',
  },
});

export default AdminNoteCard;
