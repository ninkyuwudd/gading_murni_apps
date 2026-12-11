import {PermissionsAndroid, Platform} from 'react-native';
import messaging from '@react-native-firebase/messaging';
import PushNotificationIOS from '@react-native-community/push-notification-ios';
import PushNotification from 'react-native-push-notification';
import {navigationRef} from '../navigations/navigationService';
import {store} from '../store/store';
import ApiClient from '../api/ApiClient';
import {notificationTarget} from './notificationTarget';

let pendingNotification;

export default class Notification {
  static openNotification(notification) {
    if (!navigationRef.isReady()) {
      pendingNotification = notification;
      return;
    }
    const user = store.getState().user;
    if (!user.token) {
      return;
    }
    const home = user.userType === 'CUSTOMER' ? 'CustomerHome' : 'TechnicianHome';
    navigationRef.navigate(home, {
      state: {routes: [notificationTarget(notification)]},
    });
  }

  static handlePendingNotification() {
    if (pendingNotification) {
      const notification = pendingNotification;
      pendingNotification = undefined;
      Notification.openNotification(notification);
    }
  }
  static async start() {
    if (Platform.OS === 'android') {
      PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
      );
    }
    if (Platform.OS === 'android') {
      PushNotification.createChannel({
        channelId: 'high-priority',
        channelName: 'High Priority',
        importance: 4,
      });
    }
    // Must be outside of any component LifeCycle (such as `componentDidMount`).
    PushNotification.configure({
      // (optional) Called when Token is generated (iOS and Android)
      onRegister: async () => {
        PushNotification.createChannel({
          channelId: 'high-priority', // (required)
          channelName: 'High Priority', // (required)
        });
      },

      // (required) Called when a remote is received (except quit state) or opened, or local notification is opened
      onNotification: notification => {
        if (notification.userInteraction) {
          Notification.openNotification(notification);
        }
        // (required) Called when a remote is received or opened, or local notification is opened
        if (Platform.OS === 'ios' && typeof notification.finish === 'function') {
          notification.finish(PushNotificationIOS.FetchResult.NoData);
        }
      },

      // (optional) Called when Registered Action is pressed and invokeApp is false, if true onNotification will be called (Android)
      onAction: notification => {
        console.log('ACTION:', notification.action);
        console.log('NOTIFICATION2:', notification);
      },

      // (optional) Called when the user fails to register for remote notifications. Typically occurs when APNS is having issues, or the device is a simulator. (iOS)
      onRegistrationError: err => {
        console.error(err.message, err);
      },

      // Should the initial notification be popped automatically
      // default: true
      popInitialNotification: true,

      /**
       * (optional) default: true
       * - Specified if permissions (ios) and token (android and ios) will requested or not,
       * - if not, you must call PushNotificationsHandler.requestPermissions() later
       * - if you are not using remote notification or do not have Firebase installed, use this:
       *     requestPermissions: Platform.OS === 'ios'
       */
      requestPermissions: true,
    });

    // if receives remote notification while foreground
    messaging().onMessage(async remoteMessage => {
      const {title = 'Notifikasi', body = ''} = remoteMessage.notification || {};
      PushNotification.localNotification({
        channelId: 'high-priority',
        title,
        message: body,
        userInfo: remoteMessage.data,
      });
    });
    messaging().onTokenRefresh(async token => {
      if (store.getState().user.token) {
        try {
          await ApiClient.post('/api/v1/auth/device-token', {device_token: token});
        } catch (error) {
          console.warn('Gagal memperbarui token notifikasi');
        }
      }
    });
  }

  static async syncToken() {
    const session = store.getState().user.token;
    if (!session) {
      return;
    }
    try {
      const token = await messaging().getToken();
      if (token && store.getState().user.token === session) {
        await ApiClient.post('/api/v1/auth/device-token', {
          platform: 'MOBILE',
          device_token: token,
        });
      }
    } catch (error) {
      console.warn('Gagal mendaftarkan token notifikasi mobile');
    }
  }

  static async getToken() {
    try {
      const token = await messaging().getToken();
      return token;
    } catch (e) {
      console.log('getToken Error:', e);
    }
  }

  static async deleteToken() {
    try {
      await messaging().deleteToken();
      return 'Tokens successfully deleted';
    } catch (e) {
      console.log('deleteToken Error:', e);
    }
  }
}
