import { Link } from 'react-router-dom';
import LayersRoundedIcon from '@mui/icons-material/LayersRounded';

/**
 * Brand wordmark + icon mark used across navigation and auth layouts.
 */
const Brand = ({ to = '/', light = false, className = '', onClick }) => (
  <Link
    to={to}
    className={`brand ${light ? 'brand--light' : ''} ${className}`.trim()}
    aria-label="PrepLy home"
    onClick={onClick}
  >
    <span className="brand__mark" aria-hidden="true">
      <LayersRoundedIcon sx={{ fontSize: 18 }} />
    </span>
    <span className="brand__word">
      Prep<span className="brand__accent">Ly</span>
    </span>
  </Link>
);

export default Brand;
