import { descreverEstado, EstadoSistema, NOME_ESTADO, type Telemetria } from '../../contrato'
import { Cartao } from '../Cartao'
import { Icone, type NomeIcone } from '../Icones'

const VISUAL_ESTADO: Record<EstadoSistema, { classe: string; icone: NomeIcone }> = {
  [EstadoSistema.INICIANDO]: { classe: 'neutro', icone: 'energia' },
  [EstadoSistema.AGUARDANDO]: { classe: 'ok', icone: 'check' },
  [EstadoSistema.TRANSFERINDO]: { classe: 'info', icone: 'seta' },
  [EstadoSistema.MANUAL]: { classe: 'aviso', icone: 'chave' },
  [EstadoSistema.FALHA]: { classe: 'falha', icone: 'alerta' },
}

interface Props {
  telemetria: Telemetria | null
  atualizado: boolean
  dispositivoOnline: boolean
}

export function CartaoSistema({ telemetria, atualizado, dispositivoOnline }: Props) {
  if (!telemetria) {
    return (
      <Cartao titulo="Estado do sistema" className="cartao-estado estado--neutro">
        <div className="estado__pilula">
          <Icone nome="relogio" />
          <p className="estado__nome" data-testid="estado-sistema">
            Aguardando dados
          </p>
        </div>
        <p className="nota nota--suave">Nenhuma telemetria recebida do ESP32 ainda.</p>
      </Cartao>
    )
  }

  const { classe, icone } = VISUAL_ESTADO[telemetria.estadoSistema]
  return (
    <Cartao titulo="Estado do sistema" className={`cartao-estado estado--${classe}`}>
      <div className={`estado__pilula ${atualizado ? '' : 'valor--desatualizado'}`}>
        <Icone nome={icone} />
        <p className="estado__nome" data-testid="estado-sistema">
          {NOME_ESTADO[telemetria.estadoSistema]}
        </p>
      </div>
      <p className="estado__descricao">{descreverEstado(telemetria)}</p>
      {(!dispositivoOnline || !atualizado) && (
        <p className="nota nota--aviso nota--com-icone">
          <Icone nome="relogio" tamanho={16} />
          Último estado conhecido: o ESP32 não está enviando dados agora.
        </p>
      )}
    </Cartao>
  )
}
