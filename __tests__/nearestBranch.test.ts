import {expect, it, jest} from '@jest/globals';
import {validateYupSchema} from 'formik';
import {
  locationInitialForm,
  locationValidationSchema,
} from '../src/features/customers/profile/constans/ValidationSchema';
import {customerDataValidationSchema} from '../src/features/technicians/booking/constants/ValidationSchema';
import {locationValidationSchema as technicianLocationSchema} from '../src/features/technicians/profile/screens/constans/ValidationSchema';

jest.mock('../src/i18n/i18n.config', () => ({t: (key: string) => key}));

const location = {
  ...locationInitialForm,
  province: {code: '1', province: 'P'},
  regency: {code: '11', province: '1', regency: 'K', type: 'Kota'},
  district: {code: '111', regency: '11', district: 'D'},
  village: {code: '1111', district: '111', village: 'V', postalCode: '60111'},
  postalCode: '60111',
  fullAddress: 'Jalan Contoh',
};
const branch = {id: '071a5718-a1ce-4b80-83da-fb32c3a66888', name: 'Cabang A'};

it('submits a location with a selected branch even if optional server fields are empty', async () => {
  await expect(
    validateYupSchema(
      {
        ...location,
        nearestBranch: {
          ...branch,
          description: '',
          is_active: true,
          updated_at: null,
        },
      },
      locationValidationSchema(),
    ),
  ).resolves.toHaveProperty('nearestBranch.id', branch.id);
});

it.each([
  locationValidationSchema,
  technicianLocationSchema,
  customerDataValidationSchema,
])(
  'requires a selected ID and accepts a branch with just its ID and label',
  async schema => {
    await expect(
      schema().validateAt('nearestBranch', {nearestBranch: branch}),
    ).resolves.toEqual(branch);
    for (const nearestBranch of [
      undefined,
      null,
      {},
      {id: '', name: 'Cabang A'},
      {id: '  '},
    ]) {
      await expect(
        schema().validateAt('nearestBranch', {nearestBranch}),
      ).rejects.toMatchObject({path: 'nearestBranch'});
    }
  },
);
