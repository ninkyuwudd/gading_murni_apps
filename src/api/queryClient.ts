import {QueryClient} from '@tanstack/react-query';

// Shared React Query client, so code outside React components (e.g. the push
// notification handler) can refresh data on screen.
export const queryClient = new QueryClient({});

// Refetch everything currently on screen (notification list & badge, bookings,
// services...). Called when a push notification arrives or is tapped.
export const refreshAppData = () => {
  queryClient.invalidateQueries();
};
