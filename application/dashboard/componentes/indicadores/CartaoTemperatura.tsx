import {
  EstadoSistema,
  limiarAbertura,
  limiarFechamento,
  zonaTemperatura,
  type Telemetria,
} from '../../contrato'
import { formatarNumero, formatarTemperatura } from '../../formatar'
import { TENDENCIA_ESTAVEL } from '../../indicadores'
import { Cartao } from '../Cartao'

function diferenca(graus: number): string {
  return graus < 0.05 ? 'menos de 0,1 °C' : formatarTemperatura(graus)
}

/** Onde a temperatura está em relação ao próximo acionamento, conforme o estado. */
function situacao(telemetria: Telemetria, temperatura: number): string {
  const { temperaturaAlvo: alvo, histerese } = telemetria
  const abre = limiarAbertura(alvo, histerese)
  const fecha = limiarFechamento(alvo, histerese)
  switch (telemetria.estadoSistema) {
    case EstadoSistema.INICIANDO:
      return 'Aguardando a primeira leitura válida'
    case EstadoSistema.AGUARDANDO:
      return zonaTemperatura(temperatura, alvo, histerese) === 'acima'
        ? `Chegou a ${formatarTemperatura(abre)}: a válvula abre em instantes`
        : `Faltam ${diferenca(abre - temperatura)} para abrir (${formatarTemperatura(abre)})`
    case EstadoSistema.TRANSFERINDO:
      return `Fecha quando cair a ${formatarTemperatura(fecha)} (faltam ${diferenca(Math.max(0, temperatura - fecha))})`
    case EstadoSistema.MANUAL:
      return 'Modo manual: a temperatura não comanda a válvula'
    case EstadoSistema.FALHA:
      return 'Em falha: a válvula fica fechada até resetar a falha'
  }
}

function textoTendencia(grausPorMinuto: number): string {
  if (Math.abs(grausPorMinuto) < TENDENCIA_ESTAVEL) return '→ Estável'
  const valor = `${formatarNumero(Math.abs(grausPorMinuto), 1)} °C/min`
  return grausPorMinuto > 0 ? `↑ Subindo ${valor}` : `↓ Caindo ${valor}`
}

interface Props {
  telemetria: Telemetria | null
  atualizado: boolean
  /** °C/min do último minuto; null sem leituras suficientes */
  tendencia?: number | null
}

export function CartaoTemperatura({ telemetria, atualizado, tendencia = null }: Props) {
  const temperatura = telemetria?.temperaturaAtual ?? null
  const leituraInvalida = telemetria !== null && temperatura === null

  return (
    <Cartao titulo="Temperatura atual" destaque={leituraInvalida ? 'falha' : 'neutro'}>
      <p className={`valor ${atualizado ? '' : 'valor--desatualizado'}`} data-testid="temperatura-atual">
        {temperatura === null ? (
          '--'
        ) : (
          <>
            {formatarNumero(temperatura, 1)}
            <span className="valor__unidade"> °C</span>
          </>
        )}
      </p>
      {leituraInvalida && <p className="nota nota--falha">Leitura inválida do DS18B20</p>}
      {telemetria && temperatura !== null && atualizado && <p className="nota">{situacao(telemetria, temperatura)}</p>}
      {telemetria && (
        <p className="nota nota--suave">
          Abre em ≥ {formatarTemperatura(limiarAbertura(telemetria.temperaturaAlvo, telemetria.histerese))} · fecha
          em ≤ {formatarTemperatura(limiarFechamento(telemetria.temperaturaAlvo, telemetria.histerese))}
        </p>
      )}
      {atualizado && temperatura !== null && tendencia !== null && (
        <p className="nota nota--suave" data-testid="tendencia">
          {textoTendencia(tendencia)}
        </p>
      )}
    </Cartao>
  )
}
