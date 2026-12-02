import { useEffect, useId, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChartColumn, Filter, MessageCircle, Receipt, Ruler, Users } from 'lucide-react';
import LogoConnect from '../components/LogoConnect';
import './Apresentacao.css';

// Página pública de apresentação do Connect CRM (rota /apresentacao).
// É só conteúdo estático: não chama a API e não usa login.
// No topo, a logo se costura conforme a página rola, sobre um tecido índigo ondulando.

const RECURSOS = [
  { icone: Users, titulo: 'Clientes e preferências', texto: 'Ficha completa de cada cliente, com tags como "Linho" ou "Moda Festa" para saber o que oferecer a quem.' },
  { icone: Filter, titulo: 'Funil de negociações', texto: 'Cada conversa vira um cartão: Primeiro contato, Mostruário enviado, Aguardando resposta, Fechada ou Perdida.' },
  { icone: Ruler, titulo: 'Estoque em metros', texto: 'Saldo por tecido e cor, entradas registradas e alerta quando um tecido passa abaixo de 20 metros.' },
  { icone: Receipt, titulo: 'Pedidos de venda', texto: 'Pedido com vários itens do estoque, marcado como pago ou cancelado; cancelar devolve a metragem.' },
  { icone: MessageCircle, titulo: 'WhatsApp por link', texto: 'Um clique abre a conversa com o cliente e uma mensagem pronta, sem copiar número.' },
  { icone: ChartColumn, titulo: 'Painel do dia', texto: 'Pendências de hoje, negociações por etapa, vendas do período e tecidos com estoque baixo.' },
];

// Telas ilustrativas: clientes fictícios e tecidos do mostruário real.
const ETAPAS = [
  { nome: 'Primeiro contato', cor: 'var(--cinza-etapa)', cartoes: [['Ateliê Flor de Linho', 'Goiânia · GO'], ['Loja Bela Moda', 'Anápolis · GO']] },
  { nome: 'Mostruário enviado', cor: 'var(--indigo-3)', cartoes: [['Confecções Araújo', 'Trindade · GO'], ['Ateliê Dona Rosa', 'Goiânia · GO']] },
  { nome: 'Aguardando resposta', cor: 'var(--ocre)', cartoes: [['Moda Infantil Cia', 'Aparecida · GO']] },
  { nome: 'Fechada', cor: 'var(--musgo)', cartoes: [['Camisaria Central', 'Goiânia · GO']] },
  { nome: 'Perdida', cor: 'var(--vinho)', cartoes: [['Boutique Lume', 'Senador Canedo · GO']] },
];

const ESTOQUE = [
  ['Tricoline Pura Xadrez', 'Azul · 12', 86],
  ['Tricoline Pura Xadrez', 'Vermelho · 21', 42],
  ['Tricoline Flame Premium', 'Bege · 04', 63],
  ['Tricoline Lisa c/ Elastano', 'Preto · 01', 14],
  ['Tricoline Pura Xadrez Premium', 'Verde · 07', 9],
];

const NUMEROS = [
  ['5', 'etapas no funil, do primeiro contato ao fechamento', ''],
  ['20 m', 'abaixo disso, o tecido entra em alerta de estoque baixo', 'ap-num--vinho'],
  ['1 clique', 'para abrir o WhatsApp com a mensagem pronta', 'ap-num--musgo'],
  ['0', 'vendas de metragem que não existe no estoque', ''],
];

const faixa = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));
const suave = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

// Tricoline índigo do fundo: desenhado uma vez, depois recortado em faixas que ondulam.
function tecerIndigo(w, h, dpr) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const tc = c.getContext('2d');
  const q = Math.round(22 * dpr);
  tc.fillStyle = '#22335f';
  tc.fillRect(0, 0, w, h);
  tc.fillStyle = 'rgba(239,233,223,.16)';
  for (let x = 0; x < w; x += q * 2) tc.fillRect(x, 0, q, h);
  for (let y = 0; y < h; y += q * 2) tc.fillRect(0, y, w, q);
  tc.fillStyle = 'rgba(176,72,90,.42)';
  for (let x = q * 3; x < w; x += q * 8) tc.fillRect(x + q / 2 - dpr * 0.6, 0, dpr * 1.2, h);
  for (let y = q * 3; y < h; y += q * 8) tc.fillRect(0, y + q / 2 - dpr * 0.6, w, dpr * 1.2);
  for (let i = 0; i < (w * h) / 90; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    tc.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.08)';
    const l = dpr * (2 + Math.random() * 4);
    if (Math.random() < 0.5) tc.fillRect(x, y, l, dpr * 0.7);
    else tc.fillRect(x, y, dpr * 0.7, l);
  }
  return c;
}

