/**
 * @format
 */

import {AppRegistry} from 'react-native';
import messaging from '@react-native-firebase/messaging';
import App from './App';
import {name as appName} from './app.json';

import './src/i18n/i18n.config';

AppRegistry.registerComponent(appName, () => App);

messaging().setBackgroundMessageHandler(async () => {});
