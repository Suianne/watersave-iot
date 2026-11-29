# Firmware WaterSave

Sketch integrado para ESP32-WROOM, desenvolvido na Arduino IDE.

## O que faz
- Lê temperatura com DS18B20 e vazão com YF-S201.
- Controle automático com alvo padrão 35 °C e histerese 2 °C.
- Aplica proteções da camada de serviço.
- Aciona bomba e válvula juntas: a bomba fica ligada somente quando a válvula recebe comando de abertura.
- Envia telemetria e consulta comandos via HTTP.

## Camadas
```text
Sensores -> WaterSaveService -> ValveController + PumpController
                  +----------> NetworkManager -> API Flask
```
- sensors: leitura.
- services: controle, estados, validação e segurança.
- actuators: relés da válvula e bomba.
- network: Wi-Fi e HTTP.

A bomba é atuador interno, sem campo de telemetria, comando individual ou controle no dashboard; acompanha a válvula.

## GPIOs e níveis físicos testados
| Componente | GPIO | Acionado | Repouso |
|---|---:|---|---|
| DS18B20 DATA | 4 | — | — |
| YF-S201 SIGNAL | 25 | pulsos | — |
| Relé da válvula | 27 | HIGH abre | LOW fecha |
| Relé da bomba | 26 | LOW liga | HIGH desliga |

**Remaneje o sinal do YF-S201 para GPIO 25.** GPIO 27 agora é o relé da válvula. Verifique condicionamento; não conecte sinal de 5 V diretamente a GPIO.

## Arduino IDE
Instale OneWire, DallasTemperature e ArduinoJson 7.4.3 pelo Library Manager. Abra `firmware/WaterSave/WaterSave.ino` e selecione ESP32-WROOM.

## Rede
Configure localmente `src/network/NetworkConfig.h`: WIFI_SSID, WIFI_PASSWORD e API_BASE_URL. Não publique credenciais.

## Relés e potência
- Polaridades confirmadas em bancada: válvula HIGH, bomba LOW.
- Alimente módulos de relé pela tensão nominal especificada (não pelo GPIO).
- Cargas de 12 V usam fonte externa apropriada e contatos dos relés.
- Use COM/NO para manter as cargas desenergizadas em repouso; confirme pinagem e corrente.
- Válvula: positivo 12 V em COM, NO no positivo da válvula, negativo ao negativo da fonte.
- Bomba: COM/NO para desligar em repouso; não operar a seco ou contra saída bloqueada.
- Confira alimentação, corrente, contatos, cabos e proteção contra transientes.

## Sequência física
Inicialização: válvula fechada e bomba desligada. Ao abrir, firmware aciona válvula (GPIO 27 HIGH) e bomba (GPIO 26 LOW). Ao fechar/falhar, desliga bomba antes de fechar a válvula. Modo manual no dashboard comanda a válvula lógica, e a bomba acompanha essa saída.

API/dashboard não expõem bomba separadamente. `valvulaAberta` informa estado lógico comandado, não confirmação de movimento físico. Protótipo didático; não usar como instalação permanente.