function Botao({ x, y, className }) {
  return (
    <g className={className} data-x={x} data-y={y} transform={`translate(${x} ${y})`}>
      <circle r="15" fill="#efe9df" />
      <circle r="11" stroke="#1f2f58" strokeOpacity="0.35" strokeWidth="1.2" fill="none" />
      <circle cx="-3.6" r="2.3" fill="#1f2f58" />
      <circle cx="3.6" r="2.3" fill="#1f2f58" />
    </g>
  );
}

export default function Apresentacao() {
  const idMascara = useId();
  const heroRef = useRef(null);
  const navRef = useRef(null);
  const canvasRef = useRef(null);
  const marcaRef = useRef(null);
  const guiaRef = useRef(null);
  const agulhaRef = useRef(null);
  const noRef = useRef(null);
  const nomeRef = useRef(null);
  const veuRef = useRef(null);
  const dicaRef = useRef(null);
  const tituloRef = useRef(null);
  const subRef = useRef(null);
  const ctasRef = useRef(null);
  const paginaRef = useRef(null);

  const caminho = 'M92 170 L180 40 L270 160 Z';

  // Costura da logo acompanhando a rolagem do topo da página.
  useEffect(() => {
    const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const guia = guiaRef.current;
    const L = guia.getTotalLength();
    guia.style.strokeDasharray = `${L} ${L}`;
    const botoes = [...marcaRef.current.querySelectorAll('.ap-botao')];
    const revelaveis = [[tituloRef, 0.74, 0.86], [subRef, 0.8, 0.92], [ctasRef, 0.86, 0.98]];

    const costurar = (p) => {
      botoes.forEach((b, i) => {
        const t = suave(faixa(p, i * 0.04, 0.1 + i * 0.04));
        b.setAttribute('transform', `translate(${b.dataset.x} ${b.dataset.y}) scale(${0.4 + 0.6 * t})`);
        b.style.opacity = t;
      });
      const c = faixa(p, 0.12, 0.6);
      const d = L * suave(c);
      guia.style.strokeDashoffset = L - d;
      const pt = guia.getPointAtLength(Math.max(0.01, d));
      const pa = guia.getPointAtLength(Math.max(0, d - 1.5));
      const ang = (Math.atan2(pt.y - pa.y, pt.x - pa.x) * 180) / Math.PI;
      agulhaRef.current.setAttribute('transform', `translate(${pt.x} ${pt.y}) rotate(${ang}) translate(0 ${Math.sin((d / 6.5) * Math.PI) * 3})`);
      agulhaRef.current.style.opacity = c > 0 && c < 1 ? 1 : 0;
      const k = faixa(p, 0.6, 0.7);
      noRef.current.setAttribute('r', 15 + k * 14);
      noRef.current.setAttribute('opacity', k > 0 && k < 1 ? (1 - k) * 0.8 : 0);
      const n = suave(faixa(p, 0.64, 0.76));
      nomeRef.current.setAttribute('opacity', n);
      nomeRef.current.setAttribute('transform', `translate(0 ${(1 - n) * 10})`);
      revelaveis.forEach(([ref, a, b]) => {
        const t = suave(faixa(p, a, b));
        ref.current.style.opacity = t;
        ref.current.style.transform = `translateY(${(1 - t) * 14}px)`;
        ref.current.style.pointerEvents = t > 0.5 ? 'auto' : 'none';
        // Enquanto está invisível, o bloco não pode receber foco do teclado (Tab).
        ref.current.style.visibility = t > 0.02 ? 'visible' : 'hidden';
      });
      dicaRef.current.style.opacity = 1 - faixa(p, 0.02, 0.12);
      veuRef.current.style.opacity = 0.75 + faixa(p, 0.55, 0.9) * 0.25;
    };

    const progresso = () => {
      const r = heroRef.current.getBoundingClientRect();
      const total = r.height - Math.min(window.innerHeight, r.height);
      return total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 1;
    };

    let pedido = 0;
    const aoRolar = () => {
      if (pedido) return;
      pedido = requestAnimationFrame(() => {
        pedido = 0;
        costurar(reduzir ? 1 : progresso());
        navRef.current.classList.toggle('ap-nav--solida', window.scrollY > heroRef.current.offsetHeight - 80);
      });
    };

    costurar(reduzir ? 1 : progresso());
    window.addEventListener('scroll', aoRolar, { passive: true });
    window.addEventListener('resize', aoRolar);
    return () => {
      cancelAnimationFrame(pedido);
      window.removeEventListener('scroll', aoRolar);
      window.removeEventListener('resize', aoRolar);
    };
  }, []);

  // Tecido índigo do fundo do topo.
  useEffect(() => {
    const cv = canvasRef.current;
    const ctx = cv.getContext('2d');
    const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 0;
    let H = 0;
    let dpr = 1;
    let tex = null;
    let raf = 0;
    let visivel = true;

    const pano = (t) => {
      if (!W || !H || !tex) return;
      const f = Math.max(2, Math.round(3 * dpr));
      const A = 16 * dpr;
      const onda = W / 2.6;
      ctx.clearRect(0, 0, W, H);
      for (let x = 0; x < W; x += f) {
        const fase = (x / onda) * Math.PI * 2 + t * 0.0003;
        const sx = x + Math.sin(fase) * A + 40 * dpr;
        const sy = 20 * dpr + Math.sin(fase * 0.7 + t * 0.0002) * 6 * dpr;
        ctx.drawImage(tex, sx, sy, f, H, x, 0, f + 0.5, H);
        const c = Math.cos(fase);
        ctx.fillStyle = c > 0 ? `rgba(255,250,240,${(c * 0.06).toFixed(3)})` : `rgba(5,8,20,${(-c * 0.3).toFixed(3)})`;
        ctx.fillRect(x, 0, f + 0.5, H);
      }
    };

    const medir = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = Math.round(cv.clientWidth * dpr);
      H = Math.round(cv.clientHeight * dpr);
      if (!W || !H) return;
      cv.width = W;
      cv.height = H;
      tex = tecerIndigo(W + Math.round(80 * dpr), H + Math.round(40 * dpr), dpr);
      pano(performance.now());
    };

    const laco = (t) => {
      if (visivel && !document.hidden) pano(t);
      raf = requestAnimationFrame(laco);
    };

    const observador = new ResizeObserver(medir);
    observador.observe(cv);
    const io = new IntersectionObserver((es) => { visivel = es[0].isIntersecting; });
    io.observe(heroRef.current);
    if (!reduzir) raf = requestAnimationFrame(laco);
    return () => {
      cancelAnimationFrame(raf);
      observador.disconnect();
      io.disconnect();
    };
  }, []);

  // Seções sobem suavemente quando aparecem.
  useEffect(() => {
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('ap-visto');
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    paginaRef.current.querySelectorAll('.ap-sobe').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className="ap" ref={paginaRef}>
      <header className="ap-nav" ref={navRef}>
        <a className="ap-nav-logo" href="#topo">
          <LogoConnect tamanho={38} />
          Connect CRM
        </a>
        <nav className="ap-nav-links" aria-label="Seções">
          <a href="#problema">O problema</a>
          <a href="#funcionalidades">Funcionalidades</a>
          <a href="#para-quem">Para quem</a>
          <a href="#sobre">Sobre</a>
        </nav>
        <Link className="ap-btn ap-btn--contorno" to="/login">Entrar</Link>
      </header>

      <section className="ap-hero" id="topo" ref={heroRef}>
        <div className="ap-palco">
          <canvas className="ap-tecido" ref={canvasRef} aria-hidden="true" />
          <div className="ap-veu" ref={veuRef} />
          <div className="ap-cena">
            <svg className="ap-marca" ref={marcaRef} viewBox="0 0 360 300" role="img" aria-label="Logo Connect CRM">
              <defs>
                <mask id={idMascara} maskUnits="userSpaceOnUse" x="0" y="0" width="360" height="300">
                  <path ref={guiaRef} d={caminho} fill="none" stroke="#fff" strokeWidth="9" />
                </mask>
              </defs>
              <path d={caminho} fill="none" stroke="#efe9df" strokeOpacity="0.14" strokeWidth="1" strokeDasharray="2 5" />
              <path d={caminho} fill="none" stroke="#efe9df" strokeWidth="2.6" strokeDasharray="7 6" strokeLinecap="round" mask={`url(#${idMascara})`} />
              <Botao className="ap-botao" x={92} y={170} />
              <Botao className="ap-botao" x={180} y={40} />
              <Botao className="ap-botao" x={270} y={160} />
              <g ref={agulhaRef}>
                <path d="M-22 0 L14 0" stroke="#efe9df" strokeWidth="1.7" strokeLinecap="round" />
                <ellipse cx="-17" rx="3" ry="1.1" fill="none" stroke="#efe9df" strokeWidth="0.9" />
              </g>
              <circle ref={noRef} cx="92" cy="170" r="15" fill="none" stroke="#efe9df" strokeWidth="1.5" opacity="0" />
              <text ref={nomeRef} x="180" y="250" textAnchor="middle" fontFamily="Cormorant Garamond, Georgia, serif" fontWeight="600" fontSize="46" fill="#efe9df" opacity="0">
                Connect <tspan fill="#c9d3ee">CRM</tspan>
              </text>
            </svg>
            <div className="ap-chamada">
              <h1 className="ap-revela" ref={tituloRef}>O CRM de quem vende tecido</h1>
              <p className="ap-revela" ref={subRef}>
                Clientes, negociações, estoque em metros e pedidos num lugar só, para o vendedor autônomo que atende pelo WhatsApp.
              </p>
              <div className="ap-acoes ap-revela" ref={ctasRef}>
                <Link className="ap-btn ap-btn--vinho" to="/login">Acessar o sistema</Link>
                <a className="ap-btn ap-btn--contorno" href="#funcionalidades">Conhecer as funções</a>
              </div>
            </div>
          </div>
          <div className="ap-dica" ref={dicaRef}>Role para costurar<i /></div>
        </div>
      </section>

      <section className="ap-band ap-trama" id="problema">
        <div className="ap-wrap">
          <h2 className="ap-sobe">Hoje, a venda fica espalhada</h2>
          <p className="ap-intro ap-sobe">
            O revendedor autônomo atende lojas, ateliês e confecções sozinho. As informações de cada cliente ficam divididas em três lugares, e nenhum deles conversa com o outro.
          </p>
          <div className="ap-retalhos">
            <div className="ap-retalho ap-sobe"><span className="ap-rot">Planilha</span><h3>Estoque calculado à mão</h3><p>A metragem de cada tecido e cor depende de lembrar de atualizar a planilha depois de cada venda.</p></div>
            <div className="ap-retalho ap-sobe"><span className="ap-rot">Caderno</span><h3>Retornos que se perdem</h3><p>O "te ligo semana que vem" fica anotado em papel, e o cliente esfria sem ninguém perceber.</p></div>
            <div className="ap-retalho ap-sobe"><span className="ap-rot">WhatsApp</span><h3>Conversas sem histórico</h3><p>O que cada cliente pediu, gostou ou recusou fica perdido no meio de centenas de mensagens.</p></div>
          </div>
          <p className="ap-ponte ap-sobe">O Connect CRM costura essas três pontas num sistema só.</p>
        </div>
      </section>

      <hr className="ap-costura-h" />

      <section className="ap-band ap-papel" id="funcionalidades">
        <div className="ap-wrap">
          <h2 className="ap-sobe">Tudo o que a rotina de um revendedor pede</h2>
          <p className="ap-intro ap-sobe">Nada de módulos de empresa grande. Só o que faz diferença no dia a dia de quem vende tecido por metro.</p>
          <div className="ap-recursos">
            {RECURSOS.map(({ icone: Icone, titulo, texto }) => (
              <div className="ap-recurso ap-sobe" key={titulo}>
                <span className="ap-recurso-icone"><Icone size={24} strokeWidth={1.6} /></span>
                <div><h3>{titulo}</h3><p>{texto}</p></div>
              </div>
            ))}
          </div>
          <div className="ap-telas">
            <div className="ap-janela ap-sobe">
              <div className="ap-janela-topo">Funil de negociações <span>arraste os cartões entre as etapas</span></div>
              <div className="ap-funil">
                {ETAPAS.map((e) => (
                  <div className="ap-col" key={e.nome}>
                    <h4>{e.nome}<span>{e.cartoes.length}</span></h4>
                    {e.cartoes.map(([nome, cidade]) => (
                      <div className="ap-cartao" style={{ '--c': e.cor }} key={nome}>{nome}<small>{cidade}</small></div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
            <div className="ap-janela ap-janela--estreita ap-sobe">
              <div className="ap-janela-topo">Estoque <span>em metros, por tecido e cor</span></div>
              <div className="ap-scroll">
                <table className="ap-tabela">
                  <thead><tr><th>Tecido</th><th>Cor</th><th className="ap-num">Metragem</th></tr></thead>
                  <tbody>
                    {ESTOQUE.map(([tecido, cor, m]) => (
                      <tr className={m < 20 ? 'ap-baixo' : ''} key={`${tecido}-${cor}`}>
                        <td>{tecido}</td>
                        <td className="ap-nowrap">{cor}</td>
                        <td className="ap-num">
                          {m} m{m < 20 && <span className="ap-alerta">baixo</span>}
                          <div className="ap-metro"><i style={{ width: `${m}%` }} /></div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          <p className="ap-nota">Telas ilustrativas, com clientes fictícios e tecidos do mostruário real.</p>
        </div>
      </section>

      <section className="ap-band ap-trama" id="para-quem">
        <div className="ap-wrap ap-duas">
          <div>
            <h2 className="ap-sobe">Feito para o vendedor autônomo de tecidos</h2>
            <p className="ap-sobe ap-suave">Quem trabalha sozinho não tem tempo nem estrutura para um CRM de grande empresa. O Connect CRM é simples de propósito.</p>
            <ul className="ap-lista ap-sobe">
              <li>Atende lojas, ateliês e confecções</li>
              <li>Fecha a maior parte das vendas pelo WhatsApp</li>
              <li>Vende por metro e só o que tem em estoque</li>
              <li>Precisa lembrar de quem retornar, e quando</li>
            </ul>
          </div>
          <div>
            <div className="ap-numeros ap-sobe">
              {NUMEROS.map(([n, t, cls]) => (
                <div key={n}><b className={cls}>{n}</b><span>{t}</span></div>
              ))}
            </div>
            <div className="ap-feito ap-sobe" id="sobre">
              <p><strong>Desenvolvido com um revendedor de verdade.</strong> Os requisitos foram levantados com o revendedor da LR Representações, e o sistema passou por teste de aceitação com ele em 22/11/2026.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="ap-band ap-fim">
        <div className="ap-wrap">
          <h2 className="ap-sobe">Suas vendas, bem costuradas</h2>
          <p className="ap-sobe">Entre com o seu acesso para ver clientes, negociações e estoque do dia.</p>
          <div className="ap-acoes ap-sobe">
            <Link className="ap-btn ap-btn--vinho" to="/login">Acessar o sistema</Link>
            <a className="ap-btn ap-btn--contorno" href="#funcionalidades">Rever as funções</a>
          </div>
        </div>
      </section>

      <footer className="ap-rodape">
        <div className="ap-wrap">
          <span><b>Connect CRM</b> · desenvolvido para a LR Representações</span>
          <span>© {new Date().getFullYear()} Connect CRM. Todos os direitos reservados.</span>
        </div>
      </footer>
    </div>
  );
}
