// Ícones de traço (24×24), desenhados aqui para não depender de biblioteca. Sempre decorativos:
// o texto ao lado é que dá o significado.

const CAMINHOS = {
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  seta: <path d="M4 12h15M13 6l6 6-6 6" />,
  chave: (
    <>
      <path d="M8 7h8a5 5 0 0 1 0 10H8a5 5 0 0 1 0-10Z" />
      <circle cx="8" cy="12" r="2.5" />
    </>
  ),
  alerta: <path d="M12 3.5 21.5 20h-19L12 3.5ZM12 10v4M12 17.2v.1" />,
  energia: <path d="M12 3v8M6.6 6.6a7.5 7.5 0 1 0 10.8 0" />,
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 7.8v.1" />
    </>
  ),
  relogio: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  parar: <path d="M8.3 2.5h7.4l5.8 5.8v7.4l-5.8 5.8H8.3l-5.8-5.8V8.3ZM8 12h8" />,
}

export type NomeIcone = keyof typeof CAMINHOS

export function Icone({ nome, tamanho = 20, className = '' }: { nome: NomeIcone; tamanho?: number; className?: string }) {
  return (
    <svg
      className={`icone ${className}`}
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {CAMINHOS[nome]}
    </svg>
  )
}

/** Gota "termoclina": água quente em cima, fria embaixo. */
export function Logo({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true">
      <path fill="var(--calor)" d="M16 2.5C16 2.5 6 13.6 6 20a10 10 0 0 0 20 0C26 13.6 16 2.5 16 2.5Z" />
      <path fill="var(--agua)" d="M6 20c2.2-1.8 4.5-1.8 6.67 0s4.45 1.8 6.67 0 4.45-1.8 6.66 0a10 10 0 0 1-20 0Z" />
    </svg>
  )
}
