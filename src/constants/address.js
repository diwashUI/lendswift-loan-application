/**
 * Address constants for Step 4.
 *
 * The brief says a 6-digit PIN triggers a City/State lookup, but names
 * no lookup API or dataset (open question in docs/architecture.md),
 * and this app is client-side only, so there is no postal API to call.
 * The lookup below is a built-in sample of well-known head post
 * office PINs: it covers the brief's test case (110001, New Delhi)
 * and the major metros. A PIN outside the sample is not an error:
 * the applicant types the city and state by hand instead, and the
 * step says so under the PIN field.
 */

export const INDIAN_STATES = [
  'Andaman and Nicobar Islands',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Lakshadweep',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];

/** PIN -> { city, state } for the built-in sample lookup. */
export const PIN_LOOKUP = {
  110001: { city: 'New Delhi', state: 'Delhi' },
  110002: { city: 'New Delhi', state: 'Delhi' },
  122001: { city: 'Gurugram', state: 'Haryana' },
  141001: { city: 'Ludhiana', state: 'Punjab' },
  160001: { city: 'Chandigarh', state: 'Chandigarh' },
  180001: { city: 'Jammu', state: 'Jammu and Kashmir' },
  190001: { city: 'Srinagar', state: 'Jammu and Kashmir' },
  201301: { city: 'Noida', state: 'Uttar Pradesh' },
  226001: { city: 'Lucknow', state: 'Uttar Pradesh' },
  248001: { city: 'Dehradun', state: 'Uttarakhand' },
  282001: { city: 'Agra', state: 'Uttar Pradesh' },
  302001: { city: 'Jaipur', state: 'Rajasthan' },
  380001: { city: 'Ahmedabad', state: 'Gujarat' },
  390001: { city: 'Vadodara', state: 'Gujarat' },
  395001: { city: 'Surat', state: 'Gujarat' },
  400001: { city: 'Mumbai', state: 'Maharashtra' },
  411001: { city: 'Pune', state: 'Maharashtra' },
  452001: { city: 'Indore', state: 'Madhya Pradesh' },
  462001: { city: 'Bhopal', state: 'Madhya Pradesh' },
  500001: { city: 'Hyderabad', state: 'Telangana' },
  530001: { city: 'Visakhapatnam', state: 'Andhra Pradesh' },
  560001: { city: 'Bengaluru', state: 'Karnataka' },
  570001: { city: 'Mysuru', state: 'Karnataka' },
  600001: { city: 'Chennai', state: 'Tamil Nadu' },
  641001: { city: 'Coimbatore', state: 'Tamil Nadu' },
  682001: { city: 'Kochi', state: 'Kerala' },
  695001: { city: 'Thiruvananthapuram', state: 'Kerala' },
  700001: { city: 'Kolkata', state: 'West Bengal' },
  751001: { city: 'Bhubaneswar', state: 'Odisha' },
  781001: { city: 'Guwahati', state: 'Assam' },
  800001: { city: 'Patna', state: 'Bihar' },
  834001: { city: 'Ranchi', state: 'Jharkhand' },
};

/** `{ city, state }` for a known PIN, or null when it is not in the sample. */
export function lookupPin(pin) {
  if (typeof pin !== 'string' || !/^[0-9]{6}$/.test(pin)) return null;
  return PIN_LOOKUP[pin] ?? null;
}
