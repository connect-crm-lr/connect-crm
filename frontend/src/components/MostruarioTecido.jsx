import { useCallback, useEffect, useRef, useState } from 'react';

// Painel decorativo da tela de login: um tecido do mostruário ondulando devagar, com a etiqueta da amostra.
// Girar a roda do mouse, deslizar o dedo, usar as setas do teclado ou clicar nas bolinhas troca o tecido.
// É só visual: não chama a API e não guarda nada.

const AMOSTRAS = [
  { nome: 'Tricoline Pura Xadrez', cor: 'Azul', codigo: '12', composicao: '100% algodão', gramatura: 110, tipo: 'xadrez', base: '#e9e3d7', fio: '38,58,107', alfa: 0.52, quadro: 18, risca: '122,40,54' },
  { nome: 'Tricoline Pura Xadrez', cor: 'Vermelho', codigo: '21', composicao: '100% algodão', gramatura: 110, tipo: 'xadrez', base: '#ede5d9', fio: '122,40,54', alfa: 0.56, quadro: 18, risca: '38,58,107' },
  { nome: 'Tricoline Pura Xadrez Premium', cor: 'Verde', codigo: '07', composicao: '100% algodão', gramatura: 110, tipo: 'xadrez', base: '#e8e4d7', fio: '79,107,74', alfa: 0.62, quadro: 11, risca: null },
  { nome: 'Tricoline Flame Premium', cor: 'Bege', codigo: '04', composicao: '100% algodão', gramatura: 120, tipo: 'flame', base: '#cbb898' },
  { nome: 'Tricoline Lisa com Elastano Premium', cor: 'Preto', codigo: '01', composicao: '97% algodão / 3% elastano', gramatura: 110, tipo: 'lisa', base: '#28282c', brilho: 0.17 },
  { nome: 'Tricoline Lisa com Elastano Premium', cor: 'Marinho', codigo: '09', composicao: '97% algodão / 3% elastano', gramatura: 110, tipo: 'lisa', base: '#1e2b4c', brilho: 0.15 },
];

const TRANSICAO_MS = 750;
const sorteio = (min, max) => min + Math.random() * (max - min);

// Fios finos e irregulares por cima do desenho, para o tecido não parecer um gráfico.
function trama(tc, w, h, dpr, claro, escuro) {
  for (let i = 0; i < (w * h) / 90; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    tc.fillStyle = Math.random() < 0.5 ? claro : escuro;
    if (Math.random() < 0.5) tc.fillRect(x, y, dpr * sorteio(2, 6), dpr * 0.7);
    else tc.fillRect(x, y, dpr * 0.7, dpr * sorteio(2, 6));
  }
}

// Desenha a amostra uma vez num canvas fora da tela; depois ela só é recortada em faixas.
function tecer(a, w, h, dpr) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const tc = c.getContext('2d');
  tc.fillStyle = a.base;
  tc.fillRect(0, 0, w, h);

  if (a.tipo === 'xadrez') {
    const q = Math.round(a.quadro * dpr);
    tc.fillStyle = `rgba(${a.fio},${a.alfa})`;
    for (let x = 0; x < w; x += q * 2) tc.fillRect(x, 0, q, h);
    for (let y = 0; y < h; y += q * 2) tc.fillRect(0, y, w, q);
    if (a.risca) {
      tc.fillStyle = `rgba(${a.risca},.5)`;
      for (let x = q * 3; x < w; x += q * 8) tc.fillRect(x + q / 2 - dpr * 0.6, 0, dpr * 1.2, h);
      for (let y = q * 3; y < h; y += q * 8) tc.fillRect(0, y + q / 2 - dpr * 0.6, w, dpr * 1.2);
    }
    trama(tc, w, h, dpr, 'rgba(255,255,255,.08)', 'rgba(0,0,0,.06)');
  } else if (a.tipo === 'flame') {
    // Flamê: fio com engrossamentos irregulares, na horizontal.
    for (let y = 0; y < h; y += dpr * 2.2) {
      let x = -sorteio(0, 60);
      while (x < w) {
        const l = dpr * sorteio(8, 70);
        const claro = Math.random() < 0.55;
        tc.fillStyle = claro ? `rgba(255,250,238,${sorteio(0.12, 0.3).toFixed(2)})` : `rgba(90,70,40,${sorteio(0.06, 0.16).toFixed(2)})`;
        tc.fillRect(x, y, l, dpr * sorteio(0.8, 2.2));
        x += l + dpr * sorteio(10, 90);
      }
    }
    trama(tc, w, h, dpr, 'rgba(255,255,255,.06)', 'rgba(0,0,0,.05)');
  } else {
    // Liso com elastano: trama fechada; o brilho vem das dobras (campo "brilho").
    tc.fillStyle = 'rgba(255,255,255,.035)';
    for (let y = 0; y < h; y += dpr * 2) tc.fillRect(0, y, w, dpr * 0.6);
    tc.fillStyle = 'rgba(0,0,0,.08)';
    for (let x = 0; x < w; x += dpr * 2) tc.fillRect(x, 0, dpr * 0.6, h);
    trama(tc, w, h, dpr, 'rgba(255,255,255,.05)', 'rgba(0,0,0,.08)');
  }
  return c;
}

