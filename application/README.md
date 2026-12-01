# Camada de aplicação: dashboard

Dashboard web do WaterSave IoT. Mostra em tempo real a temperatura do reservatório 1, a temperatura-alvo,
a vazão, o volume transferido, o estado da válvula e o estado do sistema. Tem gráficos históricos,
registro de alertas e comandos com intertravamentos de segurança.

O dashboard conversa com a API Flask da pasta `api/`, que recebe as leituras do ESP32 e guarda os comandos
para ele buscar. Formato dos dados em [`docs/contrato-de-dados.md`](../docs/contrato-de-dados.md). O modo
simulação no navegador foi retirado em 01/12/2026: a apresentação usa o hardware real. Para testar sem a
placa, use o ESP32 simulado (`testes/esp32_simulado.py`) junto da API.

## Como o dashboard usa a API

```
ESP32 ── POST /api/leituras (a cada 2 s) ──▶ API Flask + SQLite ◀── GET /api/leituras/ultima (a cada 1 s) ── dashboard
ESP32 ◀── GET /api/comandos + confirmar ──── fila de comandos   ◀── POST /api/comandos ───────────────────── dashboard
```

| Rota | O dashboard usa para |
|---|---|
| `GET /api/leituras/ultima` | ler a leitura mais recente, a cada 1 s |
| `GET /api/leituras?desde=...` | preencher os gráficos com as últimas 3 h guardadas na API, ao abrir |
| `POST /api/comandos` | cadastrar os comandos 1 a 6 e o ajuste da temperatura-alvo (código 7) |
| `GET /api/comandos/<id>` | saber se o ESP32 já avaliou o comando ou se a API o descartou |

- **ESP32 online** enquanto chegam leituras novas. Com mais de 10 s sem leitura nova, ele aparece offline e
  os comandos ficam bloqueados. Ao abrir o dashboard, o `timestamp` da API mostra se a última leitura é antiga.
- **Comando aplicado** só quando a telemetria mostra o efeito. O dashboard acompanha cada comando:

  | O que aconteceu | Ocorrência registrada |
  |---|---|
  | O ESP32 aplicou | o novo estado aparece nos indicadores (ex.: "Estado: Modo manual") |
  | O ESP32 avaliou, mas a telemetria não mostrou o efeito em 6 s | "O ESP32 não aplicou": recusado pelos intertravamentos do firmware |
  | O ESP32 não buscou em 10 s e a API descartou o comando | "Comando não entregue": ele não será executado depois |
  | A API recusou ou não respondeu | "Comando não entregue", na hora, com o motivo |

- **Comandos expiram em 10 s** na API. Assim um "abrir válvula" antigo não é executado quando o ESP32 volta
  de uma queda de Wi-Fi.

Todo o código da comunicação está em `dashboard/transporte/http.ts`.

## Status da camada de aplicação

Atualizado em 01/12/2026, seguindo o planejamento do grupo.

**Desenvolvimento da interface: concluído**

- [x] Definir estrutura visual do dashboard
- [x] Desenvolver o protótipo da interface
- [x] Criar o indicador de temperatura atual
- [x] Criar o indicador de temperatura-alvo
- [x] Criar o indicador de vazão
- [x] Criar o indicador de estado da válvula
- [x] Criar o indicador de estado geral do sistema
- [x] Desenvolver gráficos históricos de temperatura
- [x] Desenvolver gráficos históricos de vazão
- [x] Criar área de alertas e notificações
- [x] Desenvolver a configuração da temperatura-alvo
- [x] Definir os comandos de controle disponíveis ao usuário

**Visual e indicadores (01/12/2026)**

- Visual novo, com identidade própria: azul-petróleo para a água, laranja só para temperatura e as cores
  de estado (verde, amarelo, vermelho) reservadas para estados e alarmes. Fonte IBM Plex Sans empacotada
  no projeto (funciona sem internet), modo claro e escuro, layout para computador, projetor e celular.
