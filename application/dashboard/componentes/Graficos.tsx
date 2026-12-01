import type { ReactNode } from 'react'
import { CartesianGrid, ComposedChart, Line, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatadorEixoTempo, formatarHora, formatarNumero, formatarTemperatura } from '../formatar'
import { ehLacuna, type PontoHistorico } from '../historico'

// As cores vêm dos tokens de estilos.css (var(--...)): o modo escuro troca sozinho.

function duracao(dados: PontoHistorico[]) {
  return dados.length > 1 ? dados[dados.length - 1].t - dados[0].t : 0
}

function semDados(dados: PontoHistorico[]) {
  return dados.every(ehLacuna)
}

/** Trechos com a válvula aberta: de cada abertura até a primeira leitura fechada (ou sem dados). */
export function intervalosValvulaAberta(dados: PontoHistorico[]): [number, number][] {
  const intervalos: [number, number][] = []
  let inicio: number | null = null
  for (const ponto of dados) {
    if (ponto.valvula === 1) inicio ??= ponto.t
    else if (inicio !== null) {
      intervalos.push([inicio, ponto.t])
      inicio = null
    }
  }
  if (inicio !== null) intervalos.push([inicio, dados[dados.length - 1].t])
  return intervalos
}

function Vazio() {
  return <p className="grafico__vazio">Sem dados nesse período. Os pontos aparecem conforme o ESP32 envia a telemetria.</p>
}

type Marca = 'linha' | 'tracejada' | 'pontilhada' | 'faixa'

function Legenda({ itens }: { itens: { marca: Marca; cor: string; rotulo: string }[] }) {
  return (
    <ul className="legenda">
      {itens.map(({ marca, cor, rotulo }) => (
        <li key={rotulo}>
          <span className={`legenda__marca legenda__marca--${marca}`} style={{ color: cor }} aria-hidden="true" />
          {rotulo}
        </li>
      ))}
    </ul>
  )
}

interface ItemDica {
  dataKey?: unknown
  name?: unknown
  value?: unknown
  color?: string
  payload?: PontoHistorico
}

function Dica({
  active,
  payload,
  label,
  formatar,
}: {
  active?: boolean
  payload?: readonly ItemDica[]
  label?: unknown
  formatar: (valor: number) => string
}) {
  if (!active || !payload?.length) return null
  const ponto = payload[0].payload
  return (
    <div className="dica">
      <p className="dica__hora">{formatarHora(Number(label))}</p>
      {payload.map((item) => (
        <p key={String(item.dataKey)} className="dica__linha">
          <span className="dica__marca" style={{ background: item.color }} aria-hidden="true" />
          {String(item.name)}
          <strong>{typeof item.value === 'number' ? formatar(item.value) : '--'}</strong>
        </p>
      ))}
      {ponto && ponto.valvula !== null && (
        <p className="dica__linha dica__linha--valvula">Válvula: {ponto.valvula ? 'aberta' : 'fechada'}</p>
      )}
    </div>
  )
}

const EIXO_X = {
  dataKey: 't',
  type: 'number' as const,
  scale: 'time' as const,
  domain: ['dataMin', 'dataMax'],
  tickLine: false,
  axisLine: { stroke: 'var(--eixo)' },
  tick: { fill: 'var(--texto-suave)', fontSize: 13 },
  tickMargin: 8,
  minTickGap: 56,
}

const EIXO_Y = {
  width: 44,
  axisLine: false,
  tickLine: false,
  tick: { fill: 'var(--texto-suave)', fontSize: 13 },
  tickCount: 5,
}

function Grafico({ rotulo, legenda, children }: { rotulo: string; legenda: ReactNode; children: ReactNode }) {
  return (
    <>
      {legenda}
      <div className="grafico" role="img" aria-label={rotulo}>
        <ResponsiveContainer width="100%" height="100%">
          {children}
        </ResponsiveContainer>
      </div>
    </>
  )
}

function faixasValvula(dados: PontoHistorico[]) {
  return intervalosValvulaAberta(dados).map(([x1, x2]) => (
    <ReferenceArea key={x1} x1={x1} x2={x2} ifOverflow="hidden" className="faixa-valvula" />
  ))
}

const PONTO_ATIVO = (cor: string) => ({ r: 5, fill: cor, stroke: 'var(--superficie)', strokeWidth: 2 })

