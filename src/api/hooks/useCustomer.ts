import {
  useQuery,
  useMutation,
  UseQueryResult,
  useInfiniteQuery,
  UseMutationResult,
} from '@tanstack/react-query';
import {
  getBranches,
  getCustomer,
  getDistricts,
  getDistrictsDetail,
  getProvinces,
  getProvincesDetail,
  getRegencies,
  getRegenciesDetail,
  getVillages,
  getVillagesDetail,
  updateCustomerProfile,
  updateDataCompletionCustomer,
} from '../services/customers/CustomerServices';
import {
  CustomerProfilePayload,
  CustomerResponse,
  LocationPayload,
} from '../../@types/customer';
import {ConfigInfiniteQuery, getQueryKey} from '../../@types/query';
import {
  BranchesParams,
  BranchesResponse,
  District,
  DistrictsParams,
  DistrictsResponse,
  LocationForm,
  Province,
  ProvinceParams,
  ProvincesResponse,
  RegenciesParams,
  RegenciesResponse,
  Regency,
  Village,
  VillagesParams,
  VillagesResponse,
} from '../../@types/location';
import {locationInitialForm} from '../../features/customers/profile/constans/ValidationSchema';

export const useCustomer = (token?: boolean) =>
  useQuery({
    queryKey: ['get-customer'],
    queryFn: () => getCustomer({}),
    enabled: token,
  });

export const useCustomerDetail = (): UseQueryResult<CustomerResponse, Error> =>
  useQuery({
    queryKey: getQueryKey('customer-detail'),
    queryFn: () => getCustomer(),
  });

export const useCustomerProfile = () =>
  useMutation({
    mutationKey: ['customer-profile'],
    mutationFn: (payload: CustomerProfilePayload) =>
      updateCustomerProfile(payload),
  });

export const useGetLocation = () =>
  useQuery<LocationForm>({
    queryKey: ['get-location'],
    queryFn: async () => {
      let response: LocationForm | {} = {};
      const customerResponse: CustomerResponse = await getCustomer({});
      response = {
        ...response,
        fullAddress:
          customerResponse.data_body.user.profile?.address_detail ?? '',
        nearestBranch: customerResponse.data_body.user.branches?.[0] ?? {
          id: '',
          name: '',
        },
        longlat: {
          latitude: customerResponse.data_body.user.customer?.geo_latitude,
          longitude: customerResponse.data_body.user.customer?.geo_longitude,
        },
      };
      const profile = customerResponse.data_body.user.profile;
      if (profile) {
        const load = async (
          value: unknown,
          length: number,
          request: (code: string) => Promise<any>,
        ) => {
          const code = String(value ?? '').replace(/\./g, '');
          if (code.length !== length || /\D/.test(code)) {
            return undefined;
          }
          try {
            return await request(code);
          } catch {
            return undefined;
          }
        };
        const [province, regency, district, village] = await Promise.all([
          load(profile.address_province_id, 2, getProvincesDetail),
          load(profile.address_city_id, 4, getRegenciesDetail),
          load(profile.address_district_id, 6, getDistrictsDetail),
          load(profile.address_village_id, 10, getVillagesDetail),
        ]);
        response = {
          ...response,
          province:
            province?.data_body.province ?? locationInitialForm.province,
          regency: regency?.data_body.regency ?? locationInitialForm.regency,
          district:
            district?.data_body.district ?? locationInitialForm.district,
          village: village?.data_body.village ?? locationInitialForm.village,
          postalCode:
            profile.address_postal_code ||
            village?.data_body.village?.postalCode ||
            '',
        };
      } else {
        response = {...locationInitialForm, ...response};
      }
      return response as LocationForm;
    },
  });

export const useUpdateLocation = (): UseMutationResult<
  CustomerResponse,
  Error,
  LocationPayload
> =>
  useMutation({
    mutationKey: getQueryKey('update-location'),
    mutationFn: (payload: LocationPayload) =>
      updateDataCompletionCustomer(payload),
  });

