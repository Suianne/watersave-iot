# Guia rápido de demonstração do WaterSave

## Objetivo
Demonstrar leitura de temperatura/vazão, decisão local do ESP32, acionamento sincronizado da válvula e bomba e telemetria pela API.

## Antes da aula
1. DS18B20 no GPIO 4.
2. Mover sinal YF-S201 para GPIO 25 (GPIO 27 agora é válvula); verificar condicionamento.
3. Relé da válvula IN no GPIO 27: HIGH abre, LOW fecha.
4. Relé da bomba IN no GPIO 26: LOW liga, HIGH desliga.
5. Conferir alimentação nominal dos relés, contatos COM/NO e fonte 12 V.
6. Configure Wi-Fi e API em NetworkConfig.h, sem publicar credenciais.
7. Computador e ESP32 na mesma rede; iniciar API com `cd api && python app.py`.
8. Gravar `firmware/WaterSave/WaterSave.ino`, placa ESP32-WROOM, Monitor Serial 115200.

## Roteiro
1. Mostrar temperatura, alvo, vazão, volume e estado no Monitor Serial.
2. Aquecer sensor com fonte de calor controlada, sem molhar conexões ou exceder limites.
3. Explicar histerese: alvo 35 °C, histerese 2 °C; abre ao atingir 35 °C, fecha em 33 °C.
4. Quando abre: GPIO 27 HIGH abre válvula, GPIO 26 LOW liga bomba. Ao fechar: bomba desligada primeiro e válvula fecha (GPIO 27 LOW).
5. Mostrar estado da válvula e bomba no Serial.
6. Consultar `GET http://localhost:5000/api/leituras/ultima`.
7. Ajustar alvo com `POST /api/comandos`, por exemplo `{"comando":7,"temperaturaAlvo":38}`.
8. Mostrar no Serial comando recebido e avaliado.

## Endpoints
- GET / — API online.
- GET /api/leituras/ultima — leitura recente.
- GET /api/comandos — comandos pendentes.

## Explicar
- Controle e proteções no ESP32, API não decide acionamento.
- HTTP/REST e SQLite; sem broker MQTT.
- Percepção, serviço/controle, atuação, comunicação e API/dados.
- Bomba não é apresentada no dashboard nem possui comando individual: acompanha o estado lógico da válvula.
- `valvulaAberta` é estado lógico, não confirmação física.

## Limitação
HTTP síncrono pode pausar brevemente o loop. Versão simplificada para protótipo didático, não instalação permanente.
