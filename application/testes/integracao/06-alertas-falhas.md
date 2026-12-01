# 6. Validar os alertas de falhas

**Objetivo:** cada falha detectada pelo firmware precisa aparecer no banner e no registro de ocorrências.

**Pré-requisitos:** dashboard recebendo dados do ESP32.

## Passos

| Falha | Como provocar no hardware |
|---|---|
| Sensor desconectado | soltar o fio de dados do DS18B20 |
| Válvula aberta sem fluxo | desativada no firmware por enquanto (ver abaixo) |
| Fluxo com válvula fechada | abrir o registro com a válvula fechada e pressão antes dela |
| Tempo máximo | manter a válvula aberta por mais de 120 s (ex.: modo manual) |
| Parada de emergência | botão do dashboard |

Para cada falha: provocar, observar o dashboard, corrigir a causa e clicar em **Resetar falha**.

Em 28/11/2026 a proteção "válvula aberta sem fluxo" foi desativada temporariamente no firmware (`firmware/WaterSave/src/services/SafetyMonitor.cpp`), para o teste hidráulico com o YF-S201 longe da válvula. Enquanto ela estiver desativada, o ESP32 real não envia `SEM_FLUXO_VALVULA_ABERTA` e esse alerta não pode ser testado; o cartão da válvula mostra só a observação "Sem vazão medida". A proteção de tempo máximo continua ativa.

## Resultado esperado

- Banner vermelho com o título e a explicação da falha; estado "Falha"; válvula "Fechada".
- Evento de nível **Falha** no registro, com o horário.
- Depois de resetar: evento "Alerta resolvido: …" e estado "Aguardando temperatura".
- Com o sensor ainda desconectado, o reset fica bloqueado e o motivo aparece abaixo do botão.

**Automatizado:** `automatizados/historico-eventos.test.ts` (registro) e `automatizados/interface.test.tsx` (textos).

## Registro

| Data | Responsável | Fonte (ESP32 / ESP32 simulado) | Resultado | Evidência |
|---|---|---|---|---|
| | | | | |
