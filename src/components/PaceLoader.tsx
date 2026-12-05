import { useState } from 'react';
import './PaceLoader.css';

type LoaderProps = {
  label: string;
  size?: 'screen' | 'section' | 'inline';
};

const variants = ['lift', 'pulse', 'track'] as const;

export default function PaceLoader({ label, size = 'screen' }: LoaderProps) {
  const [variant] = useState(() => variants[Math.floor(Math.random() * variants.length)]);

  return (
    <span className={`pace-loader pace-loader--${size}`} role="status">
      <span className={`pace-loader__art pace-loader__art--${variant}`} aria-hidden="true">
        {variant === 'lift' && <span className="pace-lift">
          <i /><i /><i /><i /><i />
        </span>}
        {variant === 'pulse' && <span className="pace-pulse"><i /></span>}
        {variant === 'track' && <span className="pace-track"><i /><i /><i /></span>}
      </span>
      <span className="pace-loader__label">{label}</span>
    </span>
  );
}
