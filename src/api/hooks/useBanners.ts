import {useQuery} from '@tanstack/react-query';
import ApiClient from '../ApiClient';

export type RemoteBanner = {
  id: string;
  title: string | null;
  image: string;
  image_url: string | null;
  link_url: string | null;
  sort_order: number;
};

type BannersResponse = {
  data_body?: {banners?: RemoteBanner[]};
};

// Active banners managed from the web (Sistem > Pengaturan Banner).
export const useActiveBanners = () =>
  useQuery({
    queryKey: ['active-banners'],
    queryFn: async (): Promise<RemoteBanner[]> => {
      const response = (await ApiClient.get(
        '/api/v1/banner',
      )) as unknown as BannersResponse;
      return response?.data_body?.banners ?? [];
    },
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
