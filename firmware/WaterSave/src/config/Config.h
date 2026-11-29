#ifndef WATERSAVE_CONFIG_H
#define WATERSAVE_CONFIG_H
#include <Arduino.h>

// Configuracoes da demo - ESP32-WROOM.
namespace Pins {
constexpr uint8_t TEMPERATURE_SENSOR = 4;
constexpr uint8_t FLOW_SENSOR = 25;       // YF-S201 SIGNAL remanejado
constexpr uint8_t VALVE_RELAY = 27;      // HIGH abre a valvula
constexpr uint8_t PUMP_RELAY = 26;        // LOW liga a bomba
}
namespace ThermalConfig {
constexpr float TARGET_TEMPERATURE_C = 35.0f;
constexpr float HYSTERESIS_C = 2.0f;
constexpr float ACTIVATION_TEMPERATURE_C = TARGET_TEMPERATURE_C - HYSTERESIS_C; // 33 C
constexpr float CLOSE_TEMPERATURE_C = TARGET_TEMPERATURE_C - (2.0f * HYSTERESIS_C); // 31 C
constexpr uint8_t VALID_READINGS_TO_REOPEN = 2; // leitura estável antes de abrir
}
namespace TemperatureConfig {
constexpr uint8_t RESOLUTION_BITS = 12;
constexpr unsigned long READ_INTERVAL_MS = 1000;
constexpr unsigned long CONVERSION_TIME_MS = 750;
constexpr float MIN_VALID_TEMPERATURE_C = -55.0f;
constexpr float MAX_VALID_TEMPERATURE_C = 125.0f;
}
namespace FlowConfig {
constexpr unsigned long UPDATE_INTERVAL_MS = 1000;
constexpr float CALIBRATION_FACTOR_HZ_PER_L_MIN = 7.5f;
}
namespace ValveConfig {
constexpr uint8_t RELAY_ACTIVE_LEVEL = HIGH;
constexpr bool PHYSICAL_OUTPUT_ENABLED = true;
}
namespace PumpConfig {
constexpr uint8_t RELAY_ACTIVE_LEVEL = LOW;
constexpr bool PHYSICAL_OUTPUT_ENABLED = true;
}
namespace PowerConfig {
constexpr float LOGIC_VOLTAGE_V = 3.3f;
constexpr float TEMPERATURE_SENSOR_VOLTAGE_V = 3.3f;
constexpr float FLOW_SENSOR_VOLTAGE_V = 5.0f;
constexpr float RELAY_MODULE_VOLTAGE_V = 5.0f; // conferir tensao nominal
constexpr float SOLENOID_VALVE_VOLTAGE_V = 12.0f;
constexpr float PUMP_VOLTAGE_V = 12.0f;
}
#endif // WATERSAVE_CONFIG_H
