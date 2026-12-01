import { useState, type FormEvent } from 'react'
import { FAIXA_TEMPERATURA_ALVO, limiarAbertura, limiarFechamento, type Telemetria } from '../../contrato'
import { formatarNumero, formatarTemperatura } from '../../formatar'
import { validarTemperaturaAlvo, type Disponibilidade } from '../../intertravamentos'
import { Cartao } from '../Cartao'
import { Icone } from '../Icones'

/** "abre em X e fecha em Y" para um alvo: a válvula nunca age no alvo em si */
function limiares(alvo: number, histerese: number): string {
  return `abre em ${formatarTemperatura(limiarAbertura(alvo, histerese))} e fecha em ${formatarTemperatura(limiarFechamento(alvo, histerese))}`
}

interface Props {
  telemetria: Telemetria | null
  disponibilidade: Disponibilidade
  /** valor enviado que o ESP32 ainda não confirmou */
  valorPendente: number | null
  aoEnviar: (valor: number) => void
}

export function CartaoAlvo({ telemetria, disponibilidade, valorPendente, aoEnviar }: Props) {
  const [entrada, setEntrada] = useState('')
  const [erro, setErro] = useState<string | null>(null)

  function enviar(evento: FormEvent) {
    evento.preventDefault()
    const resultado = validarTemperaturaAlvo(entrada)
    if (!resultado.ok) {
      setErro(resultado.erro)
      return
    }
    setErro(null)
    setEntrada('')
    aoEnviar(resultado.valor)
  }

  const { min, max } = FAIXA_TEMPERATURA_ALVO
  const previa = telemetria && entrada ? validarTemperaturaAlvo(entrada) : null

  return (
    <Cartao titulo="Temperatura-alvo" className="cartao-alvo">
      <div className="alvo__linha">
        <p className="valor valor--alvo" data-testid="temperatura-alvo">
          {telemetria ? (
            <>
              {formatarNumero(telemetria.temperaturaAlvo, 1)}
              <span className="valor__unidade"> °C</span>
            </>
          ) : (
            '--'
          )}
        </p>
        <p className="nota nota--suave">Histerese: {telemetria ? `${formatarNumero(telemetria.histerese)} °C` : '--'}</p>
      </div>
      {telemetria && (
        <p className="nota">A válvula {limiares(telemetria.temperaturaAlvo, telemetria.histerese)}.</p>
      )}
      <form className="form-alvo" onSubmit={enviar} noValidate>
        <label className="visualmente-oculto" htmlFor="novo-alvo">
          Nova temperatura-alvo em °C
        </label>
        <input
          id="novo-alvo"
          className="campo__entrada"
          inputMode="decimal"
          autoComplete="off"
          placeholder={`${min} a ${max} °C`}
          value={entrada}
          disabled={!disponibilidade.permitido}
          onChange={(evento) => setEntrada(evento.target.value)}
        />
        <button type="submit" className="botao botao--primario" disabled={!disponibilidade.permitido || !entrada}>
          Aplicar
        </button>
      </form>
      {previa?.ok && telemetria && (
        <p className="nota nota--suave">
          Com {formatarTemperatura(previa.valor)}: {limiares(previa.valor, telemetria.histerese)}.
        </p>
      )}
      {erro && (
        <p className="nota nota--falha nota--com-icone" role="alert">
          <Icone nome="alerta" tamanho={16} />
          {erro}
        </p>
      )}
      {valorPendente !== null && (
        <p className="nota" role="status">
          Enviando {formatarTemperatura(valorPendente)}, aguardando o ESP32…
        </p>
      )}
      {!disponibilidade.permitido && <p className="nota nota--suave">{disponibilidade.motivo}</p>}
    </Cartao>
  )
}
