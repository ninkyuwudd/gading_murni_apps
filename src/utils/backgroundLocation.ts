import {Alert, PermissionsAndroid, Platform} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BackgroundFetch from 'react-native-background-fetch';
import Geolocation, {GeoPosition} from 'react-native-geolocation-service';
import {config} from '../constants/Configs';
import {startupPermissionsReady} from './permissions';

/**
 * Hourly technician location while the technician has no job (free option,
 * react-native-background-fetch).
 *
 * - Android: runs about every hour, also when the app is closed (headless).
 * - iOS: the system decides when to wake the app ("about" hourly, can be
 *   later) and stops waking it when the app is force-closed.
 * The server stores the position only when the technician has no active job
 * (POST technician-locations/idle), so nothing is kept while working.
 */

const HOUR_MS = 60 * 60 * 1000;
const LAST_SENT_KEY = 'gm_bg_location_last_sent';
const DISCLOSURE_KEY = 'gm_bg_location_disclosure_v1';

// The background task can run without the UI (Android headless), so the
// login token is read straight from the persisted redux state.
const readToken = async (): Promise<string | null> => {
  try {
    const raw = await AsyncStorage.getItem('persist:root');
    if (!raw) {
      return null;
    }
    const user = JSON.parse(JSON.parse(raw).user || 'null');
    return user?.token || null;
  } catch {
    return null;
  }
};

const getPosition = (): Promise<GeoPosition | null> =>
  new Promise(resolve => {
    Geolocation.getCurrentPosition(
      position => resolve(position),
      () => resolve(null),
      // iOS gives a background task ~30 s in total, so stay well below it.
      {enableHighAccuracy: true, timeout: 20000, maximumAge: 5 * 60 * 1000},
    );
  });

const hasBackgroundPermission = async (): Promise<boolean> => {
  if (Platform.OS !== 'android') {
    return true; // iOS: getCurrentPosition simply fails without "Always".
  }
  if (Number(Platform.Version) < 29) {
    return PermissionsAndroid.check(
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    );
  }
  return PermissionsAndroid.check(
    PermissionsAndroid.PERMISSIONS.ACCESS_BACKGROUND_LOCATION,
  );
};

/** One background run: send the position if an hour has passed. */
export const sendHourlyLocation = async (): Promise<void> => {
  try {
    const lastSent = Number((await AsyncStorage.getItem(LAST_SENT_KEY)) || 0);
    // A little slack: the system rarely wakes the app exactly on the hour.
    if (Date.now() - lastSent < HOUR_MS - 5 * 60 * 1000) {
      return;
    }
    const token = await readToken();
    if (!token || !(await hasBackgroundPermission())) {
      return;
    }
    const position = await getPosition();
    if (!position) {
      return;
    }
    const response = await fetch(
      `${config.baseURL}/api/v1/admin/service/technician-locations/idle`,
      {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          geo_latitude: position.coords.latitude,
          geo_longitude: position.coords.longitude,
          accuracy_meters: position.coords.accuracy,
        }),
      },
    );
    if (response.ok) {
      await AsyncStorage.setItem(LAST_SENT_KEY, String(Date.now()));
    }
  } catch (error) {
    console.warn('Lokasi latar belakang gagal dikirim', error);
  }
};

/** Android: runs after the app is closed (registered in index.js). */
export const backgroundLocationHeadlessTask = async (event: {
  taskId: string;
  timeout: boolean;
}) => {
  if (event.timeout) {
    BackgroundFetch.finish(event.taskId);
    return;
  }
  await sendHourlyLocation();
  BackgroundFetch.finish(event.taskId);
};

/**
 * Explains why, then asks for "Allow all the time". Shown once per install;
 * after that the technician can change it in the phone's settings.
 */
export const requestBackgroundLocationPermission = async (): Promise<void> => {
  // Never on top of the start-up prompts (only one dialog can show at a time).
  await startupPermissionsReady;
  if (await AsyncStorage.getItem(DISCLOSURE_KEY)) {
    return;
  }
  const agreed = await new Promise<boolean>(resolve =>
    Alert.alert(
      'Izin Lokasi Teknisi',
      'Saat Anda TIDAK sedang mengerjakan servis, aplikasi mengirim lokasi Anda kira-kira setiap jam, juga saat aplikasi ditutup. Lokasi dipakai kepala teknisi untuk membagi tugas ke teknisi terdekat. Saat sedang bekerja lokasi tidak dikirim.\n\nPada layar berikutnya pilih "Izinkan sepanjang waktu" / "Selalu".',
      [
        {text: 'Nanti', style: 'cancel', onPress: () => resolve(false)},
        {text: 'Lanjut', onPress: () => resolve(true)},
      ],
      {cancelable: false},
    ),
  );
  await AsyncStorage.setItem(DISCLOSURE_KEY, agreed ? 'agreed' : 'declined');
  if (!agreed) {
    return;
  }
  try {
    if (Platform.OS === 'ios') {
      await Geolocation.requestAuthorization('always');
      return;
    }
    const fine = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    );
    if (fine === PermissionsAndroid.RESULTS.GRANTED && Number(Platform.Version) >= 29) {
      // Android 11+ opens the settings page; the technician picks
      // "Allow all the time" there.
      await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_BACKGROUND_LOCATION,
      );
    }
  } catch (error) {
    console.warn('Izin lokasi latar belakang gagal diminta', error);
  }
};

/** Start the hourly background task (technicians only). */
export const startHourlyLocation = async (): Promise<void> => {
  try {
    await BackgroundFetch.configure(
      {
        minimumFetchInterval: 60, // minutes; iOS treats it as a minimum
        stopOnTerminate: false, // Android: keep running after the app closes
        startOnBoot: true, // Android: resume after the phone restarts
        enableHeadless: true,
        requiredNetworkType: BackgroundFetch.NETWORK_TYPE_ANY,
      },
      async taskId => {
        await sendHourlyLocation();
        BackgroundFetch.finish(taskId);
      },
      taskId => BackgroundFetch.finish(taskId),
    );
  } catch (error) {
    console.warn('Background fetch tidak dapat dijalankan', error);
  }
};

/** Stop it, e.g. on logout. */
export const stopHourlyLocation = async (): Promise<void> => {
  try {
    await BackgroundFetch.stop();
    await AsyncStorage.removeItem(LAST_SENT_KEY);
  } catch (error) {
    console.warn('Background fetch tidak dapat dihentikan', error);
  }
};