export function GraficoTemperatura({ dados }: { dados: PontoHistorico[] }) {
  if (semDados(dados)) return <Vazio />
  const ultimo = dados.findLast((ponto) => !ehLacuna(ponto))
  const abre = ultimo?.alvo ?? null
  const fecha = ultimo?.fecha ?? null
  return (
    <Grafico
      rotulo="Gráfico histórico de temperatura com os limites de abertura e fechamento e os períodos de válvula aberta"
      legenda={
        <Legenda
          itens={[
            { marca: 'linha', cor: 'var(--serie-temperatura)', rotulo: 'Temperatura' },
            { marca: 'tracejada', cor: 'var(--serie-limite)', rotulo: `Abre${abre !== null ? `: ${formatarTemperatura(abre)}` : ''} (alvo − histerese)` },
            { marca: 'pontilhada', cor: 'var(--serie-limite)', rotulo: `Fecha${fecha !== null ? `: ${formatarTemperatura(fecha)}` : ''} (alvo − 2 × histerese)` },
            { marca: 'faixa', cor: 'var(--serie-valvula)', rotulo: 'Válvula aberta' },
          ]}
        />
      }
    >
      <ComposedChart data={dados} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--grade)" />
        {faixasValvula(dados)}
        <XAxis {...EIXO_X} tickFormatter={formatadorEixoTempo(duracao(dados))} />
        <YAxis
          {...EIXO_Y}
          unit="°"
          domain={[(minimo: number) => Math.floor(minimo - 1), (maximo: number) => Math.ceil(maximo + 1)]}
        />
        <Tooltip
          cursor={{ stroke: 'var(--borda-forte)', strokeWidth: 1 }}
          content={({ active, payload, label }) => (
            <Dica active={active} payload={payload} label={label} formatar={(valor) => `${formatarNumero(valor, 1)} °C`} />
          )}
        />
        <Line type="stepAfter" dataKey="alvo" name="Abre" stroke="var(--serie-limite)" strokeWidth={2} strokeDasharray="8 5" dot={false} activeDot={false} isAnimationActive={false} />
        <Line type="stepAfter" dataKey="fecha" name="Fecha" stroke="var(--serie-limite)" strokeWidth={2} strokeDasharray="2 5" strokeLinecap="round" dot={false} activeDot={false} isAnimationActive={false} />
        <Line type="monotone" dataKey="temperatura" name="Temperatura" stroke="var(--serie-temperatura)" strokeWidth={2} dot={false} activeDot={PONTO_ATIVO('var(--serie-temperatura)')} isAnimationActive={false} />
      </ComposedChart>
    </Grafico>
  )
}

export function GraficoVazao({ dados }: { dados: PontoHistorico[] }) {
  if (semDados(dados)) return <Vazio />
  return (
    <Grafico
      rotulo="Gráfico histórico de vazão com os períodos de válvula aberta"
      legenda={
        <Legenda
          itens={[
            { marca: 'linha', cor: 'var(--serie-vazao)', rotulo: 'Vazão (L/min)' },
            { marca: 'faixa', cor: 'var(--serie-valvula)', rotulo: 'Válvula aberta' },
          ]}
        />
      }
    >
      <ComposedChart data={dados} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--grade)" />
        {faixasValvula(dados)}
        <XAxis {...EIXO_X} tickFormatter={formatadorEixoTempo(duracao(dados))} />
        <YAxis {...EIXO_Y} domain={[0, (maximo: number) => Math.max(1, Math.ceil(maximo + 0.5))]} />
        <Tooltip
          cursor={{ stroke: 'var(--borda-forte)', strokeWidth: 1 }}
          content={({ active, payload, label }) => (
            <Dica active={active} payload={payload} label={label} formatar={(valor) => `${formatarNumero(valor, 2)} L/min`} />
          )}
        />
        <Line type="monotone" dataKey="vazao" name="Vazão" stroke="var(--serie-vazao)" strokeWidth={2} dot={false} activeDot={PONTO_ATIVO('var(--serie-vazao)')} isAnimationActive={false} />
      </ComposedChart>
    </Grafico>
  )
}

export const JANELAS: { rotulo: string; ms: number | null }[] = [
  { rotulo: '5 min', ms: 5 * 60_000 },
  { rotulo: '15 min', ms: 15 * 60_000 },
  { rotulo: '1 h', ms: 60 * 60_000 },
  { rotulo: 'Tudo', ms: null },
]

export function SeletorJanela({ valor, aoMudar }: { valor: number | null; aoMudar: (ms: number | null) => void }) {
  return (
    <div className="segmentado" role="group" aria-label="Período do histórico">
      {JANELAS.map((janela) => (
        <button
          key={janela.rotulo}
          type="button"
          className="segmentado__opcao"
          aria-pressed={valor === janela.ms}
          onClick={() => aoMudar(janela.ms)}
        >
          {janela.rotulo}
        </button>
      ))}
    </div>
  )
}
