// Indicadores que o ESP32 não envia e o dashboard deduz do histórico completo de leituras.

import { VAZAO_MINIMA_LPM } from './contrato'
import { ehLacuna, type PontoHistorico } from './historico'

/** Um período de válvula aberta. */
export interface Transferencia {
  /** última leitura com a válvula fechada antes de abrir; null quando o histórico não registrou a abertura */
  inicio: number | null
  /** primeira leitura com a válvula aberta */
  primeiraAberta: number
  /** primeira leitura com a válvula fechada depois; null enquanto continua aberta */
  fim: number | null
  /** L transferidos; null sem o volume ou se o ESP32 reiniciou no meio (o volume voltou a zero) */
  volume: number | null
}

export interface Transferencias {
  atual: Transferencia | null
  ultima: Transferencia | null
}

function volumeEntre(de: PontoHistorico, ate: PontoHistorico): number | null {
  const inicial = de.volume ?? null
  const final = ate.volume ?? null
  if (inicial === null || final === null || final < inicial) return null
  return final - inicial
}

/** Primeiro índice do trecho contínuo (sem lacuna) de válvula aberta que termina em `fim`. */
function comecoDoTrecho(historico: PontoHistorico[], fim: number): number {
  let indice = fim
  while (indice > 0 && historico[indice - 1].valvula === 1) indice--
  return indice
}

function montar(historico: PontoHistorico[], primeiro: number, ultimoAberto: number): Transferencia {
  const antes = historico[primeiro - 1]
  const depois = historico[ultimoAberto + 1]
  // lacunas têm valvula null: um buraco de comunicação deixa o início ou o fim desconhecido
  const abriuNoHistorico = antes?.valvula === 0
  const fechou = depois?.valvula === 0
  const referencia = abriuNoHistorico ? antes : historico[primeiro]
  return {
    inicio: abriuNoHistorico ? antes.t : null,
    primeiraAberta: historico[primeiro].t,
    fim: depois === undefined ? null : fechou ? depois.t : historico[ultimoAberto].t,
    volume: volumeEntre(referencia, fechou ? depois : historico[ultimoAberto]),
  }
}

/**
 * Transferência em andamento e a última encerrada. O início é a última leitura fechada antes
 * de abrir: o tempo aberto sai até 2 s maior que o do firmware, nunca menor.
 */
export function analisarTransferencias(historico: PontoHistorico[]): Transferencias {
  let atual: Transferencia | null = null
  let indice = historico.length - 1
  if (indice >= 0 && historico[indice].valvula === 1) {
    const primeiro = comecoDoTrecho(historico, indice)
    atual = montar(historico, primeiro, indice)
    indice = primeiro - 1
  }
  while (indice >= 0 && historico[indice].valvula !== 1) indice--
  const ultima = indice >= 0 ? montar(historico, comecoDoTrecho(historico, indice), indice) : null
  return { atual, ultima }
}

/**
 * Válvula aberta sem vazão medida há `duracaoMs` ou mais. É uma observação do painel: a proteção
 * equivalente do firmware (SEM_FLUXO_VALVULA_ABERTA) está desativada desde 28/11/2026.
 */
export function semVazaoComValvulaAberta(historico: PontoHistorico[], duracaoMs = 6000): boolean {
  const ultimo = historico.at(-1)
  if (!ultimo || ultimo.valvula !== 1) return false
  for (let indice = historico.length - 1; indice >= 0; indice--) {
    const ponto = historico[indice]
    if (ponto.valvula !== 1 || ponto.vazao === null || ponto.vazao >= VAZAO_MINIMA_LPM) return false
    if (ultimo.t - ponto.t >= duracaoMs) return true
  }
  return false
}

/** abaixo disso, em °C/min, a temperatura é considerada estável */
export const TENDENCIA_ESTAVEL = 0.3

/**
 * °C/min pela reta de mínimos quadrados das leituras do último minuto. null sem ao menos
 * 8 leituras válidas cobrindo 30 s, ou se houve buraco de comunicação nesse intervalo.
 */
export function tendenciaTemperatura(historico: PontoHistorico[], janelaMs = 60_000): number | null {
  const ultimo = historico.at(-1)
  if (!ultimo) return null
  const pontos: { t: number; temperatura: number }[] = []
  for (let indice = historico.length - 1; indice >= 0; indice--) {
    const ponto = historico[indice]
    if (ultimo.t - ponto.t > janelaMs || ehLacuna(ponto)) break
    if (ponto.temperatura !== null) pontos.push({ t: ponto.t, temperatura: ponto.temperatura })
  }
  if (pontos.length < 8 || ultimo.t - pontos[pontos.length - 1].t < 30_000) return null

  const mediaT = pontos.reduce((soma, ponto) => soma + ponto.t, 0) / pontos.length
  const mediaTemperatura = pontos.reduce((soma, ponto) => soma + ponto.temperatura, 0) / pontos.length
  let numerador = 0
  let denominador = 0
  for (const ponto of pontos) {
    numerador += (ponto.t - mediaT) * (ponto.temperatura - mediaTemperatura)
    denominador += (ponto.t - mediaT) ** 2
  }
  return denominador === 0 ? null : (numerador / denominador) * 60_000
}
