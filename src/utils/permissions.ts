import {Alert, Linking, PermissionsAndroid, Platform} from 'react-native';
import messaging from '@react-native-firebase/messaging';
import {
  check,
  openSettings,
  PERMISSIONS,
  request,
  RESULTS,
} from 'react-native-permissions';

/**
 * Permissions are asked ONE AT A TIME. Android (and iOS) show only one system
 * dialog at a time: a second request made while the first is still open is
 * dropped, which is why the camera prompt used to be missing on first launch.
 */

const CAMERA =
  Platform.OS === 'ios' ? PERMISSIONS.IOS.CAMERA : PERMISSIONS.ANDROID.CAMERA;
const LOCATION =
  Platform.OS === 'ios'
    ? PERMISSIONS.IOS.LOCATION_WHEN_IN_USE
    : PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION;

let resolveReady: () => void = () => {};
/** Resolves once the start-up permission prompts are finished. */
export const startupPermissionsReady = new Promise<void>(resolve => {
  resolveReady = resolve;
});

const askNotifications = async () => {
  try {
    if (Platform.OS === 'android') {
      if (Number(Platform.Version) >= 33) {
        await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
        );
      }
    } else {
      await messaging().requestPermission();
    }
  } catch (error) {
    console.warn('Izin notifikasi gagal diminta', error);
  }
};

const ask = async (permission: typeof CAMERA | typeof LOCATION) => {
  try {
    const status = await check(permission);
    if (status === RESULTS.DENIED) {
      await request(permission);
    }
  } catch (error) {
    console.warn('Izin gagal diminta', error);
  }
};

/** Called once at start-up: notifications, then camera, then location. */
export const requestStartupPermissions = async (): Promise<void> => {
  try {
    await askNotifications();
    await ask(CAMERA);
    await ask(LOCATION);
  } finally {
    resolveReady();
  }
};

/**
 * Before opening the camera: make sure the permission is there, asking for it
 * if needed. If the user blocked it, offer to open the phone's settings.
 */
export const ensureCameraPermission = async (): Promise<boolean> => {
  try {
    let status = await check(CAMERA);
    if (status === RESULTS.DENIED) {
      status = await request(CAMERA);
    }
    if (status === RESULTS.GRANTED || status === RESULTS.LIMITED) {
      return true;
    }
    Alert.alert(
      'Izin Kamera Diperlukan',
      'Aplikasi memerlukan izin kamera untuk mengambil foto. Buka Pengaturan lalu izinkan Kamera untuk aplikasi Gading.',
      [
        {text: 'Batal', style: 'cancel'},
        {
          text: 'Buka Pengaturan',
          onPress: () => openSettings().catch(() => Linking.openSettings()),
        },
      ],
    );
    return false;
  } catch (error) {
    console.warn('Izin kamera gagal dicek', error);
    return true; // let the picker try; it reports its own error
  }
};
