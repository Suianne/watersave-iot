#include "ValveController.h"
#include "../config/Config.h"
ValveController::ValveController(uint8_t relayPin) : relayPin_(relayPin), isOpen_(false) {}
void ValveController::begin() {
    isOpen_ = false;
    if (!ValveConfig::PHYSICAL_OUTPUT_ENABLED) {
        pinMode(relayPin_, INPUT);
        Serial.println(F("AVISO: rele da valvula desabilitado."));
        return;
    }
    // LOW em repouso: rele desacionado e valvula fechada.
    digitalWrite(relayPin_, !ValveConfig::RELAY_ACTIVE_LEVEL);
    pinMode(relayPin_, OUTPUT);
    Serial.println(F("Rele da valvula habilitado (HIGH abre)."));
}
void ValveController::setOpen(bool shouldOpen) { writeState(shouldOpen); }
void ValveController::open() { writeState(true); }
void ValveController::close() { writeState(false); }
void ValveController::writeState(bool shouldOpen) {
    if (!ValveConfig::PHYSICAL_OUTPUT_ENABLED) { isOpen_ = false; return; }
    digitalWrite(relayPin_, shouldOpen ? ValveConfig::RELAY_ACTIVE_LEVEL : !ValveConfig::RELAY_ACTIVE_LEVEL);
    isOpen_ = shouldOpen;
}
bool ValveController::isOpen() const { return isOpen_; }
