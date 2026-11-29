#include <Arduino.h>
#include <math.h>

#include "src/config/Config.h"
#include "src/sensors/TemperatureSensor.h"
#include "src/sensors/FlowSensor.h"
#include "src/actuators/ValveController.h"
#include "src/actuators/PumpController.h"
#include "src/services/WaterSaveService.h"
#include "src/services/HysteresisController.h"
#include "src/services/NvsTargetStore.h"
#include "src/network/NetworkManager.h"

TemperatureSensor temperatureSensor(Pins::TEMPERATURE_SENSOR);
FlowSensor flowSensor(Pins::FLOW_SENSOR);
ValveController valveController(Pins::VALVE_RELAY);
PumpController pumpController(Pins::PUMP_RELAY);

service::NvsTargetStore targetStore;
service::WaterSaveService waterSaveService(&targetStore);
network::NetworkManager networkManager;

unsigned long lastSerialLogMs = 0;

void processNetworkCommand(const network::NetworkCommand& command) {
    bool accepted = false;
    const bool targetIsValid =
        !command.hasTargetTemperature ||
        service::HysteresisController::isValidTarget(command.targetTemperature);

    if (targetIsValid) {
        if (command.code == 7) {
            accepted = command.hasTargetTemperature &&
                waterSaveService.setTargetTemperature(command.targetTemperature);
        } else {
            accepted = waterSaveService.handleCommand(command.code);
            if (accepted && command.hasTargetTemperature) {
                accepted = waterSaveService.setTargetTemperature(
                    command.targetTemperature
                );
            }
        }
    }

    Serial.print(F("[COMANDO] "));
    Serial.print(command.id);
    Serial.println(accepted ? F(" aceito.") : F(" recusado."));
    networkManager.confirmCommand(command.id);
}

void setup() {
    Serial.begin(115200);
    delay(200);

    Serial.println();
    Serial.println(F("WaterSave IoT - versao de demonstracao"));

    // Repouso seguro: valvula fechada, bomba desligada.
    valveController.begin();
    pumpController.begin();
    temperatureSensor.begin();
    flowSensor.begin();
    waterSaveService.begin(millis());
    networkManager.begin();

    Serial.println(F("Inicializacao concluida."));
}

void loop() {
    float rawTemperatureC = NAN;
    const bool newTemperatureSample = temperatureSensor.update(rawTemperatureC);
    flowSensor.update();

    service::Inputs inputs;
    inputs.newTemperatureSample = newTemperatureSample;
    inputs.temperatureRawC = rawTemperatureC;
    inputs.flowLpm = flowSensor.getFlowRateLitersPerMinute();

    // Controle local antes da comunicacao.
    waterSaveService.update(inputs, millis());

    const bool shouldOpen = waterSaveService.valveShouldBeOpen();
    // Abrindo: primeiro valvula, depois bomba. Fechando: bomba primeiro.
    if (shouldOpen) {
        valveController.setOpen(true);
        pumpController.setOn(true);
    } else {
        pumpController.setOn(false);
        valveController.setOpen(false);
    }

    const service::Telemetry telemetry = waterSaveService.telemetry();

    // Consulta comandos via HTTP; dashboard continua controlando a valvula logica.
    network::NetworkCommand command = {};
    if (networkManager.update(telemetry, command)) {
        processNetworkCommand(command);
    }

    const unsigned long now = millis();
    if (now - lastSerialLogMs >= 2000) {
        lastSerialLogMs = now;
        Serial.print(F("Temperatura: "));
        if (telemetry.temperatureValid) {
            Serial.print(telemetry.temperatureC, 2);
            Serial.print(F(" C"));
        } else {
            Serial.print(F("INVALIDA"));
        }
        Serial.print(F(" | Alvo: "));
        Serial.print(telemetry.targetC, 1);
        Serial.print(F(" C | Vazao: "));
        Serial.print(telemetry.flowLpm, 2);
        Serial.print(F(" L/min | Volume: "));
        Serial.print(telemetry.volumeL, 3);
        Serial.print(F(" L | Estado: "));
        Serial.print(static_cast<int>(telemetry.state));
        Serial.print(F(" | Valvula: "));
        Serial.print(telemetry.valveOpen ? F("ABERTA") : F("FECHADA"));
        Serial.print(F(" | Bomba: "));
        Serial.println(pumpController.isOn() ? F("LIGADA") : F("DESLIGADA"));
    }
}
