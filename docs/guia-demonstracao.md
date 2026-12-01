# Guia rápido de demonstração do WaterSave

## Objetivo

Demonstrar leitura de temperatura/vazão, decisão local do ESP32, acionamento sincronizado da válvula e bomba, telemetria, alertas e comandos pelo dashboard.

## Antes da aula

1. DS18B20 no GPIO 4.
2. Mover sinal YF-S201 para GPIO 25 (GPIO 27 agora é válvula); verificar condicionamento.
3. Relé da válvula IN no GPIO 27: HIGH abre, LOW fecha.
4. Relé da bomba IN no GPIO 26: LOW liga, HIGH desliga.
5. Conferir alimentação nominal dos relés, contatos COM/NO e fonte 12 V.
6. Configure Wi-Fi e API em NetworkConfig.h, sem publicar credenciais.
7. Conecte computador e ESP32 à mesma rede; inicie a API:
   ```bash
   cd api
   python app.py
   ```
8. Grave `firmware/WaterSave/WaterSave.ino`, placa ESP32-WROOM, Monitor Serial 115200.
9. Inicie o dashboard:
   ```bash
   cd application
   npm install
   npm run dev
   ```
   Para mostrar no celular, abra o endereço Network exibido pelo Vite, com o celular na mesma rede. Se a API estiver em outro computador, ajuste o endereço em **Conexão**.

## Roteiro

1. Mostrar temperatura, alvo, vazão, volume e estado no Monitor Serial.
2. Aquecer sensor com fonte de calor controlada, sem molhar conexões ou exceder limites.
3. Explicar controle com histerese: alvo 35 °C e histerese 2 °C; abre em 33 °C (alvo - 2 °C), mantém aberta entre 33 °C e 31 °C e fecha em 31 °C (alvo - 4 °C).
4. Quando abre: GPIO 27 HIGH abre válvula, GPIO 26 LOW liga bomba. Ao fechar: bomba desligada primeiro e válvula fecha (GPIO 27 LOW).
5. Mostrar no Serial o estado lógico da válvula e o estado da bomba.
6. Consultar `GET http://localhost:5000/api/leituras/ultima`.
7. Ajustar alvo com `POST /api/comandos`, por exemplo:
   ```bash
   curl -X POST http://localhost:5000/api/comandos \
     -H "Content-Type: application/json" \
     -d '{"comando":7,"temperaturaAlvo":38}'
   ```
8. Mostrar no Serial comando recebido e avaliado.
9. No dashboard, demonstrar indicadores, gráficos, alertas, ajuste de temperatura-alvo e modo manual de abrir/fechar válvula. No esquema do circuito, a bomba acompanha a válvula, sem botão próprio. O cartão da válvula mostra há quanto tempo ela está aberta em relação ao limite de 2 min.

## Endpoints

- GET http://localhost:5000/ — verificar API.
- GET http://localhost:5000/api/leituras/ultima — leitura recente.
- GET http://localhost:5000/api/comandos — comandos pendentes (dentro da validade de 10 s).

## O que explicar ao professor

- Controle e proteções ficam no ESP32; API não decide acionamento.
- Comandos expiram em 10 s: se o ESP32 cair, comando antigo não é executado quando voltar.
- Comunicação HTTP/REST e SQLite; sem broker MQTT.
- Percepção, controle, atuação, comunicação, dados e dashboard.
- A bomba aparece no esquema do dashboard, mas não tem comando individual nem indicador próprio: acompanha o estado lógico da válvula.
- `valvulaAberta` representa estado lógico comandado, não confirmação física.

## Plano B sem o ESP32

Se o hardware falhar, rode `python application/testes/esp32_simulado.py` com a API aberta. Ele envia leituras e obedece aos comandos como o firmware, e o dashboard funciona igual.

## Limitação

HTTP síncrono pode pausar brevemente o loop. Versão simplificada para protótipo didático, não instalação permanente.
