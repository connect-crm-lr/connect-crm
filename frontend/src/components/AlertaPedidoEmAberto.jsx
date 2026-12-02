import { formatarData, formatarDinheiro } from '../utils/formatadores';

// Banner "Este cliente tem pedido em aberto" da ficha do cliente.
// "resumo" = { quantidade, valorTotal, numeroCompras, dataUltimaCompra }, calculado a partir de GET /pedidos.
// Sem pedido em aberto (resumo null), não aparece.
export default function AlertaPedidoEmAberto({ resumo }) {
  if (!resumo) return null;

  const historico = resumo.numeroCompras > 0
    ? ` - já comprou ${resumo.numeroCompras}x, a última em ${formatarData(resumo.dataUltimaCompra)}`
    : '';
  return (
    <div style={styles.banner}>
      Este cliente tem {resumo.quantidade} {resumo.quantidade === 1 ? 'pedido' : 'pedidos'} em aberto — {formatarDinheiro(resumo.valorTotal)}{historico}
    </div>
  );
}

const styles = {
  banner: {
    backgroundColor: 'var(--ocre-fundo)', borderLeft: '3px solid var(--ocre)', color: 'var(--texto)', padding: '0.75rem 1rem',
    fontSize: '0.9375rem', marginBottom: '1.25rem', fontWeight: '600',
  },
};
