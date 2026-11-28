// src/components/StationSelect.jsx
// The dropdown for choosing a Zu Peshawar BRT station, used on every page that
// needs one. When an area is given, the stations that serve that area are listed
// first under "Near <area>", followed by all the others.
//
// StationOptions renders only the <option>s, for pages that already wrap their
// own <select> (like the profile form's icon fields). StationSelect adds the
// <select> itself.

import { BRT_STATIONS, stationsForArea, stationLabel } from '../data/peshawarData';

export function StationOptions({ value, area = '', placeholder = 'Select BRT Station (Optional)' }) {
  const near = area ? stationsForArea(area) : [];
  const others = BRT_STATIONS.filter((station) => !near.includes(station));

  // Older accounts may hold a station that is no longer in the list. Keep it
  // visible so saving the form does not silently erase the user's choice.
  const legacyValue = value && !BRT_STATIONS.includes(value) ? value : null;

  return (
    <>
      <option value="">{placeholder}</option>
      {legacyValue && <option value={legacyValue}>{legacyValue}</option>}
      {near.length > 0 && (
        <optgroup label={`Near ${area}`}>
          {near.map((station) => (
            <option key={station} value={station}>
              {stationLabel(station)}
            </option>
          ))}
        </optgroup>
      )}
      <optgroup label={near.length > 0 ? 'Other stations' : 'All stations'}>
        {others.map((station) => (
          <option key={station} value={station}>
            {stationLabel(station)}
          </option>
        ))}
      </optgroup>
    </>
  );
}

export default function StationSelect({
  value,
  onChange,
  area = '',
  name = 'preferredBrtStation',
  placeholder,
  className = '',
  ...rest
}) {
  return (
    <select name={name} value={value || ''} onChange={onChange} className={className} {...rest}>
      <StationOptions value={value} area={area} placeholder={placeholder} />
    </select>
  );
}
