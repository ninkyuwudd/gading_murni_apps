import * as yup from 'yup';
import type {BranchSelection} from '../@types/location';

export const branchSelectionSchema = (requiredMessage: string) =>
  yup
    .mixed<BranchSelection>()
    .required(requiredMessage)
    .test(
      'selected-branch',
      requiredMessage,
      branch => typeof branch?.id === 'string' && branch.id.trim().length > 0,
    );
