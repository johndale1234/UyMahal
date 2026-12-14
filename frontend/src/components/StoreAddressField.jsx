export default function StoreAddressField({ value, onChange, idPrefix }) {
  return (
    <label className="store-address-field" htmlFor={`${idPrefix}-location`}>
      Store address
      <textarea
        id={`${idPrefix}-location`}
        name="location"
        value={value}
        onChange={event => onChange(event.target.value)}
        maxLength="255"
        placeholder="Street, barangay, town or city, province"
        required
      />
    </label>
  );
}
