import { descreverAlerta, type Telemetria } from '../contrato'
import { Icone } from './Icones'

interface Props {
  telemetria: Telemetria | null
  dispositivoOnline: boolean
  dadosAtualizados: boolean
  /** antes da primeira telemetria não há o que avisar */
  jaRecebeuDados: boolean
  /** motivo da falha de conexão com a API, quando houver */
  falhaApi?: string
}

export function BannerStatus({ telemetria, dispositivoOnline, dadosAtualizados, jaRecebeuDados, falhaApi }: Props) {
  const alerta = telemetria?.alerta ? descreverAlerta(telemetria.alerta) : null
  const semConexao = jaRecebeuDados && (!dispositivoOnline || !dadosAtualizados)

  if (!alerta && !semConexao && !falhaApi) return null

  return (
    <div className="banners">
      {alerta && (
        <div className={`banner banner--${alerta.nivel}`} role="alert">
          <Icone nome="alerta" tamanho={24} />
          <p>
            <strong>{alerta.titulo}.</strong> {alerta.mensagem}
          </p>
        </div>
      )}
      {falhaApi && (
        <div className="banner banner--aviso" role="status">
          <Icone nome="alerta" tamanho={24} />
          <p>
            <strong>Sem conexão com a API.</strong> {falhaApi}
          </p>
        </div>
      )}
      {semConexao && (
        <div className="banner banner--aviso" role="status">
          <Icone nome="relogio" tamanho={24} />
          <p>
            <strong>{dispositivoOnline ? 'Dados desatualizados.' : 'ESP32 offline.'}</strong> Se o ESP32 estiver
            ligado, o controle e as proteções continuam nele. Os valores abaixo são os últimos recebidos.
          </p>
        </div>
      )}
    </div>
  )
}
