// Animated loading spinner for buttons
export default function Spinner({ dark = false, sm = false }) {
  return <span className={`spinner ${sm ? 'spinner-sm' : ''} ${dark ? 'spinner-dark' : ''}`} />;
}
