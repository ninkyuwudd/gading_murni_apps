/* eslint-disable react-native/no-inline-styles */
import React, {useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, {Path} from 'react-native-svg';
import {FONTS_FAMILIES} from '../../../constants/theme';
import {Button} from '../../../components';
import {useMachines} from '../../../api/hooks/useMachines';
import {errorMessage, getLabelsLink} from '../../../api/services/QrServices';

const HEAD = '#081A4A';
const MUTED = '#5B6B7C';
const BORDER = '#E6EBF1';
const PRIMARY = '#1299DA';

/**
 * Customer: print machine QR stickers. One per row, the selected ones, or
 * all. Opens the printable page in the phone's browser (print or save PDF).
 */
const MachineLabelsScreen: React.FC = () => {
  const {data, isLoading, fetchNextPage, hasNextPage} = useMachines({size: 50});
  const machines = data?.pages ?? [];
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);

  const toggle = (id: string) =>
    setSelected(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));

  const open = async (key: string, params: {ids?: string[]; all?: boolean}) => {
    setBusy(key);
    try {
      await Linking.openURL(await getLabelsLink(params));
    } catch (error) {
      Alert.alert('Cetak Label', errorMessage(error, 'Link label gagal dibuat.'));
    } finally {
      setBusy(null);
    }
  };

  if (isLoading && !data) {
    return (
      <View style={[styles.screen, {justifyContent: 'center', alignItems: 'center'}]}>
        <ActivityIndicator size="large" color={PRIMARY} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <FlatList
        data={machines}
        keyExtractor={item => item.id}
        contentContainerStyle={{padding: 20, gap: 12}}
        onEndReached={() => hasNextPage && fetchNextPage()}
        ListHeaderComponent={
          <Text style={styles.hint}>
            Centang mesin untuk mencetak beberapa label sekaligus, atau cetak satu per satu.
          </Text>
        }
        ListEmptyComponent={<Text style={styles.hint}>Belum ada mesin.</Text>}
        renderItem={({item}) => {
          const hasQr = !!item.qr_code;
          const checked = selected.includes(item.id);
          return (
            <View style={[styles.row, !hasQr && {opacity: 0.55}]}>
              <TouchableOpacity
                accessibilityRole="checkbox"
                accessibilityState={{checked, disabled: !hasQr}}
                disabled={!hasQr}
                onPress={() => toggle(item.id)}
                style={[styles.check, checked && styles.checkOn]}>
                {checked && (
                  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth={3}>
                    <Path d="M20 6L9 17l-5-5" />
                  </Svg>
                )}
              </TouchableOpacity>
              <View style={{flex: 1}}>
                <Text style={styles.name}>{item.master_machine?.name || item.name}</Text>
                <Text style={styles.muted}>
                  {hasQr ? `SN ${item.serial_number}` : 'Nomor seri kosong, belum ada QR'}
                </Text>
              </View>
              <TouchableOpacity
                disabled={!hasQr || !!busy}
                onPress={() => open(item.id, {ids: [item.id]})}
                style={styles.rowBtn}>
                {busy === item.id ? (
                  <ActivityIndicator size="small" color={PRIMARY} />
                ) : (
                  <Text style={styles.rowBtnText}>Cetak</Text>
                )}
              </TouchableOpacity>
            </View>
          );
        }}
      />
      <View style={styles.bottom}>
        <Button
          title={`Cetak Terpilih (${selected.length})`}
          disabled={!selected.length || !!busy}
          loading={busy === 'selected'}
          onPress={() => open('selected', {ids: selected})}
          style={{opacity: selected.length ? 1 : 0.5}}
        />
        <Button
          title="Cetak Semua Label"
          outline
          disabled={!!busy}
          loading={busy === 'all'}
          onPress={() => open('all', {all: true})}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: '#F5F8FB'},
  hint: {fontFamily: FONTS_FAMILIES.regular, fontSize: 14, color: MUTED, lineHeight: 20},
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 14,
  },
  check: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#B9C6D3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOn: {backgroundColor: PRIMARY, borderColor: PRIMARY},
  name: {fontFamily: FONTS_FAMILIES.bold, fontSize: 15, color: HEAD},
  muted: {fontFamily: FONTS_FAMILIES.regular, fontSize: 13, color: MUTED, marginTop: 2},
  rowBtn: {
    minWidth: 72,
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: PRIMARY,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  rowBtnText: {fontFamily: FONTS_FAMILIES.bold, fontSize: 14, color: PRIMARY},
  bottom: {padding: 20, gap: 10, backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: BORDER},
});

export default MachineLabelsScreen;
