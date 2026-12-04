const Button = ({ variant = 'primary', block = false, loading = false, children, disabled, ...props }) => (
  <button
    className={`btn btn--${variant} ${block ? 'btn--block' : ''}`}
    disabled={disabled || loading}
    {...props}
  >
    {loading ? 'Please wait…' : children}
  </button>
);

export default Button;
