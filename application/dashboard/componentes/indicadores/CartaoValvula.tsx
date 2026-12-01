import { EstadoSistema, TEMPO_MAXIMO_ABERTA_S, type Telemetria } from '../../contrato'
import { formatarDuracao, formatarHora, formatarNumero } from '../../formatar'
import type { Transferencia, Transferencias } from '../../indicadores'
import { Cartao } from '../Cartao'

/** a partir daqui o tempo aberto aparece como aviso */
const AVISO_ANTES_DO_LIMITE_S = 30
const LIMITE = formatarDuracao(TEMPO_MAXIMO_ABERTA_S * 1000)

function descreverControle(estado: EstadoSistema): string {
  switch (estado) {
    case EstadoSistema.MANUAL:
      return 'Controle manual pelo dashboard'
    case EstadoSistema.FALHA:
      return 'Bloqueada fechada por falha'
    case EstadoSistema.INICIANDO:
      return 'Fechada durante a inicialização'
    default:
      return 'Controle automático por temperatura'
  }
}

function litros(volume: number | null): string | null {
  return volume === null ? null : `${formatarNumero(volume, 1)} L`
}

function EmAndamento({ atual, ate, atualizado }: { atual: Transferencia; ate: number; atualizado: boolean }) {
  const aberta = ate - (atual.inicio ?? atual.primeiraAberta)
  const segundos = aberta / 1000
  const volume = litros(atual.volume)
  const perto = segundos >= TEMPO_MAXIMO_ABERTA_S - AVISO_ANTES_DO_LIMITE_S

  if (!atualizado) {
    return (
      <p className="nota nota--suave">
        Último dado às {formatarHora(ate)}: aberta há {formatarDuracao(aberta)}. Se continuar aberta, o ESP32 fecha
        sozinho ao completar {LIMITE}.
      </p>
    )
  }

  if (atual.inicio === null) {
    return (
      <>
        <p className="nota">Aberta há pelo menos {formatarDuracao(aberta)} (início não registrado)</p>
        {volume && <p className="nota">Desde então: {volume}</p>}
      </>
    )
  }

  return (
    <>
      <p className="nota nota--tempo">
        Aberta há <strong>{formatarDuracao(aberta)}</strong> de {LIMITE}
      </p>
      <div
        className={`limite ${perto ? 'limite--aviso' : ''}`}
        role="progressbar"
        aria-label={`Tempo aberta em relação ao limite de segurança de ${LIMITE}`}
        aria-valuemin={0}
        aria-valuemax={TEMPO_MAXIMO_ABERTA_S}
        aria-valuenow={Math.min(TEMPO_MAXIMO_ABERTA_S, Math.round(segundos))}
      >
        <div className="limite__barra" style={{ width: `${Math.min(100, (segundos / TEMPO_MAXIMO_ABERTA_S) * 100)}%` }} />
      </div>
      {segundos >= TEMPO_MAXIMO_ABERTA_S ? (
        <p className="nota nota--aviso">Limite atingido: o ESP32 deve fechar a válvula agora.</p>
      ) : perto ? (
        <p className="nota nota--aviso">
          Faltam {formatarDuracao((TEMPO_MAXIMO_ABERTA_S - segundos) * 1000)} para o limite de segurança
        </p>
      ) : (
        <p className="nota nota--suave">Se passar de {LIMITE} aberta, o ESP32 fecha a válvula e entra em falha.</p>
      )}
      {volume && <p className="nota">Nesta transferência: {volume}</p>}
    </>
  )
}

function Ultima({ ultima }: { ultima: Transferencia }) {
  if (ultima.fim === null) return null
  const volume = litros(ultima.volume)
  if (ultima.inicio === null) {
    return <p className="nota nota--suave">Última transferência terminou às {formatarHora(ultima.fim)} (início não registrado)</p>
  }
  const duracao = formatarDuracao(ultima.fim - ultima.inicio)
  return (
    <p className="nota nota--suave">
      Última transferência: {volume ? `${volume} em ${duracao}` : duracao} (fechou às {formatarHora(ultima.fim)})
    </p>
  )
}

interface Props {
  telemetria: Telemetria | null
  atualizado?: boolean
  transferencias?: Transferencias
  /** instante da última telemetria: o tempo aberto para de contar quando os dados param de chegar */
  ate?: number
  /** válvula aberta sem vazão medida há alguns segundos */
  semVazao?: boolean
}

export function CartaoValvula({
  telemetria,
  atualizado = true,
  transferencias = { atual: null, ultima: null },
  ate = Date.now(),
  semVazao = false,
}: Props) {
  const aberta = telemetria?.valvulaAberta ?? false
  const { atual, ultima } = transferencias
  return (
    <Cartao titulo="Válvula solenoide" destaque={!telemetria ? 'neutro' : aberta ? 'info' : 'neutro'}>
      <p className={`valor valor--com-indicador ${atualizado ? '' : 'valor--desatualizado'}`} data-testid="estado-valvula">
        <span className={`luz ${telemetria ? (aberta ? 'luz--aberta' : 'luz--fechada') : ''}`} aria-hidden="true" />
        {telemetria ? (aberta ? 'Aberta' : 'Fechada') : '--'}
      </p>
      {telemetria && <p className="nota">{descreverControle(telemetria.estadoSistema)}</p>}
      {telemetria && aberta && atual && <EmAndamento atual={atual} ate={ate} atualizado={atualizado} />}
      {telemetria && aberta && atualizado && semVazao && (
        <p className="nota nota--aviso">Sem vazão medida: confira a bomba, a mangueira e o sensor (observação do painel).</p>
      )}
      {telemetria && !aberta && telemetria.alerta === 'TEMPO_MAXIMO_EXCEDIDO' && (
        <p className="nota nota--aviso">Fechada pela proteção de {LIMITE}.</p>
      )}
      {telemetria && !aberta && (ultima ? <Ultima ultima={ultima} /> : <p className="nota nota--suave">Nenhuma transferência no histórico.</p>)}
    </Cartao>
  )
}
