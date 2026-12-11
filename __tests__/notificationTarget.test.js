import {notificationTarget} from '../src/firebase/notificationTarget';

test('opens notifications when a push has no booking id', () => {
  expect(notificationTarget({data: {type: 'diagnostic'}})).toEqual({name: 'NotificationsTab'});
  expect(notificationTarget({})).toEqual({name: 'NotificationsTab'});
  expect(notificationTarget({data: {id: 'undefined'}})).toEqual({name: 'NotificationsTab'});
});

test('opens the booking matching the push payload', () => {
  expect(notificationTarget({data: {id: 'booking-123', booking_code: 'ABC'}})).toEqual({
    name: 'BookingTab',
    state: {routes: [{name: 'Booking'}, {name: 'BookingDetail', params: {bookingId: 'booking-123', bookingCode: 'ABC'}}]},
  });
});
