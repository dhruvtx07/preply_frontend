const Input = ({ id, label, hint, error, ...props }) => (
  <div className="field">
    {label && <label htmlFor={id}>{label}</label>}
    <input id={id} className="input" {...props} />
    {hint && !error && <span className="field__hint">{hint}</span>}
    {error && <span className="field__hint" style={{ color: 'var(--color-danger)' }}>{error}</span>}
  </div>
);

export default Input;
