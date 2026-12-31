type Choice = { id: string; label: string };

// Native closed selects are single line. Let the selected label size the control
// on phones while leaving the entire tap target and keyboard behaviour native.
export default function NativeSelect({ label, value, options, onChange }: {
  label: string; value: string; options: Choice[]; onChange: (id: string) => void;
}) {
  return <>
    <select aria-label={label} value={value} onChange={event => onChange(event.target.value)}>
      {options.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}
    </select>
    <span className="select-value" aria-hidden="true">{options.find(option => option.id === value)?.label}</span>
  </>;
}
