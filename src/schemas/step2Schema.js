/**
 * Zod schema for Step 2 — Personal Info.
 * Age 21 to 65 accepted (exactly 21 passes, under 21 blocks).
 * Aadhaar must be 12 digits with a valid Verhoeff checksum.
 */

import { z } from 'zod';
import {
  calculateAge,
  isValidAadhaar,
  isValidMobile,
  isValidName,
} from '../utils/validators.js';

const nameField = (label) =>
  z
    .string({ error: `${label} is required` })
    .min(1, `${label} is required`)
    .min(2, `${label} must be at least 2 characters`)
    .refine(isValidName, `${label} can only contain letters, spaces and hyphens`);

export const step2Schema = z.object({
  firstName: nameField('First name'),
  lastName: nameField('Last name'),
  dob: z
    .string({ error: 'Date of birth is required' })
    .min(1, 'Date of birth is required')
    .refine((value) => {
      const age = calculateAge(value);
      return age !== null && age >= 21;
    }, 'You must be at least 21 years old to apply')
    .refine((value) => {
      const age = calculateAge(value);
      return age !== null && age <= 65;
    }, 'Applicant must be 65 years or younger'),
  gender: z.enum(['male', 'female', 'other'], {
    error: 'Please select your gender',
  }),
  maritalStatus: z.enum(['single', 'married', 'divorced', 'widowed'], {
    error: 'Please select your marital status',
  }),
  fatherName: nameField("Father's name"),
  motherName: nameField("Mother's name"),
  mobile: z
    .string({ error: 'Mobile number is required' })
    .min(1, 'Mobile number is required')
    .refine(isValidMobile, 'Enter a valid 10-digit mobile number starting with 6, 7, 8 or 9'),
  email: z
    .string({ error: 'Email is required' })
    .min(1, 'Email is required')
    .email('Enter a valid email address'),
  aadhaar: z
    .string({ error: 'Aadhaar number is required' })
    .min(1, 'Aadhaar number is required')
    .refine(isValidAadhaar, 'Enter a valid 12-digit Aadhaar number'),
});

export const step2Defaults = {
  firstName: '',
  lastName: '',
  dob: '',
  gender: '',
  maritalStatus: '',
  fatherName: '',
  motherName: '',
  mobile: '',
  email: '',
  aadhaar: '',
};
