# WaterSave IoT

Protótipo para monitorar temperatura e vazão e controlar a transferência de água com válvula e bomba.

## Como funciona

1. O DS18B20 mede a temperatura.
2. O YF-S201 mede a vazão.
3. O ESP32 aplica a regra de temperatura com histerese e decide abrir ou fechar a válvula.
4. Quando a válvula abre, a bomba liga junto; ao fechar, a bomba desliga antes da válvula.
5. A API Flask recebe as leituras e guarda os dados em SQLite.
6. A API também recebe comandos para alterar o alvo ou o modo de operação. Um comando que o ESP32 não buscar em 10 s é descartado.
7. O dashboard (pasta application/) mostra dados em tempo real, gráficos e alertas, e envia comandos pela API.

O controle principal fica no ESP32. A API não decide quando a válvula deve abrir ou fechar.

## Camadas

| Camada | Responsabilidade |
|---|---|
| Percepção | Ler temperatura e vazão |
| Controle | Aplicar histerese, estados e proteções |
| Atuação | Acionar válvula e bomba sincronizadas |
| Comunicação | Enviar leituras e consultar comandos via HTTP |
| API e dados | Validar, armazenar e disponibilizar informações |
| Aplicação | Dashboard web com indicadores, gráficos, alertas e comandos |

## Executar no computador

~~~bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r api/requirements.txt
python -m pytest -q
~~~

Iniciar a API:

~~~bash
cd api
python app.py
~~~

Iniciar o dashboard (precisa do Node.js 22 ou mais novo):

~~~bash
cd application
npm install
npm run dev
~~~

O dashboard se conecta à API sozinho; o endereço pode ser trocado em **Conexão**. Sem o ESP32, `python application/testes/esp32_simulado.py` faz o papel dele junto da API. Detalhes em application/README.md.

Consulte firmware/README.md para configurar o ESP32 e docs/guia-demonstracao.md para seguir a apresentação.

## Segurança

A saída física do relé permanece desabilitada por padrão. Não conecte a válvula nem habilite o relé antes de confirmar alimentação, corrente, polaridade, proteção elétrica e ligações hidráulicas.
