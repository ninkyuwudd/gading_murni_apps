export function notificationTarget(notification) {
  const data = {...notification?.userInfo, ...notification?.data};
  const id = typeof data.id === 'string' ? data.id.trim() : '';
  if (!id || id === 'undefined' || id === 'null') {
    return {name: 'NotificationsTab'};
  }
  return {
    name: 'BookingTab',
    state: {
      routes: [
        {name: 'Booking'},
        {name: 'BookingDetail', params: {bookingId: id, bookingCode: data.booking_code}},
      ],
    },
  };
}
