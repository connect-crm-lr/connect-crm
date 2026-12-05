import { useId } from 'react';

// Símbolo do Connect CRM: três botões de roupa ligados por um pesponto (costura tracejada).
// "tamanho" é a largura em px; a altura acompanha a proporção.
// "cor" pinta botões e costura; "furos" é a cor dos furos dos botões (normalmente a cor do fundo).
// Com "animar", a costura se desenha uma vez ao aparecer (desligado para quem pede menos movimento, ver index.css).
export default function LogoConnect({ tamanho = 56, cor = '#efe9df', furos = '#1f2f58', animar = false, className }) {
  const idMascara = useId();
  const caminho = 'M92 170 L180 40 L270 160 Z';
  const pontos = [[180, 40], [92, 170], [270, 160]];

  return (
    <svg
      className={className}
      width={tamanho}
      height={(tamanho * 176) / 222}
      viewBox="70 18 222 176"
      fill="none"
      role="img"
      aria-label="Connect CRM"
    >
      {animar && (
        <defs>
          <mask id={idMascara} maskUnits="userSpaceOnUse" x="0" y="0" width="360" height="300">
            <path className="logo-costura-guia" d={caminho} pathLength="1" stroke="#fff" strokeWidth="14" />
          </mask>
        </defs>
      )}

      <path
        d={caminho}
        stroke={cor}
        strokeWidth="5"
        strokeDasharray="12 9"
        strokeLinecap="round"
        mask={animar ? `url(#${idMascara})` : undefined}
      />

      {pontos.map(([x, y]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
          <circle r="17" fill={cor} />
          <circle r="12.5" stroke={furos} strokeOpacity="0.35" strokeWidth="1.4" />
          <circle cx="-4" r="2.6" fill={furos} />
          <circle cx="4" r="2.6" fill={furos} />
        </g>
      ))}
    </svg>
  );
}
