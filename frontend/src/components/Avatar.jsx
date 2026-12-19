import { getInitials } from '../utils/formatters';

export default function Avatar({ username = 'User', color = '#2563EB', size = 'md' }) {
  return (
    <span
      className={`avatar avatar-${size}`}
      style={{ backgroundColor: color }}
      aria-hidden="true"
    >
      {getInitials(username)}
    </span>
  );
}
