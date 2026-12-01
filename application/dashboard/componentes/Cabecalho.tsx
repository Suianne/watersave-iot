import { formatarTempoDecorrido } from '../formatar'
import type { StatusConexao } from '../transporte/tipos'
import { Logo } from './Icones'

const TEXTO_CONEXAO: Record<StatusConexao, string> = {
  conectando: 'API: conectando…',
  conectado: 'API online',
  desconectado: 'API offline',
  erro: 'API com erro',
}

const SELO_CONEXAO: Record<StatusConexao, string> = {
  conectando: 'aviso',
  conectado: 'ok',
  desconectado: 'falha',
  erro: 'falha',
}

interface Props {
  conexao: { status: StatusConexao; detalhe?: string }
  dispositivoOnline: boolean
  ultimaAtualizacao: number | null
  agora: number
  aoAbrirConfiguracoes: () => void
}

export function Cabecalho({
  conexao,
  dispositivoOnline,
  ultimaAtualizacao,
  agora,
  aoAbrirConfiguracoes,
}: Props) {
  // com a API fora do ar o dashboard não tem como saber se o ESP32 está enviando
  const semInformacao = conexao.status !== 'conectado'

  return (
    <header className="cabecalho">
      <div className="marca">
        <Logo className="marca__icone" />
        <div>
          <h1 className="marca__nome">
            WaterSave <span className="marca__sufixo">IoT</span>
          </h1>
          <p className="marca__descricao">Transferência de água controlada por temperatura</p>
        </div>
      </div>

      <div className="cabecalho__status" role="status" aria-live="polite">
        <span className={`selo selo--${SELO_CONEXAO[conexao.status]}`} title={conexao.detalhe}>
          {TEXTO_CONEXAO[conexao.status]}
        </span>
        {semInformacao ? (
          <span className="selo selo--neutro">ESP32 sem informação</span>
        ) : (
          <span className={`selo selo--${dispositivoOnline ? 'ok' : 'falha'}`}>
            ESP32 {dispositivoOnline ? 'online' : 'offline'}
          </span>
        )}
        {ultimaAtualizacao === null ? (
          <span className="selo selo--neutro">Sem dados ainda</span>
        ) : (
          !dispositivoOnline && (
            <span className="selo selo--neutro">Último dado {formatarTempoDecorrido(agora - ultimaAtualizacao)}</span>
          )
        )}
      </div>

      <div className="cabecalho__acoes">
        <button type="button" className="botao" onClick={aoAbrirConfiguracoes}>
          Conexão
        </button>
      </div>
    </header>
  )
}
