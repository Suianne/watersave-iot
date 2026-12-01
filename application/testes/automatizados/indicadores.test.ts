// Indicadores deduzidos do histórico: transferência atual/última e tendência da temperatura.

import { describe, expect, it } from 'vitest'
import { EstadoSistema, type Telemetria } from '../../dashboard/contrato'
import { adicionarPontos, pontoDaTelemetria, reduzir, type PontoHistorico } from '../../dashboard/historico'
import { analisarTransferencias, tendenciaTemperatura } from '../../dashboard/indicadores'

function telemetria(parcial: Partial<Telemetria> = {}): Telemetria {
  return {
    temperaturaAtual: 30,
    temperaturaAlvo: 35,
    histerese: 2,
    vazao: 0,
    volumeTransferido: 0,
    valvulaAberta: false,
    estadoSistema: EstadoSistema.AGUARDANDO,
    alerta: '',
    ...parcial,
  }
}

/** uma leitura a cada 2 s: [aberta?, volume] */
function historicoDe(leituras: [boolean, number | null][], inicio = 0): PontoHistorico[] {
  return adicionarPontos(
    [],
    leituras.map(([aberta, volume], indice) =>
      pontoDaTelemetria(inicio + indice * 2000, telemetria({ valvulaAberta: aberta, volumeTransferido: volume })),
    ),
  )
}

describe('transferências (períodos de válvula aberta)', () => {
  it('sem válvula aberta no histórico não há transferência', () => {
    expect(analisarTransferencias(historicoDe([[false, 0], [false, 0]]))).toEqual({ atual: null, ultima: null })
  })

  it('em andamento: o início é a última leitura fechada e o volume conta a partir dela', () => {
    const { atual, ultima } = analisarTransferencias(historicoDe([[false, 1], [false, 1], [true, 1.2], [true, 1.5]]))
    expect(atual).toEqual({ inicio: 2000, primeiraAberta: 4000, fim: null, volume: expect.closeTo(0.5) })
    expect(ultima).toBeNull()
  })

  it('encerrada: duração e volume vão até a primeira leitura fechada', () => {
    const { atual, ultima } = analisarTransferencias(
      historicoDe([[false, 0], [true, 0.2], [true, 0.4], [false, 0.5], [false, 0.5]]),
    )
    expect(atual).toBeNull()
    expect(ultima).toEqual({ inicio: 0, primeiraAberta: 2000, fim: 6000, volume: expect.closeTo(0.5) })
  })

  it('guarda a anterior enquanto uma nova está em andamento', () => {
    const { atual, ultima } = analisarTransferencias(
      historicoDe([[false, 0], [true, 1], [false, 2], [true, 2], [true, 3]]),
    )
    expect(atual?.inicio).toBe(4000)
    expect(ultima?.fim).toBe(4000)
  })

  it('aberta desde a primeira leitura: início desconhecido', () => {
    const { atual } = analisarTransferencias(historicoDe([[true, 3], [true, 3.2]]))
    expect(atual?.inicio).toBeNull()
    expect(atual?.primeiraAberta).toBe(0)
  })

  it('depois de um buraco de comunicação o início fica desconhecido', () => {
    const antes = historicoDe([[false, 0], [true, 0.1]])
    const depois = historicoDe([[true, 2], [true, 2.2]], 60_000)
    const { atual } = analisarTransferencias(adicionarPontos(antes, depois))
    expect(atual?.inicio).toBeNull()
    expect(atual?.primeiraAberta).toBe(60_000)
  })

  it('volume desconhecido quando o ESP32 reinicia no meio (o volume volta a zero) ou não envia o volume', () => {
    expect(analisarTransferencias(historicoDe([[false, 5], [true, 0.1]])).atual?.volume).toBeNull()
    expect(analisarTransferencias(historicoDe([[false, null], [true, null]])).atual?.volume).toBeNull()
  })

  it('aceita pontos salvos antes de existir o campo volume', () => {
    const antigo = historicoDe([[false, 0], [true, 1]]).map(({ volume: _volume, ...resto }) => resto)
    expect(analisarTransferencias(antigo).atual?.volume).toBeNull()
  })
})

describe('tendência da temperatura', () => {
  function rampa(graus: (segundos: number) => number, duracaoS = 60): PontoHistorico[] {
    const pontos = []
    for (let s = 0; s <= duracaoS; s += 2) pontos.push(pontoDaTelemetria(s * 1000, telemetria({ temperaturaAtual: graus(s) })))
    return adicionarPontos([], pontos)
  }

  it('calcula °C/min pela inclinação das leituras do último minuto', () => {
    expect(tendenciaTemperatura(rampa((s) => 30 + s / 60))).toBeCloseTo(1)
    expect(tendenciaTemperatura(rampa((s) => 40 - s / 30))).toBeCloseTo(-2)
  })

  it('sem leituras suficientes não arrisca um valor', () => {
    expect(tendenciaTemperatura(rampa((s) => 30 + s, 10))).toBeNull()
    expect(tendenciaTemperatura([])).toBeNull()
  })
})

describe('redução de pontos dos gráficos', () => {
  it('mantém as leituras em que a válvula mudou', () => {
    const leituras: [boolean, number][] = Array.from({ length: 1000 }, (_, indice) => [indice >= 501 && indice < 777, 0])
    const reduzido = reduzir(historicoDe(leituras), 100)
    const instantes = reduzido.map((ponto) => ponto.t)
    for (const indice of [500, 501, 776, 777]) expect(instantes).toContain(indice * 2000)
  })
})
