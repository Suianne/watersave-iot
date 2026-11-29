# WaterSave IoT

Protótipo para monitorar temperatura e vazão e controlar a transferência de água com válvula e bomba.

## Como funciona
1. DS18B20 mede temperatura.
2. YF-S201 mede vazão.
3. ESP32 aplica histerese e decide abrir/fechar a válvula.
4. Quando a válvula abre, a bomba liga junto; ao fechar, a bomba desliga antes.
5. API Flask recebe leituras e armazena em SQLite.
6. API recebe comandos para alvo e modo.

Controle principal no ESP32; API não decide acionamento. A bomba é atuador interno do firmware, não aparece como controle/campo separado no dashboard.

## Camadas
| Camada | Responsabilidade |
|---|---|
| Percepção | Sensores de temperatura e vazão |
| Controle | Histerese, estados e proteções |
| Atuação | Válvula e bomba sincronizadas |
| Comunicação | HTTP |
| API e dados | Validação, armazenamento e consulta |

## Executar
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r api/requirements.txt
python -m pytest -q
```
Iniciar API: `cd api && python app.py`. Consulte firmware/README.md e docs/guia-demonstracao.md.

## Hardware e segurança
Padrões físicos validados: válvula GPIO 27 (HIGH abre/LOW fecha), bomba GPIO 26 (LOW liga/HIGH desliga), DS18B20 GPIO 4, YF-S201 GPIO 25. Remanejar o sinal do YF-S201 para GPIO 25 porque GPIO 27 agora é válvula.

Saídas físicas habilitadas no firmware simplificado. Antes de energizar, conferir tensão nominal dos relés, fonte 12 V, contatos COM/NO, correntes, ligação hidráulica e proteção contra transientes. Bomba só acompanha a válvula.
