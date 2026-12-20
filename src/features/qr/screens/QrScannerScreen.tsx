/* eslint-disable react-native/no-inline-styles */
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {useNavigation, useRoute} from '@react-navigation/native';
import {
  Camera,
  useCameraDevice,
  useCodeScanner,
} from 'react-native-vision-camera';
import {FONTS_FAMILIES, SIZES} from '../../../constants/theme';
import {Button, KeyboardAvoider} from '../../../components';
import {navigationRef} from '../../../navigations/navigationService';
import {
  errorMessage,
  scanMachine,
  ScannedMachine,
} from '../../../api/services/QrServices';
import {ensureCameraPermission} from '../../../utils/permissions';

/**
 * Full-screen QR scanner.
 *  mode "machine":    machine sticker -> machine info (customer or staff)
 *  mode "activation": QR Aktivasi -> activation screen
 */
const QrScannerScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const mode: 'machine' | 'activation' = route.params?.mode ?? 'machine';
  const device = useCameraDevice('back');
  const [allowed, setAllowed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [manual, setManual] = useState('');
  const [choices, setChoices] = useState<ScannedMachine[] | null>(null);
  const handled = useRef(false);

  useEffect(() => {
    ensureCameraPermission().then(ok => setAllowed(ok));
  }, []);

  const openMachine = useCallback(
    (machine: ScannedMachine) =>
      navigation.replace('MachineInfo', {machineId: machine.id}),
    [navigation],
  );

  const handle = useCallback(
    async (raw: string) => {
      const value = raw.trim();
      if (!value || handled.current) {
        return;
      }
      handled.current = true;
      if (mode === 'activation') {
        navigation.navigate('Auth', {
          screen: 'Activation',
          params: {code: value.replace(/^GMACT:/i, '')},
        });
        return;
      }
      if (/^GMACT:/i.test(value)) {
        Alert.alert(
          'QR Aktivasi',
          'Ini QR untuk aktivasi akun, bukan label mesin.',
        );
        handled.current = false;
        return;
      }
      setBusy(true);
      try {
        const res = await scanMachine(value);
        if ((res.result === 'own' || res.result === 'found') && res.machine) {
          openMachine(res.machine);
        } else if (res.result === 'choose' && res.machines?.length) {
          setChoices(res.machines);
        } else if (res.result === 'new' && res.master_machine) {
          // Not registered yet: add it to the customer's machines.
          navigation.goBack();
          navigationRef.navigate('Machine', {
            screen: 'AddMachine',
            params: {
              master_machine: res.master_machine as any,
              serial_number: res.serial_number ?? '',
            },
          });
        }
      } catch (error) {
        Alert.alert('Scan QR', errorMessage(error, 'Mesin tidak ditemukan.'), [
          {text: 'Scan Ulang', onPress: () => (handled.current = false)},
        ]);
      } finally {
        setBusy(false);
      }
    },
    [mode, navigation, openMachine],
  );

  const codeScanner = useCodeScanner({
    codeTypes: ['qr', 'code-128', 'ean-13'],
    onCodeScanned: codes => {
      const value = codes[0]?.value;
      if (value) {
        handle(value);
      }
    },
  });

  // Typed fallback: activation code, or a serial number for machines.
  const submitManual = () => {
    const text = manual.trim();
    if (!text) {
      return;
    }
    handled.current = false;
    handle(mode === 'activation' || text.includes('|') ? text : `|${text}`);
  };

  return (
    <KeyboardAvoider style={styles.container}>
      <View style={styles.cameraBox}>
        {allowed && device ? (
          <Camera
            style={StyleSheet.absoluteFill}
            device={device}
            isActive={!busy && !choices}
            codeScanner={codeScanner}
          />
        ) : (
          <Text style={styles.note}>
            {allowed
              ? 'Kamera tidak tersedia di perangkat ini.'
              : 'Izinkan kamera untuk memindai QR.'}
          </Text>
        )}
        <View pointerEvents="none" style={styles.frame} />
        {busy && (
          <ActivityIndicator
            size="large"
            color="#FFFFFF"
            style={styles.loader}
          />
        )}
      </View>
      <View style={styles.bottom}>
        <Text style={styles.title}>
          {mode === 'activation'
            ? 'Scan QR Aktivasi dari teknisi'
            : 'Arahkan kamera ke stiker QR pada mesin'}
        </Text>
        <Text style={styles.label}>
          {mode === 'activation'
            ? 'Atau ketik kode aktivasi'
            : 'Atau cari dengan nomor seri'}
        </Text>
        <View style={{flexDirection: 'row', gap: 10}}>
          <TextInput
            value={manual}
            onChangeText={setManual}
            autoCapitalize="characters"
            placeholder={mode === 'activation' ? 'GM-XXXXXX' : 'Nomor seri'}
            placeholderTextColor="#8A99A8"
            style={styles.input}
            onSubmitEditing={submitManual}
          />
          <Button
            title="Cari"
            onPress={submitManual}
            style={{paddingHorizontal: 22}}
          />
        </View>
      </View>
      <Modal visible={!!choices} transparent animationType="slide">
        <View style={styles.sheetBackdrop}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>Pilih unit (nomor seri)</Text>
            <FlatList
              keyboardShouldPersistTaps="handled"
              data={choices ?? []}
              keyExtractor={item => item.id}
              renderItem={({item}) => (
                <TouchableOpacity
                  style={styles.choice}
                  onPress={() => {
                    setChoices(null);
                    openMachine(item);
                  }}>
                  <Text style={styles.choiceName}>{item.name}</Text>
                  <Text style={styles.choiceSn}>
                    SN {item.serial_number || '-'}
                  </Text>
                  {item.owner?.name ? (
                    <Text style={styles.choiceSn}>{item.owner.name}</Text>
                  ) : null}
                </TouchableOpacity>
              )}
            />
            <Button
              title="Batal"
              outline
              onPress={() => {
                setChoices(null);
                handled.current = false;
              }}
            />
          </View>
        </View>
      </Modal>
    </KeyboardAvoider>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#0E1726'},
  cameraBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  frame: {
    width: 240,
    height: 240,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    borderRadius: 18,
  },
  loader: {position: 'absolute'},
  note: {
    color: '#FFFFFF',
    fontFamily: FONTS_FAMILIES.medium,
    fontSize: SIZES.font,
    position: 'absolute',
    top: 40,
  },
  bottom: {padding: 20, gap: 10, backgroundColor: '#0E1726'},
  title: {
    color: '#FFFFFF',
    fontFamily: FONTS_FAMILIES.bold,
    fontSize: 17,
    textAlign: 'center',
  },
  label: {color: '#C9D6E3', fontFamily: FONTS_FAMILIES.regular, fontSize: 14},
  input: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingHorizontal: 14,
    height: 48,
    fontFamily: FONTS_FAMILIES.medium,
    color: '#081A4A',
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '70%',
    gap: 12,
  },
  sheetTitle: {fontFamily: FONTS_FAMILIES.bold, fontSize: 17, color: '#081A4A'},
  choice: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E6EBF1',
  },
  choiceName: {
    fontFamily: FONTS_FAMILIES.semiBold,
    fontSize: 15,
    color: '#081A4A',
  },
  choiceSn: {
    fontFamily: FONTS_FAMILIES.regular,
    fontSize: 13,
    color: '#5B6B7C',
  },
});

export default QrScannerScreen;
