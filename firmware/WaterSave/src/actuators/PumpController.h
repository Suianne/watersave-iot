#ifndef WATERSAVE_PUMP_CONTROLLER_H
#define WATERSAVE_PUMP_CONTROLLER_H
#include <Arduino.h>
class PumpController {
public:
    explicit PumpController(uint8_t relayPin);
    void begin();
    void setOn(bool shouldRun);
    void turnOn();
    void turnOff();
    bool isOn() const;
private:
    uint8_t relayPin_;
    bool isOn_;
    void writeState(bool shouldRun);
};
#endif
