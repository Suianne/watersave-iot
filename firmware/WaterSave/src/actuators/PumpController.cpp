#include "PumpController.h"
#include "../config/Config.h"
PumpController::PumpController(uint8_t relayPin) : relayPin_(relayPin), isOn_(false) {}
void PumpController::begin() {
    isOn_ = false;
    if (!PumpConfig::PHYSICAL_OUTPUT_ENABLED) {
        pinMode(relayPin_, INPUT);
        Serial.println(F("AVISO: rele da bomba desabilitado."));
        return;
    }
    // HIGH em repouso: rele desacionado e bomba parada.
    digitalWrite(relayPin_, !PumpConfig::RELAY_ACTIVE_LEVEL);
    pinMode(relayPin_, OUTPUT);
    Serial.println(F("Rele da bomba habilitado (LOW liga)."));
}
void PumpController::setOn(bool shouldRun) { writeState(shouldRun); }
void PumpController::turnOn() { writeState(true); }
void PumpController::turnOff() { writeState(false); }
void PumpController::writeState(bool shouldRun) {
    if (!PumpConfig::PHYSICAL_OUTPUT_ENABLED) { isOn_ = false; return; }
    digitalWrite(relayPin_, shouldRun ? PumpConfig::RELAY_ACTIVE_LEVEL : !PumpConfig::RELAY_ACTIVE_LEVEL);
    isOn_ = shouldRun;
}
bool PumpController::isOn() const { return isOn_; }
