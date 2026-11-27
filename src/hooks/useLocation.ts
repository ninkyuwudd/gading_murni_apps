import {useState, useEffect, useCallback} from 'react';
import {Platform} from 'react-native';
import Geolocation from 'react-native-geolocation-service';
import {
  getCurrentLocation,
  requestLocationPermission,
} from '../utils/MapLocation';
import {ILocation} from '../@types/location';

const useLocation = (): [ILocation | null, boolean, () => void] => {
  const [location, setLocation] = useState<ILocation | null>(null);
  const [mapLoading, setMapLoading] = useState<boolean>(true);

  const fetchLocation = async () => {
    setMapLoading(true);
    setLocation(null);
    try {
      const hasLocationPermission: boolean =
        Platform.OS === 'ios'
          ? (await Geolocation.requestAuthorization('whenInUse')) === 'granted'
          : await requestLocationPermission();
      if (hasLocationPermission) {
        setLocation(await getCurrentLocation());
      }
    } catch (error) {
      console.warn('Gagal mengambil lokasi', error);
    } finally {
      setMapLoading(false);
    }
  };

  useEffect(() => {
    fetchLocation();
  }, []);

  const triggerLocationFetch = useCallback(() => {
    fetchLocation();
  }, []);

  return [location, mapLoading, triggerLocationFetch];
};

export default useLocation;
