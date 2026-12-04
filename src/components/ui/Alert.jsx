import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';

const TONE = {
  error: { className: 'alert--error', Icon: ErrorOutlineRoundedIcon },
  success: { className: 'alert--success', Icon: CheckCircleOutlineRoundedIcon },
  info: { className: 'alert--info', Icon: InfoOutlinedIcon },
};

const Alert = ({ tone = 'error', onClose, children }) => {
  if (!children) return null;
  const { className, Icon } = TONE[tone] || TONE.info;
  return (
    <div className={`alert ${className}`} role="alert">
      <Icon className="alert__icon" sx={{ fontSize: 18 }} aria-hidden="true" />
      <span className="alert__body">{children}</span>
      {onClose && (
        <button
          type="button"
          className="alert__close"
          onClick={onClose}
          aria-label="Dismiss message"
          title="Dismiss"
        >
          <CloseRoundedIcon sx={{ fontSize: 16 }} aria-hidden="true" />
        </button>
      )}
    </div>
  );
};

export default Alert;
