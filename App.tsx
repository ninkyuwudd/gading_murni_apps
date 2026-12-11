import React, {useEffect} from 'react';
import Routes from './src/navigations/Routes';
import {ThemeProvider} from './src/constants/ThemeContext';
import {SafeAreaView} from './src/components';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import SplashScreen from 'react-native-splash-screen';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import {Provider} from 'react-redux';
import {PersistGate} from 'redux-persist/integration/react';
import {store, persistor} from './src/store/store';
import {check, request, PERMISSIONS, RESULTS} from 'react-native-permissions';
import {Alert, AppState, Platform} from 'react-native';
import Firebase from './src/firebase';

const queryClient = new QueryClient({});

const App: React.FC = () => {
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

  useEffect(() => {
    let lastToken = store.getState().user.token;
    if (lastToken) {
      Firebase.Notification.syncToken();
    }
    const unsubscribe = store.subscribe(() => {
      const token = store.getState().user.token;
      if (token !== lastToken) {
        lastToken = token;
        if (token) {
          Firebase.Notification.syncToken();
        }
      }
    });
    const appState = AppState.addEventListener('change', state => {
      if (state === 'active' && store.getState().user.token) {
        Firebase.Notification.syncToken();
      }
    });
    return () => {
      unsubscribe();
      appState.remove();
    };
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