- Esquema do circuito no topo (`dashboard/componentes/Planta.tsx`): reservatório 1 com termômetro e as
  marcas de abre/fecha → válvula + bomba → YF-S201 → reservatório 2. A água só corre no desenho quando o
  sensor mede vazão. O nível dos reservatórios é ilustrativo (não há sensor de nível).
- Indicadores revisados e três novos (`dashboard/indicadores.ts`): tempo da válvula aberta em relação ao
  limite de 120 s do firmware, com os litros da transferência; "faltam X °C para abrir"; tendência da
  temperatura em °C/min. Os textos de estado e do alvo usam os limiares reais (abre em 33 °C e fecha em
  31 °C com o alvo de 35 °C).
- Retirados: o modo simulação no navegador (a apresentação usa o hardware real) e as notificações do
  navegador. O botão "Fonte de dados" virou **Conexão**.

**Integração e testes: em andamento**

- [x] Integrar o dashboard à plataforma IoT: adaptado à API REST em 23/11 e testado com a API e o ESP32
  simulado (`testes/esp32_simulado.py`); falta repetir com o ESP32 real
- [ ] Receber e apresentar dados reais: precisa do ESP32 enviando para a API
- [ ] Validar a atualização dos indicadores: validado com a API e o ESP32 simulado, falta o ESP32 real
- [ ] Testar a configuração remota da temperatura-alvo: validado com a API e o ESP32 simulado, falta o ESP32 real
- [ ] Testar a exibição dos estados da válvula: precisa da válvula física
- [ ] Validar os alertas de falhas: validado com a API e o ESP32 simulado, falta o ESP32 real
- [ ] Testar a atualização dos gráficos históricos: validado com a API e o ESP32 simulado, falta o ESP32 real
- [ ] Validar os comandos do usuário e seus intertravamentos de segurança: validado com a API e o ESP32
  simulado, falta a válvula física
- [ ] Testar a interface em diferentes dispositivos: conferido no navegador a 390 px, 1280×720 e 1440 px
  com a API e o ESP32 simulado; falta repetir no celular e no projetor da sala

**Próximos passos**

1. Com o ESP32 enviando para a API, executar os roteiros 01 a 08 de `testes/integracao/`.
2. Testar o dashboard no celular e no projetor seguindo `testes/integracao/09-diferentes-dispositivos.md`.
3. Antes da apresentação: rodar `npm install` (entrou a fonte nova) e apagar o histórico em **Conexão**.
4. Ensaiar a demonstração de olho no limite de 2 min: com a regra nova a água precisa esfriar até 31 °C
   para a válvula fechar; se ficar aberta mais de 120 s, o ESP32 entra em falha (`TEMPO_MAXIMO_EXCEDIDO`).

## Como rodar

Precisa do Node.js 22 ou mais novo. Para a API, do Python 3 com as dependências de `api/requirements.txt`.

### Dashboard com a API

Cada comando num terminal, a partir da raiz do repositório:

```bash
# 1. API (porta 5000)
pip install -r api/requirements.txt
cd api && python app.py

# 2. dashboard (porta 5173)
cd application && npm install && npm run dev

# 3. só se o ESP32 não estiver ligado: ESP32 simulado que envia leituras e obedece aos comandos
python application/testes/esp32_simulado.py
```

Abra o endereço `Local` que o `npm run dev` mostra (normalmente `http://localhost:5173`). O dashboard se
conecta sozinho: o endereço padrão da API (botão **Conexão**) já aponta para a porta 5000 do computador que serve o dashboard. No ESP32 real, o endereço da API
fica em `API_BASE_URL`, no arquivo `firmware/WaterSave/src/network/NetworkConfig.h`
(ex.: `http://192.168.0.10:5000`).

Para abrir no celular, conecte-o na mesma rede Wi-Fi e abra o endereço `Network` que o `npm run dev`
mostra (ex.: `http://192.168.0.10:5173`). O dashboard precisa ser aberto por `http://`: numa página
`https://` o navegador bloqueia a API em `http://`.

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento, acessível na rede local |
| `npm test` | Roda os testes automatizados de `testes/automatizados` |
| `npm run build` | Checa os tipos e gera a versão de produção em `dist/` |
| `npm run preview` | Serve a versão de produção localmente |

