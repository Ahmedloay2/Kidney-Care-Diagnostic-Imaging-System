export function FormField({ label, required, error, children, className = '' }) {
  return (
    <div className={className}>
      {label && (
        <label className="mb-1.5 block text-sm font-medium text-slate-700">
          {label}
          {required && <span className="ml-0.5 text-rose-600">*</span>}
        </label>
      )}
      {children}
      {error && <p className="mt-1 text-xs font-medium text-rose-600">{error}</p>}
    </div>
  );
}

export function FormInput({ label, error, className = '', ...props }) {
  return (
    <div className={className}>
      {label && (
        <label className="mb-1.5 block text-sm font-medium text-slate-700">
          {label}
        </label>
      )}
      <input
        {...props}
        className={`w-full rounded-lg border px-3.5 py-2 text-sm text-slate-900 outline-none transition ${
          error
            ? 'border-rose-400 bg-rose-50/40 focus:border-rose-600'
            : 'border-slate-300 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20'
        }`}
      />
      {error && <p className="mt-1 text-xs font-medium text-rose-600">{error}</p>}
    </div>
  );
}

export function FormSelect({
  label,
  error,
  children,
  className = '',
  ...props
}) {
  return (
    <div className={className}>
      {label && (
        <label className="mb-1.5 block text-sm font-medium text-slate-700">
          {label}
        </label>
      )}
      <select
        {...props}
        className={`w-full rounded-lg border bg-white px-3.5 py-2 text-sm text-slate-900 outline-none transition ${
          error
            ? 'border-rose-400 bg-rose-50/40 focus:border-rose-600'
            : 'border-slate-300 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20'
        }`}
      >
        {children}
      </select>
      {error && <p className="mt-1 text-xs font-medium text-rose-600">{error}</p>}
    </div>
  );
}

export default FormField;