export const useProvinces = (
  params: ProvinceParams,
  config?: ConfigInfiniteQuery<ProvincesResponse, Province>,
) =>
  useInfiniteQuery({
    ...config,
    queryKey: getQueryKey('provinces', params),
    queryFn: ({pageParam}) =>
      getProvinces({page: pageParam as number, ...params}),
    initialPageParam: 1,
    getNextPageParam: (lastPage, AllPages) => {
      const morePagesExist =
        AllPages.length !==
        Math.ceil(
          lastPage.data_body.provinces_paginated.meta.total / params.limit!,
        );
      if (!morePagesExist) {
        return undefined;
      }

      return AllPages.length + 1;
    },
    select: data => ({
      ...data,
      pages: data.pages.flatMap(
        page => page.data_body.provinces_paginated.data,
      ),
    }),
  });

export const useRegencies = (
  params: RegenciesParams,
  config?: ConfigInfiniteQuery<RegenciesResponse, Regency>,
) =>
  useInfiniteQuery({
    ...config,
    queryKey: getQueryKey('regencies', params),
    queryFn: ({pageParam}) =>
      getRegencies({page: pageParam as number, ...params}),
    initialPageParam: 1,
    getNextPageParam: (lastPage, AllPages) => {
      const morePagesExist =
        AllPages.length !==
        Math.ceil(
          lastPage.data_body.regencies_paginated.meta.total / params.limit!,
        );
      if (!morePagesExist) {
        return undefined;
      }

      return AllPages.length + 1;
    },
    select: data => ({
      ...data,
      pages: data.pages.flatMap(
        page => page.data_body.regencies_paginated.data,
      ),
    }),
    enabled: Boolean(params.provinceCode.length),
  });

export const useDistricts = (
  params: DistrictsParams,
  config?: ConfigInfiniteQuery<DistrictsResponse, District>,
) =>
  useInfiniteQuery({
    ...config,
    queryKey: getQueryKey('districts', params),
    queryFn: ({pageParam}) =>
      getDistricts({page: pageParam as number, ...params}),
    initialPageParam: 1,
    getNextPageParam: (lastPage, AllPages) => {
      const morePagesExist =
        AllPages.length !==
        Math.ceil(
          lastPage.data_body.districts_paginated.meta.total / params.limit!,
        );
      if (!morePagesExist) {
        return undefined;
      }

      return AllPages.length + 1;
    },
    select: data => ({
      ...data,
      pages: data.pages.flatMap(
        page => page.data_body.districts_paginated.data,
      ),
    }),
    enabled: Boolean(params.regencyCode.length),
  });

export const useVillages = (
  params: VillagesParams,
  config?: ConfigInfiniteQuery<VillagesResponse, Village>,
) =>
  useInfiniteQuery({
    ...config,
    queryKey: getQueryKey('villages', params),
    queryFn: ({pageParam}) =>
      getVillages({page: pageParam as number, ...params}),
    initialPageParam: 1,
    getNextPageParam: (lastPage, AllPages) => {
      const morePagesExist =
        AllPages.length !==
        Math.ceil(
          lastPage.data_body.villages_paginated.meta.total / params.limit!,
        );
      if (!morePagesExist) {
        return undefined;
      }

      return AllPages.length + 1;
    },
    select: data => ({
      ...data,
      pages: data.pages.flatMap(page => page.data_body.villages_paginated.data),
    }),
    enabled: Boolean(params.districtCode.length),
  });

export const useBranches = (
  params: BranchesParams,
): UseQueryResult<BranchesResponse, Error> =>
  useQuery({
    queryKey: getQueryKey('branches', params),
    // With no city the server returns every active branch.
    queryFn: () => getBranches(params.all ? {} : params),
    enabled: Boolean(params.all || params.city?.length || params.city_id?.length),
  });
