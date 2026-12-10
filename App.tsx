import React, {useEffect} from 'react';
import Routes from './src/navigations/Routes';
import {ThemeProvider} from './src/constants/ThemeContext';
import {SafeAreaView} from './src/components';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import SplashScreen from 'react-native-splash-screen';
import {QueryClientProvider, focusManager} from '@tanstack/react-query';
import {Provider} from 'react-redux';
import {PersistGate} from 'redux-persist/integration/react';
import {store, persistor} from './src/store/store';
import {check, request, PERMISSIONS, RESULTS} from 'react-native-permissions';
import {Alert, AppState, AppStateStatus, Platform} from 'react-native';
import Firebase from './src/firebase';
import {queryClient} from './src/api/queryClient';

const App: React.FC = () => {
  // When the app comes back to the foreground, refetch the data on screen
  // (notifications, bookings...) so users don't have to switch pages.
  useEffect(() => {
    const onChange = (status: AppStateStatus) => {
      focusManager.setFocused(status === 'active');
    };
    const subscription = AppState.addEventListener('change', onChange);
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    const initializeApp = async () => {
      try {
        // Firebase default app is configured by the native Android/iOS files.
        await Firebase.Notification.start();
      } catch (error) {
        console.error('App initialization error:', error);
      }

      // Hide the splash before asking for permissions: on recent iOS versions the
      // system permission dialogs cannot appear while the splash screen is still
      // holding app launch, so the app would wait forever on the splash.
      SplashScreen.hide();

      try {
        
        const checkAndRequestPermissions = async () => {
          try {
            const cameraStatus = await check(
              Platform.OS === 'ios'
                ? PERMISSIONS.IOS.CAMERA
                : PERMISSIONS.ANDROID.CAMERA,
            );

            if (cameraStatus !== RESULTS.GRANTED) {
              const newCameraStatus = await request(
                Platform.OS === 'ios'
                  ? PERMISSIONS.IOS.CAMERA
                  : PERMISSIONS.ANDROID.CAMERA,
              );

              if (newCameraStatus !== RESULTS.GRANTED) {
                Alert.alert(
                  'Permission Required',
                  'Camera permission is required to use this app.',
                );
              }
            }

            const locationStatus = await check(
              Platform.OS === 'ios'
                ? PERMISSIONS.IOS.LOCATION_WHEN_IN_USE
                : PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION,
            );

            if (locationStatus !== RESULTS.GRANTED) {
              const newLocationStatus = await request(
                Platform.OS === 'ios'
                  ? PERMISSIONS.IOS.LOCATION_WHEN_IN_USE
                  : PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION,
              );

              if (newLocationStatus !== RESULTS.GRANTED) {
                Alert.alert(
                  'Permission Required',
                  'Location permission is required to use this app.',
                );
              }
            }
          } catch (error) {
            console.error('Permission request error:', error);
          }
        };

        await checkAndRequestPermissions();
      } catch (error) {
        console.error('Permission request error:', error);
      }
    };

    initializeApp();
  }, []);

  return (
    <Provider store={store}>
      <PersistGate loading={null} persistor={persistor}>
        <SafeAreaProvider>
          <SafeAreaView>
            <QueryClientProvider client={queryClient}>
              <ThemeProvider>
                <Routes />
              </ThemeProvider>
            </QueryClientProvider>
          </SafeAreaView>
        </SafeAreaProvider>
      </PersistGate>
    </Provider>
  );
};

export default App;
