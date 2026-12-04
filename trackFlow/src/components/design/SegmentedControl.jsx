// A row of mutually exclusive options. options: [{ value, label, icon? }]
// fullWidth stretches the options evenly (and stacks them on phones when stackOnMobile is set).
const SegmentedControl = ({ options, value, onChange, label, fullWidth = false, stackOnMobile = false }) => (
  <div
    role="tablist"
    aria-label={label}
    className={`rounded-lg bg-zinc-100 p-1 ${
      fullWidth
        ? `grid gap-1 ${stackOnMobile ? 'grid-cols-1 sm:grid-flow-col sm:auto-cols-fr' : 'grid-flow-col auto-cols-fr'}`
        : 'inline-flex gap-1'
    }`}
  >
    {options.map(({ value: optionValue, label: optionLabel, icon: Icon }) => {
      const active = optionValue === value;
      return (
        <button
          key={optionValue}
          type="button"
          role="tab"
          aria-selected={active}
          onClick={() => onChange(optionValue)}
          className={`inline-flex h-7 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 text-sm font-medium transition-all
            focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 ${
            active ? 'bg-white text-zinc-900 shadow-sm ring-1 ring-zinc-900/5' : 'text-zinc-500 hover:text-zinc-900'
          }`}
        >
          {Icon && <Icon className="h-4 w-4" />}
          {optionLabel}
        </button>
      );
    })}
  </div>
);

export default SegmentedControl;
