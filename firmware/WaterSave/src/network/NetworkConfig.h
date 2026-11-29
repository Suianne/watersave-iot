#ifndef WATERSAVE_NETWORK_CONFIG_H
#define WATERSAVE_NETWORK_CONFIG_H

// Configure localmente. Não publique credenciais reais no repositório.
namespace NetworkConfig {
constexpr char WIFI_SSID[] = "Suy";
constexpr char WIFI_PASSWORD[] = "iflo0772";
constexpr char API_BASE_URL[] = "http://10.108.206.104:5000";

constexpr unsigned long COMMUNICATION_INTERVAL_MS = 2000;
constexpr unsigned long RECONNECT_INTERVAL_MS = 5000;
constexpr unsigned long HTTP_TIMEOUT_MS = 700;
}

#endif
