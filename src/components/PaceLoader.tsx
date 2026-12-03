import './PaceLoader.css';

type LoaderProps = {
  label: string;
  size?: 'screen' | 'section' | 'inline';
};

export default function PaceLoader({ label, size = 'screen' }: LoaderProps) {
  return (
    <span className={`pace-loader pace-loader--${size}`} role="status">
      <svg className="pace-loader__track" viewBox="0 0 72 44" aria-hidden="true">
        <rect className="pace-loader__lane" x="3" y="3" width="66" height="38" rx="19" />
        <rect className="pace-loader__lane" x="8" y="8" width="56" height="28" rx="14" />
        <rect className="pace-loader__runner" x="3" y="3" width="66" height="38" rx="19" pathLength="100" />
        <path fill="currentColor" d="M39 12 29 24h6l-2 8 11-13h-7z" />
      </svg>
      <span className="pace-loader__label">{label}</span>
    </span>
  );
}
