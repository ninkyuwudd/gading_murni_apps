import {CustomerDetail} from '../@types/customer';

const isFilled = (value?: string | null) => Boolean(value && value.trim());

/**
 * Which part of the customer's profile is still missing before they can
 * order: 'profile' (name / phone, on Edit Profile), 'address' (on the
 * Location screen) or null when complete. Matches the server-side check in
 * ServiceController::missingProfileFields.
 */
export const getMissingProfileStep = (
  user?: CustomerDetail | null,
): 'profile' | 'address' | null => {
  if (!user) {
    return null;
  }
  const profile = user.profile;
  if (!isFilled(profile?.full_name) || !isFilled(user.mobile_number)) {
    return 'profile';
  }
  if (
    !isFilled(profile?.address_detail) ||
    !isFilled(profile?.address_province) ||
    !isFilled(profile?.address_city) ||
    !isFilled(profile?.address_district) ||
    // The branch is part of the order number, so it is required too.
    !user.branches?.length
  ) {
    return 'address';
  }
  return null;
};
