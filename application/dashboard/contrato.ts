// Contrato de dados entre o firmware do ESP32 e o dashboard.
// A versão para o grupo está em docs/contrato-de-dados.md: se mudar algo aqui, atualize lá também.

import { formatarTemperatura } from './formatar'

export const EstadoSistema = {
  INICIANDO: 0,
  AGUARDANDO: 1,
  TRANSFERINDO: 2,
  MANUAL: 3,
  FALHA: 4,
} as const
export type EstadoSistema = (typeof EstadoSistema)[keyof typeof EstadoSistema]

export const Comando = {
  PARADA_EMERGENCIA: 1,
  RESETAR_FALHA: 2,
  MODO_MANUAL: 3,
  MODO_AUTOMATICO: 4,
  ABRIR_VALVULA: 5,
  FECHAR_VALVULA: 6,
} as const
export type Comando = (typeof Comando)[keyof typeof Comando]

export interface Telemetria {
  /** °C; null quando a leitura é inválida (ex.: -127 do DS18B20 desconectado) */
  temperaturaAtual: number | null
  /** °C; a válvula abre quando temperaturaAtual >= temperaturaAlvo - histerese */
  temperaturaAlvo: number
  /** °C; fecha quando temperaturaAtual <= temperaturaAlvo - 2*histerese */
  histerese: number
  /** L/min */
  vazao: number
  /** litros transferidos desde a inicialização do ESP32; null quando o firmware não envia */
  volumeTransferido: number | null
  valvulaAberta: boolean
  estadoSistema: EstadoSistema
  /** código do alerta ativo (ver ALERTAS); "" quando não há alerta */
  alerta: string
}

/** Código 7 da API: só atualiza a temperatura-alvo. Não é um botão: vem do cartão da temperatura-alvo. */
export const COMANDO_ATUALIZAR_ALVO = 7

/** o ESP32 envia a telemetria para a API a cada 2 s */
export const INTERVALO_PUBLICACAO_S = 2
/** sem telemetria por mais que isso, os dados são considerados desatualizados */
export const LIMITE_DADOS_ATUALIZADOS_S = 10
/** aberta por mais que isso, o firmware fecha a válvula e entra em falha (ServiceConfig::MAX_OPEN_TIME_MS) */
export const TEMPO_MAXIMO_ABERTA_S = 120
/** L/min; abaixo disso o firmware considera que não há fluxo (ServiceConfig::MIN_FLOW_WHEN_OPEN_LPM) */
export const VAZAO_MINIMA_LPM = 0.2
/** o YF-S201 suporta no máximo 80 °C: a faixa deixa margem */
export const FAIXA_TEMPERATURA_ALVO = { min: 20, max: 70 }
export const FAIXA_LEITURA_VALIDA = { min: -10, max: 100 }
export const DS18B20_DESCONECTADO = -127

export const NOME_ESTADO: Record<EstadoSistema, string> = {
  [EstadoSistema.INICIANDO]: 'Iniciando',
  [EstadoSistema.AGUARDANDO]: 'Aguardando temperatura',
  [EstadoSistema.TRANSFERINDO]: 'Transferindo água',
  [EstadoSistema.MANUAL]: 'Modo manual',
  [EstadoSistema.FALHA]: 'Falha',
}

/** O que o estado significa agora, com os limiares da telemetria. */
export function descreverEstado(telemetria: Telemetria): string {
  const { temperaturaAlvo: alvo, histerese } = telemetria
  const limite = `${TEMPO_MAXIMO_ABERTA_S / 60} min`
  switch (telemetria.estadoSistema) {
    case EstadoSistema.INICIANDO:
      return 'O ESP32 acabou de ligar. Válvula fechada até a primeira leitura válida.'
    case EstadoSistema.AGUARDANDO:
      return `Válvula fechada e bomba desligada. Abre quando a temperatura chegar a ${formatarTemperatura(limiarAbertura(alvo, histerese))}.`
    case EstadoSistema.TRANSFERINDO:
      return `Válvula aberta e bomba ligada. Fecha quando a temperatura cair a ${formatarTemperatura(limiarFechamento(alvo, histerese))}. Se ficar aberta mais de ${limite}, o ESP32 fecha e entra em falha.`
    case EstadoSistema.MANUAL:
      return `Automático desligado: a válvula só muda por comando e a bomba acompanha. O limite de ${limite} aberta continua valendo.`
    case EstadoSistema.FALHA:
      return telemetria.alerta
        ? `Proteção atuou (${descreverAlerta(telemetria.alerta).titulo.toLowerCase()}): válvula fechada e bomba desligada. Resolva a causa e resete a falha.`
        : 'Proteção atuou: válvula fechada e bomba desligada. Resolva a causa e resete a falha.'
  }
}

export const NOME_COMANDO: Record<Comando, string> = {
  [Comando.PARADA_EMERGENCIA]: 'Parada de emergência',
  [Comando.RESETAR_FALHA]: 'Resetar falha',
  [Comando.MODO_MANUAL]: 'Modo manual',
  [Comando.MODO_AUTOMATICO]: 'Modo automático',
  [Comando.ABRIR_VALVULA]: 'Abrir válvula',
  [Comando.FECHAR_VALVULA]: 'Fechar válvula',
}

export type NivelAlerta = 'info' | 'aviso' | 'falha'

export interface DescricaoAlerta {
  nivel: NivelAlerta
  titulo: string
  mensagem: string
}

