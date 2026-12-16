import ApiClient from '../ApiClient';

/** Calls of the machine QR / account activation flow. Errors are shown by the screens. */
const silent = {silentError: true} as object;

export type ScannedMachine = {
  id: string;
  name: string | null;
  code: string | null;
  serial_number: string | null;
  qr_code: string | null;
  purchased_date: string | null;
  image: string | null;
  service_count: number;
  last_service_at: string | null;
  owner?: {id: string; name: string; mobile_number: string; address: string};
};

export type ScanResult = {
  result: 'own' | 'found' | 'new' | 'choose';
  machine?: ScannedMachine;
  machines?: ScannedMachine[];
  master_machine?: {id: string; code: string; name: string; photo_img: string | null};
  serial_number?: string | null;
};

export type MachineHistoryItem = {
  service_id: string;
  booking_code: string;
  service_type: string;
  status: string;
  date: string;
  problem: string | null;
  description: string | null;
  items: {type: string; name: string; note: string | null; amount: number}[];
  technician_name: string | null;
};

export type ActivationInfo = {
  code: string;
  expires_at: string;
  name: string;
  company_name: string | null;
  address: string;
  branch: string | null;
  machines: {name: string; code: string; serial_number: string}[];
};

type Body<T> = {data_header: {message: string}; data_body: T};

export const scanMachine = async (code: string) =>
  ((await ApiClient.get('/api/v1/machine-scan', {params: {code}, ...silent})) as unknown as Body<ScanResult>).data_body;

export const getMachineHistory = async (id: string) =>
  ((await ApiClient.get(`/api/v1/machine/${id}/history`, silent)) as unknown as Body<{
    machine: ScannedMachine;
    services: MachineHistoryItem[];
  }>).data_body;

export const getMachineLabelLink = async (id: string) =>
  ((await ApiClient.get(`/api/v1/machine/${id}/label-link`, silent)) as unknown as Body<{url: string}>).data_body.url;

/** Printable page for several labels: the given machines, or all of mine. */
export const getLabelsLink = async (params: {ids?: string[]; all?: boolean}) =>
  ((await ApiClient.get('/api/v1/machine/label-link', {
    params: {ids: params.ids?.join(','), all: params.all ? 1 : undefined},
    ...silent,
  })) as unknown as Body<{url: string; count: number}>).data_body.url;

export const getActivation = async (code: string) =>
  ((await ApiClient.get(`/api/v1/auth/activation/${encodeURIComponent(code)}`, silent)) as unknown as Body<{
    activation: ActivationInfo;
  }>).data_body.activation;

export const requestActivationOtp = async (
  code: string,
  body: {mobile_number: string; email?: string; password: string},
) =>
  (await ApiClient.post(`/api/v1/auth/activation/${encodeURIComponent(code)}/otp`, body, silent)) as unknown as Body<{
    mobile_number: string;
  }>;

export const verifyActivation = async (code: string, otp: string, device_token: string) =>
  ((await ApiClient.post(
    `/api/v1/auth/activation/${encodeURIComponent(code)}/verify`,
    {otp, device_token},
    silent,
  )) as unknown as Body<{token: string; user_type: string; otp_verified: boolean}>).data_body;

/** The server's message from a rejected call, or a fallback. */
export const errorMessage = (error: unknown, fallback: string): string => {
  const message = (error as {data_header?: {message?: string}} | undefined)?.data_header?.message;
  return message && message !== 'messages.internal_error' ? message : fallback;
};
