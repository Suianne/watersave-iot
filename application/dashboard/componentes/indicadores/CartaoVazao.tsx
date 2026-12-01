import { VAZAO_MINIMA_LPM, type Telemetria } from '../../contrato'
import { formatarNumero } from '../../formatar'
import { Cartao } from '../Cartao'

interface Props {
  telemetria: Telemetria | null
  atualizado: boolean
}

export function CartaoVazao({ telemetria, atualizado }: Props) {
  const escoando = (telemetria?.vazao ?? 0) >= VAZAO_MINIMA_LPM
  const volume = telemetria?.volumeTransferido ?? null
  const semVolume = telemetria !== null && volume === null
  return (
    <Cartao titulo="Vazão" destaque={escoando ? 'info' : 'neutro'}>
      <p className={`valor ${atualizado ? '' : 'valor--desatualizado'}`} data-testid="vazao">
        {telemetria ? formatarNumero(telemetria.vazao, 1) : '--'}
        <span className="valor__unidade"> L/min</span>
      </p>
      <p className="nota">
        Total desde que o ESP32 ligou:{' '}
        {/* o YF-S201 erra cerca de 10%: duas casas seriam uma precisão que não existe */}
        <strong data-testid="volume">{volume !== null ? `${formatarNumero(volume, 1)} L` : '--'}</strong>
      </p>
      <p className="nota nota--suave">
        {semVolume ? 'O ESP32 não está enviando o volume transferido' : 'Medido pelo YF-S201 na entrada do reservatório 2'}
      </p>
    </Cartao>
  )
}