export const ALERTAS: Record<string, DescricaoAlerta> = {
  SENSOR_TEMP_DESCONECTADO: {
    nivel: 'falha',
    titulo: 'Sensor de temperatura desconectado',
    mensagem: 'O DS18B20 não responde (leitura -127 °C). Verifique os fios e o resistor de pull-up de 5 kΩ.',
  },
  LEITURA_TEMP_INVALIDA: {
    nivel: 'falha',
    titulo: 'Leitura de temperatura inválida',
    mensagem: 'O DS18B20 devolveu um valor fora da faixa esperada.',
  },
  SEM_FLUXO_VALVULA_ABERTA: {
    nivel: 'falha',
    titulo: 'Válvula aberta sem fluxo',
    mensagem:
      'O YF-S201 não mede vazão com a válvula aberta: reservatório vazio, mangueira obstruída, bomba que não ligou ou válvula que não abriu.',
  },
  FLUXO_VALVULA_FECHADA: {
    nivel: 'falha',
    titulo: 'Fluxo com a válvula fechada',
    mensagem: 'Há vazão com a válvula fechada: vazamento ou válvula travada aberta.',
  },
  TEMPO_MAXIMO_EXCEDIDO: {
    nivel: 'falha',
    titulo: 'Tempo máximo de abertura excedido',
    mensagem: `A válvula ficou aberta mais de ${TEMPO_MAXIMO_ABERTA_S / 60} min (${TEMPO_MAXIMO_ABERTA_S} s) seguidos. Por segurança, ela foi fechada e a bomba desligada.`,
  },
  PARADA_EMERGENCIA: {
    nivel: 'falha',
    titulo: 'Parada de emergência',
    mensagem: 'A parada de emergência foi acionada pelo dashboard. A válvula está fechada e a bomba desligada.',
  },
}

export const ALERTAS_DE_SENSOR: readonly string[] = ['SENSOR_TEMP_DESCONECTADO', 'LEITURA_TEMP_INVALIDA']

export function descreverAlerta(codigo: string): DescricaoAlerta {
  return (
    ALERTAS[codigo] ?? {
      nivel: 'aviso',
      titulo: `Alerta ${codigo}`,
      mensagem: 'Código de alerta não catalogado no contrato de dados.',
    }
  )
}

export function leituraTemperaturaValida(valor: unknown): valor is number {
  return (
    typeof valor === 'number' &&
    Number.isFinite(valor) &&
    valor !== DS18B20_DESCONECTADO &&
    valor >= FAIXA_LEITURA_VALIDA.min &&
    valor <= FAIXA_LEITURA_VALIDA.max
  )
}

/** °C em que a válvula abre: alvo - histerese (33 °C com alvo 35 °C). */
export function limiarAbertura(alvo: number, histerese: number): number {
  return alvo - histerese
}

/** °C em que a válvula fecha: alvo - 2*histerese (31 °C com alvo 35 °C). */
export function limiarFechamento(alvo: number, histerese: number): number {
  return alvo - 2 * histerese
}

export type ZonaTemperatura = 'acima' | 'faixa' | 'abaixo'

/** Regra: abre em T >= limiarAbertura; fecha em T <= limiarFechamento; mantém no meio. */
export function zonaTemperatura(temperatura: number, alvo: number, histerese: number): ZonaTemperatura {
  if (temperatura >= limiarAbertura(alvo, histerese)) return 'acima'
  if (temperatura > limiarFechamento(alvo, histerese)) return 'faixa'
  return 'abaixo'
}

const ESTADOS_VALIDOS = new Set<number>(Object.values(EstadoSistema))

function ehNumero(valor: unknown): valor is number {
  return typeof valor === 'number' && Number.isFinite(valor)
}

/** Valida o JSON recebido do ESP32. Retorna null se o pacote não segue o contrato. */
export function parseTelemetria(dados: unknown): Telemetria | null {
  if (typeof dados !== 'object' || dados === null) return null
  const { temperaturaAtual, temperaturaAlvo, histerese, vazao, volumeTransferido, valvulaAberta, estadoSistema, alerta } =
    dados as Record<string, unknown>

  if (!ehNumero(temperaturaAlvo) || !ehNumero(histerese) || !ehNumero(vazao)) return null
  if (histerese < 0 || vazao < 0) return null

  // o volume é opcional: o firmware da camada de percepção ainda não calcula
  const volume = volumeTransferido ?? null
  if (volume !== null && (!ehNumero(volume) || volume < 0)) return null
  if (!ehNumero(estadoSistema) || !ESTADOS_VALIDOS.has(estadoSistema)) return null

  // aceita 0/1 além de true/false para facilitar o lado do firmware
  let valvula: boolean
  if (typeof valvulaAberta === 'boolean') valvula = valvulaAberta
  else if (valvulaAberta === 0 || valvulaAberta === 1) valvula = valvulaAberta === 1
  else return null

  const codigoAlerta = alerta ?? ''
  if (typeof codigoAlerta !== 'string') return null

  return {
    temperaturaAtual: leituraTemperaturaValida(temperaturaAtual) ? temperaturaAtual : null,
    temperaturaAlvo,
    histerese,
    vazao,
    volumeTransferido: volume,
    valvulaAberta: valvula,
    estadoSistema: estadoSistema as EstadoSistema,
    alerta: codigoAlerta,
  }
}
