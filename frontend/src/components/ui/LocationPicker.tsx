import { useMemo } from 'react';
import { City, Country, State } from 'country-state-city';
import { PaginatedSelect } from './PaginatedSelect';

export interface LocationValue {
  countryCode: string;
  countryName: string;
  stateCode: string;
  stateName: string;
  cityName: string;
}

export interface LocationPickerProps {
  value: LocationValue;
  onChange: (next: LocationValue) => void;
  disabled?: boolean;
}

export function LocationPicker({ value, onChange, disabled = false }: LocationPickerProps) {
  const countries = useMemo(() => Country.getAllCountries(), []);
  const states = useMemo(
    () => (value.countryCode ? State.getStatesOfCountry(value.countryCode) : []),
    [value.countryCode]
  );
  const cities = useMemo(
    () =>
      value.countryCode && value.stateCode
        ? City.getCitiesOfState(value.countryCode, value.stateCode)
        : [],
    [value.countryCode, value.stateCode]
  );

  const countryOptions = useMemo(
    () => countries.map((c) => ({ value: c.isoCode, label: c.name })),
    [countries]
  );

  const stateOptions = useMemo(
    () => states.map((s) => ({ value: s.isoCode, label: s.name })),
    [states]
  );

  const cityOptions = useMemo(
    () => cities.map((c) => ({ value: c.name, label: c.name })),
    [cities]
  );

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <PaginatedSelect
        id="event-country"
        label="Country"
        placeholder="Select country"
        disabled={disabled}
        options={countryOptions}
        value={value.countryCode}
        onChange={(code) => {
          const found = countries.find((c) => c.isoCode === code);
          onChange({
            countryCode: code,
            countryName: found?.name ?? '',
            stateCode: '',
            stateName: '',
            cityName: '',
          });
        }}
      />

      <PaginatedSelect
        id="event-state"
        label="State"
        placeholder={value.countryCode ? 'Select state' : 'Select country first'}
        disabled={disabled || !value.countryCode || states.length === 0}
        options={stateOptions}
        value={value.stateCode}
        onChange={(code) => {
          const found = states.find((s) => s.isoCode === code);
          onChange({
            ...value,
            stateCode: code,
            stateName: found?.name ?? '',
            cityName: '',
          });
        }}
      />

      <PaginatedSelect
        id="event-city"
        label="City"
        placeholder={value.stateCode ? 'Select city' : 'Select state first'}
        disabled={disabled || !value.stateCode || cities.length === 0}
        options={cityOptions}
        value={value.cityName}
        onChange={(cityName) => {
          onChange({
            ...value,
            cityName,
          });
        }}
      />
    </div>
  );
}
