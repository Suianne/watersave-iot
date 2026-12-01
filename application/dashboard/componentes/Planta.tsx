import { useId, type ReactNode } from 'react'
import {
  ALERTAS_DE_SENSOR,
  EstadoSistema,
  limiarAbertura,
  limiarFechamento,
  VAZAO_MINIMA_LPM,
  type Telemetria,
} from '../contrato'
import { Icone } from './Icones'

/** alertas que dizem respeito à válvula: ganham um selo de falha no desenho */
const ALERTAS_DA_VALVULA = [
  'SEM_FLUXO_VALVULA_ABERTA',
  'FLUXO_VALVULA_FECHADA',
  'TEMPO_MAXIMO_EXCEDIDO',
  'PARADA_EMERGENCIA',
]

/** Altura (y do SVG) de uma temperatura no termômetro. A escala vai de fecha − 8 a abre + 8 °C. */
function yTermometro(temperatura: number, alvo: number, histerese: number): number {
  const minimo = limiarFechamento(alvo, histerese) - 8
  const maximo = limiarAbertura(alvo, histerese) + 8
  const fracao = Math.min(1, Math.max(0, (temperatura - minimo) / (maximo - minimo)))
  return 196 - fracao * 162
}

const ONDA = 'q22.5-8 45 0t45 0t45 0t45 0'

function SeloFalha({ x, y }: { x: number; y: number }) {
  return (
    <g className="planta__selo-falha" transform={`translate(${x} ${y})`}>
      <circle r="12" />
      <path d="M0 -6V1.5M0 5.6v.1" />
    </g>
  )
}

function Desenho({ telemetria, atualizado }: { telemetria: Telemetria | null; atualizado: boolean }) {
  // o id vira parte de url(#...): só letras, números e hífen
  const id = `planta${useId().replace(/[^a-zA-Z0-9-]/g, '')}`
  const alvo = telemetria?.temperaturaAlvo ?? 35
  const histerese = telemetria?.histerese ?? 2
  const temperatura = telemetria?.temperaturaAtual ?? null
  const yAbre = yTermometro(limiarAbertura(alvo, histerese), alvo, histerese)
  const yFecha = yTermometro(limiarFechamento(alvo, histerese), alvo, histerese)
  const escalaMercurio = temperatura === null ? 0 : (212 - yTermometro(temperatura, alvo, histerese)) / 178
  const fluindo = atualizado && telemetria !== null && telemetria.vazao >= VAZAO_MINIMA_LPM
  const sensorFalhou = telemetria !== null && (temperatura === null || ALERTAS_DE_SENSOR.includes(telemetria.alerta))
  const valvulaFalhou = telemetria !== null && ALERTAS_DA_VALVULA.includes(telemetria.alerta)

  return (
    <svg
      className="planta__desenho"
      viewBox="0 0 1000 260"
      role="img"
      aria-label="Esquema do circuito: reservatório 1 com sensor de temperatura, válvula solenoide, bomba, sensor de vazão e reservatório 2"
      data-valvula={telemetria ? (telemetria.valvulaAberta ? 'aberta' : 'fechada') : 'desconhecida'}
      data-fluxo={fluindo ? 'sim' : 'nao'}
      data-manual={telemetria?.estadoSistema === EstadoSistema.MANUAL ? 'sim' : undefined}
      data-sensor={sensorFalhou ? 'falha' : undefined}
      data-falha-valvula={valvulaFalhou ? 'sim' : undefined}
    >
      <defs>
        <clipPath id={`${id}-r1`}>
          <rect x="66.5" y="41.5" width="167" height="187" rx="10.5" />
        </clipPath>
        <clipPath id={`${id}-r2`}>
          <rect x="766.5" y="41.5" width="167" height="187" rx="10.5" />
        </clipPath>
      </defs>

      {/* tubulação: com vazão medida a água ocupa o tubo todo e corre; sem vazão fica parada até a válvula */}
      <path className="planta__tubo-parede" d="M235 200H765" />
      <path className="planta__tubo-vazio" d="M235 200H765" />
      <path className="planta__tubo-agua" d={fluindo ? 'M235 200H765' : 'M235 200H420'} />
      {fluindo && (
        <>
          <path className="planta__fluxo" d="M235 200H765" />
          {[296, 496, 736].map((x) => (
            <path key={x} className="planta__seta" d={`M${x} 170l10 8-10 8`} />
          ))}
        </>
      )}

      {/* reservatórios: o nível é ilustrativo, não há sensor de nível */}
      {[0, 700].map((dx) => (
        <g key={dx}>
          <rect className="planta__tanque-fundo" x={65 + dx} y="40" width="170" height="190" rx="12" />
          <g clipPath={`url(#${id}-r${dx ? 2 : 1})`}>
            <path className="planta__agua" d={`M${60 + dx} 140${ONDA}V240H${60 + dx}Z`} />
            <path className="planta__nivel" d={`M${60 + dx} 140${ONDA}`} />
          </g>
          <rect className="planta__tanque" x={65 + dx} y="40" width="170" height="190" rx="12" />
        </g>
      ))}

      {/* sensor DS18B20 como termômetro, com as marcas de abertura e fechamento */}
      <rect className="planta__sonda" x="196" y="20" width="18" height="186" rx="9" />
      {temperatura !== null && (
        <rect
          className="planta__mercurio"
          x="200.5"
          y="34"
          width="9"
          height="178"
          rx="4.5"
          style={{ transform: `scaleY(${escalaMercurio})` }}
        />
      )}
      <circle className="planta__bulbo" cx="205" cy="212" r="13" />
      <path className="planta__marca-abre" d={`M182 ${yAbre}H196`} />
      <path className="planta__marca-fecha" d={`M182 ${yFecha}H196`} />
      <text className="planta__rotulo" x="176" y={yAbre + 5} textAnchor="end">
        abre
      </text>
      <text className="planta__rotulo" x="176" y={yFecha + 5} textAnchor="end">
        fecha
      </text>
      {sensorFalhou && <SeloFalha x={214} y={20} />}

      {/* válvula solenoide */}
      <path className="planta__haste" d="M420 200V160" />
      <rect className="planta__atuador" x="402" y="136" width="36" height="26" rx="4" />
      <path className="planta__valvula" d="M394 182L446 218V182L394 218Z" />
      {valvulaFalhou && <SeloFalha x={446} y={136} />}

      {/* bomba: acompanha o estado lógico da válvula, como no firmware */}
      <path className="planta__base" d="M562 222L552 238H608L598 222" />
      <circle className="planta__bomba" cx="580" cy="200" r="26" />
      <path className="planta__bomba-seta" d="M569 186L597 200L569 214Z" />

      {/* YF-S201 */}
      <rect className="planta__medidor" x="672" y="184" width="36" height="32" rx="6" />
      <circle className="planta__turbina" cx="690" cy="200" r="8" />
      <path className="planta__turbina" d="M690 192V208M682 200H698" />

      {[
        ['DS18B20', 205],
        ['Válvula', 420],
        ['Bomba', 580],
        ['YF-S201', 690],
      ].map(([nome, x]) => (
        <text key={nome} className="planta__rotulo planta__rotulo--equipamento" x={x} y="254" textAnchor="middle">
          {nome}
        </text>
      ))}
    </svg>
  )
}

