import './PaceLoader.css';

type LoaderProps = {
  label: string;
  size?: 'screen' | 'section' | 'inline';
};

function Stride({ far = false }: { far?: boolean }) {
  return (
    <g className={far ? 'sprinter-far' : undefined}>
      <g className="sprinter-thigh">
        <path d="M35 32l9 10" strokeWidth="5.6" />
        <path className="sprinter-shin" d="M44 42l-5 11 4 1" strokeWidth="4" />
      </g>
      <path className="sprinter-arm" d="M43 20l-6 9 8 2" strokeWidth="3.7" />
    </g>
  );
}

export default function PaceLoader({ label, size = 'screen' }: LoaderProps) {
  return (
    <span className={`pace-loader pace-loader--${size}`} role="status">
      <svg className="pace-loader__art" viewBox="10 5 52 54" aria-hidden="true">
        <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <Stride far />
          <path d="M34 33q2-9 9-14" strokeWidth="8" />
          <path className="sprinter-singlet" d="m37 25 4 2" strokeWidth="2.4" />
          <circle cx="47" cy="12.5" r="4.5" fill="currentColor" stroke="none" />
          <Stride />
        </g>
      </svg>
      <span className="pace-loader__label">{label}</span>
    </span>
  );
}
