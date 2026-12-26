/* eslint-disable react-native/no-inline-styles */
import React, {useEffect, useState} from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {useNavigation, useRoute} from '@react-navigation/native';
import {useDispatch} from 'react-redux';
import {FONTS_FAMILIES} from '../../../constants/theme';
import {Button, KeyboardAvoider} from '../../../components';
import Firebase from '../../../firebase';
import {navigationRef} from '../../../navigations/navigationService';
import {setToken, setUserType, setVerifiedUser} from '../../../store/userSlice';
import {
  ActivationInfo,
  errorMessage,
  getActivation,
  requestActivationOtp,
  verifyActivation,
} from '../../../api/services/QrServices';

const HEAD = '#081A4A';
const MUTED = '#5B6B7C';
const BORDER = '#E6EBF1';
const PHONE = /^(\+62|62|0)8[1-9][0-9]{5,11}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Activating an account the admin pre-registered: scan the QR Aktivasi (or
 * type its code), fill in WhatsApp number, e-mail and password, enter the OTP.
 */
const ActivationScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const dispatch = useDispatch();
  const [code, setCode] = useState<string>(route.params?.code ?? '');
  const [info, setInfo] = useState<ActivationInfo | null>(null);
  const [step, setStep] = useState<'code' | 'form' | 'otp'>('code');
  const [busy, setBusy] = useState(false);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [otp, setOtp] = useState('');

  const lookUp = async (value: string) => {
    const clean = value.trim().toUpperCase();
    if (!clean) {
      return;
    }
    setBusy(true);
    try {
      setInfo(await getActivation(clean));
      setCode(clean);
      setStep('form');
    } catch (error) {
      Alert.alert(
        'Aktivasi Akun',
        errorMessage(error, 'Kode aktivasi tidak ditemukan.'),
      );
    } finally {
      setBusy(false);
    }
  };

  // Coming back from the scanner with a code.
  useEffect(() => {
    if (route.params?.code) {
      lookUp(route.params.code);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.params?.code]);

  const sendOtp = async () => {
    if (!PHONE.test(phone.replace(/[\s-]/g, ''))) {
      Alert.alert(
        'Nomor WhatsApp',
        'Masukkan nomor WhatsApp yang benar, contoh 081234567890.',
      );
      return;
    }
    if (email && !EMAIL.test(email.trim())) {
      Alert.alert('Email', 'Format email tidak valid.');
      return;
    }
    if (password.length < 8) {
      Alert.alert('Password', 'Password minimal 8 karakter.');
      return;
    }
    if (password !== password2) {
      Alert.alert('Password', 'Konfirmasi password tidak sama.');
      return;
    }
    setBusy(true);
    try {
      await requestActivationOtp(code, {
        mobile_number: phone.replace(/[\s-]/g, ''),
        email: email.trim() || undefined,
        password,
      });
      setStep('otp');
    } catch (error) {
      Alert.alert(
        'Aktivasi Akun',
        errorMessage(error, 'Kode OTP gagal dikirim.'),
      );
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    if (otp.trim().length < 4) {
      return;
    }
    setBusy(true);
    try {
      const deviceToken = (await Firebase.Notification.getToken()) || '';
      const res = await verifyActivation(code, otp.trim(), deviceToken);
      dispatch(setToken(res.token));
      dispatch(setUserType(res.user_type));
      dispatch(setVerifiedUser(true));
      navigationRef.reset({index: 0, routes: [{name: 'CustomerHome'}]});
    } catch (error) {
      Alert.alert(
        'Kode OTP',
        errorMessage(error, 'Kode OTP salah atau sudah kedaluwarsa.'),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoider>
      <ScrollView
        contentContainerStyle={styles.screen}
        keyboardShouldPersistTaps="handled">
        {step === 'code' && (
          <>
            <Text style={styles.title}>Aktivasi Akun</Text>
            <Text style={styles.text}>
              Akun Anda sudah didaftarkan oleh admin Gading Murni. Scan QR
              Aktivasi yang dibawa teknisi, atau ketik kode aktivasinya.
            </Text>
            <Button
              title="Scan QR Aktivasi"
              onPress={() =>
                navigation.navigate('QrScanner', {mode: 'activation'})
              }
            />
            <Text style={styles.label}>Kode aktivasi</Text>
            <TextInput
              value={code}
              onChangeText={setCode}
              autoCapitalize="characters"
              placeholder="GM-XXXXXX"
              placeholderTextColor="#8A99A8"
              style={styles.input}
            />
            <Button
              title="Lanjut"
              outline
              loading={busy}
              disabled={busy}
              onPress={() => lookUp(code)}
            />
          </>
        )}

        {step === 'form' && info && (
          <>
            <Text style={styles.title}>Lengkapi Akun</Text>
            <View style={styles.card}>
              <Text style={styles.name}>{info.name}</Text>
              {info.company_name ? (
                <Text style={styles.muted}>{info.company_name}</Text>
              ) : null}
              {info.address ? (
                <Text style={styles.muted}>{info.address}</Text>
              ) : null}
              <Text style={[styles.muted, {marginTop: 8}]}>
                Mesin terdaftar:
              </Text>
              {info.machines.map(m => (
                <Text
                  key={`${m.code}-${m.serial_number}`}
                  style={styles.machine}>
                  • {m.name} · SN {m.serial_number}
                </Text>
              ))}
            </View>
            <Text style={styles.label}>Nomor WhatsApp *</Text>
            <TextInput
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              placeholder="08xxxxxxxxxx"
              placeholderTextColor="#8A99A8"
              style={styles.input}
            />
            <Text style={styles.label}>Email</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="nama@email.com"
              placeholderTextColor="#8A99A8"
              style={styles.input}
            />
            <Text style={styles.label}>Password *</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="Minimal 8 karakter"
              placeholderTextColor="#8A99A8"
              style={styles.input}
            />
            <Text style={styles.label}>Ulangi password *</Text>
            <TextInput
              value={password2}
              onChangeText={setPassword2}
              secureTextEntry
              placeholderTextColor="#8A99A8"
              style={styles.input}
            />
            <Text style={styles.muted}>
              Kode OTP akan dikirim ke nomor WhatsApp di atas.
            </Text>
            <Button
              title="Kirim Kode OTP"
              loading={busy}
              disabled={busy}
              onPress={sendOtp}
            />
          </>
        )}

        {step === 'otp' && (
          <>
            <Text style={styles.title}>Masukkan Kode OTP</Text>
            <Text style={styles.text}>
              Kode 4 angka sudah dikirim ke WhatsApp {phone}.
            </Text>
            <TextInput
              value={otp}
              onChangeText={setOtp}
              keyboardType="number-pad"
              maxLength={4}
              placeholder="••••"
              placeholderTextColor="#8A99A8"
              style={[styles.input, styles.otp]}
            />
            <Button
              title="Aktifkan Akun"
              loading={busy}
              disabled={busy}
              onPress={verify}
            />
            <Button
              title="Kirim Ulang Kode"
              outline
              disabled={busy}
              onPress={sendOtp}
            />
          </>
        )}
      </ScrollView>
    </KeyboardAvoider>
  );
};

const styles = StyleSheet.create({
  screen: {padding: 20, gap: 12, flexGrow: 1, backgroundColor: '#FFFFFF'},
  title: {fontFamily: FONTS_FAMILIES.bold, fontSize: 22, color: HEAD},
  text: {
    fontFamily: FONTS_FAMILIES.regular,
    fontSize: 15,
    color: '#31393F',
    lineHeight: 22,
  },
  label: {
    fontFamily: FONTS_FAMILIES.semiBold,
    fontSize: 14,
    color: HEAD,
    marginTop: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 50,
    fontFamily: FONTS_FAMILIES.medium,
    fontSize: 15,
    color: HEAD,
  },
  otp: {textAlign: 'center', fontSize: 26, letterSpacing: 12},
  card: {
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 14,
    padding: 14,
    gap: 2,
    backgroundColor: '#F5F8FB',
  },
  name: {fontFamily: FONTS_FAMILIES.bold, fontSize: 17, color: HEAD},
  muted: {fontFamily: FONTS_FAMILIES.regular, fontSize: 13, color: MUTED},
  machine: {fontFamily: FONTS_FAMILIES.medium, fontSize: 14, color: HEAD},
});

export default ActivationScreen;