interface Props {
  telemetria: Telemetria | null
  atualizado: boolean
  reservatorio1: ReactNode
  transferencia: ReactNode
  reservatorio2: ReactNode
}

/** Sinótico do processo, com as leituras de cada trecho logo abaixo do desenho. */
export function Planta({ telemetria, atualizado, reservatorio1, transferencia, reservatorio2 }: Props) {
  const dados = telemetria === null ? 'nenhum' : atualizado ? 'ao-vivo' : 'antigos'
  return (
    <section className="planta" data-dados={dados} aria-labelledby="titulo-planta">
      <header className="planta__topo">
        <div>
          <h2 id="titulo-planta" className="planta__titulo">
            Circuito de água
          </h2>
          <p className="planta__subtitulo">Reservatório 1 → válvula e bomba → reservatório 2</p>
        </div>
        {dados === 'nenhum' && (
          <span className="pilula pilula--neutro">
            <Icone nome="relogio" tamanho={16} /> Aguardando dados do ESP32
          </span>
        )}
        {dados === 'antigos' && (
          <span className="pilula pilula--aviso">
            <Icone nome="relogio" tamanho={16} /> Sem dados ao vivo: último estado conhecido
          </span>
        )}
      </header>
      <Desenho telemetria={telemetria} atualizado={atualizado} />
      <div className="planta__leituras">
        <div className="planta__zona">
          <h3 className="planta__zona-nome">Reservatório 1</h3>
          {reservatorio1}
        </div>
        <div className="planta__zona">
          <h3 className="planta__zona-nome">Transferência</h3>
          {transferencia}
        </div>
        <div className="planta__zona">
          <h3 className="planta__zona-nome">Reservatório 2</h3>
          {reservatorio2}
        </div>
      </div>
    </section>
  )
}
