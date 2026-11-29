# Diagrama de ligação — percepção e atuadores
Referência de bancada para ESP32-WROOM. Conferir alimentação, corrente e terminais antes de energizar.

## Sinais
| Componente | Terminal | Destino |
|---|---|---|
| DS18B20 | VCC | 3V3 |
| DS18B20 | GND | GND |
| DS18B20 | DATA | GPIO 4 |
| Pull-up DS18B20 | resistor 5 kΩ | DATA–3V3 |
| YF-S201 | VCC | 5 V (verificar corrente) |
| YF-S201 | GND | GND |
| YF-S201 | SIGNAL | condicionamento + GPIO 25 |
| Relé válvula | IN | GPIO 27 (HIGH aciona) |
| Relé bomba | IN | GPIO 26 (LOW aciona) |
| Módulos relé | VCC/GND | alimentação nominal dos módulos |

## Potência 12 V — válvula normalmente fechada
- Positivo 12 V da fonte em COM.
- NO no positivo da válvula.
- Negativo da válvula no negativo da fonte.
- NC sem uso.
- GPIO 27 HIGH aciona relé e abre a válvula; LOW fecha.

## Potência 12 V — bomba
Use COM/NO para manter bomba desligada quando relé estiver desacionado. GPIO 26 LOW aciona o relé e liga a bomba; HIGH desliga. Confirmar terminais e corrente nominal.

## Sincronismo do firmware
```text
valveShouldBeOpen == true:
  GPIO 27 HIGH -> abrir válvula
  GPIO 26 LOW  -> ligar bomba

valveShouldBeOpen == false:
  GPIO 26 HIGH -> desligar bomba
  GPIO 27 LOW  -> fechar válvula
```
A bomba não possui comando separado e não é mostrada no dashboard/telemetria; segue o estado lógico da válvula.

## Pinos
| Função | GPIO |
|---|---:|
| DS18B20 | 4 |
| YF-S201 (mover sinal) | 25 |
| Relé bomba | 26 |
| Relé válvula | 27 |

GPIO 25 foi escolhido para evitar conflito do YF-S201 com o relé da válvula. Não conectar diretamente sinal de 5 V ao GPIO.

## Alimentação e segurança
- ESP32 por USB; DS18B20 em 3,3 V.
- YF-S201 conforme especificação e circuito de condicionamento.
- Módulos de relé na tensão nominal; bobinas não são alimentadas por GPIO.
- Bomba e válvula em fonte externa adequada, pelos contatos dos relés.
- Confirmar corrente da fonte/cargas, contatos, cabos e proteção contra transientes.
- Não operar bomba a seco ou com saída bloqueada.
