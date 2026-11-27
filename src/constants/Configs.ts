// During Android USB development, adb reverse maps this address to Laravel.
// Release builds continue to use the existing hosted API.
const localApiUrl = 'http://127.0.0.1:8000';
const hostedApiUrl = 'https://api-gadingmurni.impach.tech';

export const config = {
  baseURL: __DEV__ ? localApiUrl : hostedApiUrl,
  limitPage: 10,
};