### Problemas comuns

| O que aparece | O que conferir |
|---|---|
| **API offline** e o aviso "Sem conexão com a API" | se `python app.py` está rodando e se o endereço em **Conexão** está certo |
| Funciona no computador, mas não no celular | se o celular está no mesmo Wi-Fi e se o Firewall do Windows liberou o Python e o Node na rede privada (o Windows pergunta na primeira vez) |
| **API online**, mas **ESP32 offline** | o Monitor Serial do ESP32 (`[REDE] Falha ao enviar telemetria`) e o `API_BASE_URL` do `NetworkConfig.h` |

O histórico dos gráficos e as ocorrências ficam guardados no navegador (cerca de 3 h de dados).

## Estrutura

```
application/
├── dashboard/                 código do dashboard (React + TypeScript + Vite)
│   ├── contrato.ts            nomes, tipos e validação dos dados do ESP32
│   ├── intertravamentos.ts    regras de quais comandos podem ser enviados em cada estado
│   ├── historico.ts           dados dos gráficos históricos
│   ├── eventos.ts             registro de alertas e ocorrências
│   ├── useSistema.ts          conexão, histórico e confirmação dos comandos
│   ├── indicadores.ts         transferência atual/última, tendência e válvula aberta sem vazão (deduzidos do histórico)
│   ├── transporte/            comunicação com a API REST (http.ts)
│   └── componentes/           esquema do circuito (Planta.tsx), indicadores, gráficos, comandos, alertas e diálogos
└── testes/                    testes da camada de aplicação (Obs.4)
    ├── automatizados/         testes que rodam com `npm test`
    ├── integracao/            roteiros dos testes que precisam do hardware
    └── esp32_simulado.py      ESP32 falso que conversa com a API, para testar sem o hardware
```

## Comandos e intertravamentos

| Comando | Liberado quando | Confirmação |
|---|---|---|
| Parada de emergência | sempre, com o ESP32 online | não (precisa ser imediata) |
| Modo manual | automático ou falha | sim |
| Modo automático | no manual, com o sensor de temperatura funcionando | não |
| Abrir válvula | no manual, com a válvula fechada | sim, com aviso se houver alerta ativo |
| Fechar válvula | no manual, com a válvula aberta | não |
| Resetar falha | em falha, com o sensor de temperatura funcionando | sim |

Com o ESP32 offline ou sem dados há mais de 10 s, todos os comandos e o ajuste do alvo ficam bloqueados.
Depois de enviar, o dashboard acompanha o comando até a telemetria mostrar o efeito (ver a tabela em
"Como o dashboard usa a API"). Os intertravamentos também existem no firmware: o dashboard nunca é a única
barreira de segurança.

## Mudanças feitas na API para o dashboard (23/11/2026)

- **Comandos expiram em 10 s.** Antes, um comando que o ESP32 não buscava ficava na fila (no SQLite, mesmo
  reiniciando a API) e era executado quando o ESP32 voltasse, talvez muito depois. Agora `GET /api/comandos`
  só devolve comandos com menos de 10 s, e os expirados não bloqueiam os seguintes.
- **`GET /api/comandos/<id>`** informa se o comando está pendente, foi avaliado pelo ESP32 ou expirou.
- **`GET /api/leituras?desde=<timestamp>`** devolve o histórico guardado, para os gráficos já abrirem preenchidos.

O formato das rotas que o ESP32 usa não mudou: o firmware funciona sem alteração. Detalhes em
[`docs/contrato-de-dados.md`](../docs/contrato-de-dados.md); testes em `tests/test_api.py`.

Fica como sugestão para a camada de rede: o ESP32 enviar na confirmação se aceitou ou recusou o comando
(e o motivo). Hoje o dashboard deduz isso pela telemetria.
