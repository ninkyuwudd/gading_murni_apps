/**
 * @format
 */

import {AppRegistry} from 'react-native';
import messaging from '@react-native-firebase/messaging';
import BackgroundFetch from 'react-native-background-fetch';
import App from './App';
import {name as appName} from './app.json';

import './src/i18n/i18n.config';
import {backgroundLocationHeadlessTask} from './src/utils/backgroundLocation';

AppRegistry.registerComponent(appName, () => App);

messaging().setBackgroundMessageHandler(async () => {});

// Android: hourly technician location keeps running after the app is closed.
BackgroundFetch.registerHeadlessTask(backgroundLocationHeadlessTask);
