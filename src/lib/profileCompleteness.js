import { SHIPS_FROM_COUNTRIES } from "../constants/shipsFromCountries";

const SHIPS_FROM_COUNTRY_SET = new Set(
  SHIPS_FROM_COUNTRIES.map((country) => String(country).trim().toLowerCase())
);

const normalizeValue = (value) => {
  if (value === undefined || value === null) return "";
  return String(value).trim();
};

const isValidCountry = (value) => {
  const normalized = normalizeValue(value).toLowerCase();
  if (!normalized) return false;
  return SHIPS_FROM_COUNTRY_SET.has(normalized);
};

export const REQUIRED_SETTINGS_FIELDS = [
  { id: "email", label: "Email", formKey: "email", userKeys: ["email"] },
  { id: "username", label: "Username", formKey: "username", userKeys: ["username"] },
  { id: "firstName", label: "First name", formKey: "firstName", userKeys: ["first_name", "firstName"] },
  { id: "lastName", label: "Last name", formKey: "lastName", userKeys: ["last_name", "lastName"] },
  { id: "phone", label: "Phone", formKey: "phone", userKeys: ["phone"] },
  {
    id: "country",
    label: "Country of residence",
    formKey: "country",
    userKeys: ["country_of_residence", "country"],
    isValid: isValidCountry,
  },
  { id: "addressLine1", label: "Address line 1", formKey: "addressLine1", userKeys: ["address_line1", "addressLine1"] },
  { id: "city", label: "City", formKey: "city", userKeys: ["city"] },
  { id: "stateRegion", label: "State / region", formKey: "stateRegion", userKeys: ["state_region", "stateRegion"] },
  { id: "postalCode", label: "Postal code", formKey: "postalCode", userKeys: ["postal_code", "postalCode"] },
];

const isFieldPopulated = (field, rawValue) => {
  const normalized = normalizeValue(rawValue);
  if (!normalized) return false;
  if (typeof field.isValid === "function") return field.isValid(normalized);
  return true;
};

const getUserFieldValue = (user, field) => {
  for (const key of field.userKeys) {
    if (Object.prototype.hasOwnProperty.call(user, key)) return user[key];
  }
  return "";
};

export const getMissingRequiredSettingsFieldsFromUser = (user) => {
  const source = user && typeof user === "object" ? user : {};
  return REQUIRED_SETTINGS_FIELDS.filter((field) => !isFieldPopulated(field, getUserFieldValue(source, field)));
};

export const getMissingRequiredSettingsFieldsFromForm = (form) => {
  const source = form && typeof form === "object" ? form : {};
  return REQUIRED_SETTINGS_FIELDS.filter((field) => !isFieldPopulated(field, source[field.formKey]));
};
