import ApiClient from '../api/ApiClient';
import {getLocation} from './MapLocation';

const MIN_INTERVAL_MS = 5 * 60 * 1000;
const lastSentAt: Record<string, number> = {};

/**
 * Sends the technician's current GPS position for a job in the background.
 * Never throws and never blocks the save it accompanies: if GPS is off or the
 * request fails, the save still goes through.
 * `throttle` skips sending when this job was updated less than 5 minutes ago
 * (used when the detail screen is opened, not when saving).
 */
export const sendTechnicianLocation = async (
  serviceId: string,
  {throttle = false, label = 'Lokasi teknisi'} = {},
): Promise<void> => {
  try {
    const now = Date.now();
    if (throttle && now - (lastSentAt[serviceId] || 0) < MIN_INTERVAL_MS) {
      return;
    }
    const position = await getLocation();
    if (
      typeof position?.latitude !== 'number' ||
      typeof position?.longitude !== 'number'
    ) {
      return;
    }
    await ApiClient.post(`/api/v1/admin/service/${serviceId}/geo-location`, {
      location: label,
      geo_latitude: position.latitude,
      geo_longitude: position.longitude,
      accuracy_meters: position.accuracy,
    });
    lastSentAt[serviceId] = now;
  } catch (error) {
    console.warn('Lokasi teknisi gagal dikirim', error);
  }
};

const IDLE_MIN_INTERVAL_MS = 5 * 60 * 1000;
let lastIdleSentAt = 0;

/**
 * Called when the technician opens the app (or brings it back to the
 * foreground). The server stores the position only when the technician has
 * no job; while busy the map shows the customer instead, so nothing is kept.
 * Never asks again within 5 minutes and never throws.
 */
export const sendIdleTechnicianLocation = async (): Promise<void> => {
  try {
    const now = Date.now();
    if (now - lastIdleSentAt < IDLE_MIN_INTERVAL_MS) {
      return;
    }
    lastIdleSentAt = now;
    const position = await getLocation();
    if (
      typeof position?.latitude !== 'number' ||
      typeof position?.longitude !== 'number'
    ) {
      return;
    }
    await ApiClient.post('/api/v1/admin/service/technician-locations/idle', {
      geo_latitude: position.latitude,
      geo_longitude: position.longitude,
      accuracy_meters: position.accuracy,
    });
  } catch (error) {
    console.warn('Lokasi teknisi gagal dikirim', error);
  }
};
