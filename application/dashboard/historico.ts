import { LIMITE_DADOS_ATUALIZADOS_S, limiarAbertura, limiarFechamento, type Telemetria } from './contrato'

export interface PontoHistorico {
  t: number
  temperatura: number | null
  /** alvo - histerese (limite de abertura) */
  alvo: number | null
  /** alvo - 2*histerese (limite de fechamento) */
  fecha: number | null
  vazao: number | null
  /** 1 = válvula aberta, 0 = fechada (área sombreada nos gráficos) */
  valvula: number | null
  /** L acumulados desde que o ESP32 ligou; ausente nos pontos salvos antes de 01/12/2026 */
  volume?: number | null
}

/** ~3 h de dados a cada 2 s */
export const MAX_PONTOS = 6000
export const MAX_PONTOS_GRAFICO = 600

export function pontoDaTelemetria(instante: number, telemetria: Telemetria): PontoHistorico {
  return {
    t: instante,
    temperatura: telemetria.temperaturaAtual,
    alvo: limiarAbertura(telemetria.temperaturaAlvo, telemetria.histerese),
    fecha: limiarFechamento(telemetria.temperaturaAlvo, telemetria.histerese),
    vazao: telemetria.vazao,
    valvula: telemetria.valvulaAberta ? 1 : 0,
    volume: telemetria.volumeTransferido,
  }
}

function lacuna(instante: number): PontoHistorico {
  return { t: instante, temperatura: null, alvo: null, fecha: null, vazao: null, valvula: null, volume: null }
}

export function ehLacuna(ponto: PontoHistorico): boolean {
  return ponto.temperatura === null && ponto.vazao === null && ponto.alvo === null
}

/**
 * Acrescenta um ponto. Se o ESP32 ficou sem enviar dados (queda de Wi-Fi), insere uma
 * lacuna para o gráfico mostrar o buraco em vez de ligar os pontos com uma reta.
 */
export function adicionarPonto(historico: PontoHistorico[], ponto: PontoHistorico): PontoHistorico[] {
  return adicionarPontos(historico, [ponto])
}

/** Acrescenta vários pontos em ordem cronológica, como o histórico carregado da API. */
export function adicionarPontos(historico: PontoHistorico[], pontos: PontoHistorico[]): PontoHistorico[] {
  const novo = [...historico]
  for (const ponto of pontos) {
    const ultimo = novo.at(-1)
    // a API devolve de novo leituras que já estão no histórico salvo no navegador
    if (ultimo !== undefined && ponto.t <= ultimo.t) continue
    if (ultimo !== undefined && ponto.t - ultimo.t > LIMITE_DADOS_ATUALIZADOS_S * 1000) novo.push(lacuna(ultimo.t + 1))
    novo.push(ponto)
  }
  if (novo.length === historico.length) return historico
  return novo.length > MAX_PONTOS ? novo.slice(novo.length - MAX_PONTOS) : novo
}

/** janelaMs = null mostra tudo */
export function filtrarJanela(historico: PontoHistorico[], janelaMs: number | null, agora: number): PontoHistorico[] {
  if (janelaMs === null) return historico
  const inicio = agora - janelaMs
  return historico.filter((ponto) => ponto.t >= inicio)
}

/**
 * Reduz a quantidade de pontos para o gráfico continuar leve, sem perder as lacunas
 * nem os pontos em que a válvula mudou (senão a faixa de válvula aberta se desloca).
 */
export function reduzir(historico: PontoHistorico[], maxPontos = MAX_PONTOS_GRAFICO): PontoHistorico[] {
  if (historico.length <= maxPontos) return historico
  const passo = Math.ceil(historico.length / maxPontos)
  const valvulaMudou = (a: number, b: number) =>
    a >= 0 && b < historico.length && historico[a].valvula !== historico[b].valvula
  return historico.filter(
    (ponto, indice) =>
      indice % passo === 0 ||
      indice === historico.length - 1 ||
      ehLacuna(ponto) ||
      valvulaMudou(indice - 1, indice) ||
      valvulaMudou(indice, indice + 1),
  )
}