export default function MostruarioTecido() {
  const canvasRef = useRef(null);
  const secaoRef = useRef(null);
  // Estado da animação fica em ref: muda a cada quadro e não deve renderizar o React.
  const anim = useRef({ atual: 0, anterior: -1, trans: 1, transIni: 0, mx: -1, forca: 0, desenhar: null });
  const timeoutRef = useRef(0);
  const travaRoda = useRef({ acumulado: 0, ate: 0 });
  const inicioToque = useRef(null);
  const [atual, setAtual] = useState(0);
  const [trocando, setTrocando] = useState(false);

  const trocar = useCallback((indice) => {
    const a = anim.current;
    const i = (indice + AMOSTRAS.length) % AMOSTRAS.length;
    if (i === a.atual) return;
    a.anterior = a.atual;
    a.atual = i;
    a.trans = 0;
    a.transIni = performance.now();
    if (a.desenhar) a.desenhar(performance.now());
    // A etiqueta some, troca o texto e volta.
    setTrocando(true);
    clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      setAtual(i);
      setTrocando(false);
    }, 170);
  }, []);

  // Canvas: desenho, ondulação e limpeza ao sair da tela.
  useEffect(() => {
    const cv = canvasRef.current;
    const ctx = cv.getContext('2d');
    const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const a = anim.current;
    let W = 0;
    let H = 0;
    let dpr = 1;
    let cache = [];
    let raf = 0;

    const textura = (i) => {
      if (!cache[i]) cache[i] = tecer(AMOSTRAS[i], W + Math.round(80 * dpr), H + Math.round(40 * dpr), dpr);
      return cache[i];
    };

    const desenhar = (t) => {
      if (!W || !H) return;
      if (a.trans < 1) a.trans = reduzir ? 1 : Math.min(1, (t - a.transIni) / TRANSICAO_MS);
      const k = a.trans < 0.5 ? 2 * a.trans * a.trans : 1 - (-2 * a.trans + 2) ** 2 / 2;
      const atualTex = textura(a.atual);
      const anteriorTex = a.trans < 1 && a.anterior >= 0 ? textura(a.anterior) : null;
      const brilho = (AMOSTRAS[a.atual].brilho || 0.1) * k + (anteriorTex ? (AMOSTRAS[a.anterior].brilho || 0.1) * (1 - k) : 0);
      const faixa = Math.max(2, Math.round(3 * dpr));
      const amplitude = 14 * dpr;
      const onda = W / 3.2;

      ctx.clearRect(0, 0, W, H);
      for (let x = 0; x < W; x += faixa) {
        // Dobras verticais de cortina; perto do mouse o pano ganha um pouco mais de volume.
        const fase = (x / onda) * Math.PI * 2 + t * 0.00045;
        let amp = amplitude;
        if (a.mx >= 0) {
          const d = Math.abs(x - a.mx) / (W * 0.25);
          amp += a.forca * 10 * dpr * Math.exp(-d * d);
        }
        const sx = x + Math.sin(fase) * amp + 40 * dpr;
        const sy = 20 * dpr + Math.sin(fase * 0.7 + t * 0.0003) * 6 * dpr;
        if (anteriorTex) {
          ctx.globalAlpha = 1;
          ctx.drawImage(anteriorTex, sx, sy, faixa, H, x, 0, faixa + 0.5, H);
          ctx.globalAlpha = k;
        }
        ctx.drawImage(atualTex, sx, sy, faixa, H, x, 0, faixa + 0.5, H);
        ctx.globalAlpha = 1;
        const c = Math.cos(fase);
        ctx.fillStyle = c > 0 ? `rgba(255,250,240,${(c * brilho).toFixed(3)})` : `rgba(10,14,30,${(-c * 0.26).toFixed(3)})`;
        ctx.fillRect(x, 0, faixa + 0.5, H);
      }
      // Luz suave vinda de cima, como numa loja.
      const gr = ctx.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, 'rgba(255,250,240,.10)');
      gr.addColorStop(1, 'rgba(10,14,30,.22)');
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, W, H);
    };
    a.desenhar = desenhar;

    const medir = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = Math.round(cv.clientWidth * dpr);
      H = Math.round(cv.clientHeight * dpr);
      if (!W || !H) return;
      cv.width = W;
      cv.height = H;
      cache = [];
      desenhar(performance.now());
    };

    const laco = (t) => {
      a.forca *= 0.97;
      if (!document.hidden) desenhar(t);
      raf = requestAnimationFrame(laco);
    };

    const observador = new ResizeObserver(medir);
    observador.observe(cv);
    if (!reduzir) raf = requestAnimationFrame(laco);

    return () => {
      cancelAnimationFrame(raf);
      observador.disconnect();
      a.desenhar = null;
      clearTimeout(timeoutRef.current);
    };
  }, []);

  // Roda do mouse: precisa de passive:false para não rolar a página enquanto troca o tecido.
  useEffect(() => {
    const secao = secaoRef.current;
    const aoGirar = (e) => {
      e.preventDefault();
      const trava = travaRoda.current;
      trava.acumulado += Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      const agora = performance.now();
      if (agora < trava.ate) return;
      if (Math.abs(trava.acumulado) > 40) {
        trocar(anim.current.atual + (trava.acumulado > 0 ? 1 : -1));
        trava.acumulado = 0;
        trava.ate = agora + 650;
      }
    };
    secao.addEventListener('wheel', aoGirar, { passive: false });
    return () => secao.removeEventListener('wheel', aoGirar);
  }, [trocar]);

  const aoMoverMouse = (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = canvasRef.current.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    anim.current.mx = (e.clientX - r.left) * dpr;
    anim.current.forca = Math.min(1, anim.current.forca + 0.06);
  };

  const aoTocar = (e) => {
    if (e.pointerType !== 'mouse') inicioToque.current = e.clientX;
  };

  const aoSoltar = (e) => {
    if (inicioToque.current === null) return;
    const dx = e.clientX - inicioToque.current;
    inicioToque.current = null;
    if (Math.abs(dx) > 40) trocar(anim.current.atual + (dx < 0 ? 1 : -1));
  };

  const aoTeclar = (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      trocar(anim.current.atual + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      trocar(anim.current.atual - 1);
    }
  };

  const amostra = AMOSTRAS[atual];

  return (
    <section
      ref={secaoRef}
      className="mostruario"
      aria-label="Mostruário de tecidos; use as setas do teclado para trocar"
      tabIndex={0}
      onPointerMove={aoMoverMouse}
      onPointerLeave={() => { anim.current.mx = -1; }}
      onPointerDown={aoTocar}
      onPointerUp={aoSoltar}
      onKeyDown={aoTeclar}
    >
      <canvas ref={canvasRef} className="mostruario-canvas" aria-hidden="true" />
      <div className="mostruario-costura" aria-hidden="true" />

      <div className={`etiqueta${trocando ? ' etiqueta--troca' : ''}`}>
        <div className="etiqueta-conteudo" aria-live="polite">
          <span className="etiqueta-cod">Mostruário · {amostra.cor} · cor {amostra.codigo}</span>
          <strong className="etiqueta-nome">{amostra.nome}</strong>
          <span className="etiqueta-info">
            {amostra.composicao} · {amostra.gramatura}{' '}g · largura{' '}1,50{' '}m
          </span>
        </div>
        <div className="etiqueta-pontos">
          {AMOSTRAS.map((a, i) => (
            <button
              key={`${a.nome}-${a.codigo}`}
              type="button"
              className="etiqueta-ponto"
              aria-label={`${a.nome}, ${a.cor} ${a.codigo}`}
              aria-current={i === atual ? 'true' : 'false'}
              onClick={() => trocar(i)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
