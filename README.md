# Estrategia de Pruebas Automatizadas — Plataforma de Telemetría y Movilidad

Suites de pruebas automatizadas para una **aplicación móvil** (SauceLabs My Demo App, Android) y su **capa de servicios API** (DummyJSON), con capa opcional de **eventos Kafka** para telemetría GPS.

| Capa | Framework | SUT | Estado |
|---|---|---|---|
| Móvil | WebdriverIO 9 + Appium 3 (UiAutomator2) | SauceLabs My Demo App v2.2.0 (`mda-2.2.0-25.apk`) | 7 casos, POM |
| API | Playwright Test + Ajv (JSON Schema) | https://dummyjson.com | 10 casos ✅ |
| Eventos (bonus) | KafkaJS + node:test | Kafka 3.9 local (Docker, KRaft) | 1 caso E2E |

---

## 1. Estrategia y priorización por riesgo

En una plataforma de telemetría/movilidad el riesgo de negocio se concentra en: (a) que el usuario **no pueda entrar** (login), (b) que la **transacción central falle** (carrito ≈ despacho de servicio) y (c) que los **datos viajen corruptos** entre servicios (contratos API / eventos). La priorización refleja ese orden:

| Prioridad | Flujo | Riesgo que mitiga |
|---|---|---|
| P0 | Login móvil (válido, inválido, campos vacíos) | Bloqueo total de usuarios autenticados |
| P0 | Autenticación API + encadenamiento de token | Corte de acceso a toda la capa de servicios |
| P1 | Añadir al carrito + badge + consistencia del ítem | Ruptura del flujo transaccional core |
| P1 | Contratos JSON Schema (productos, carritos, auth) | Roturas silenciosas entre servicios/versiones |
| P1 | SLA < 1.5 s en cada endpoint | Degradación percibida en tiempo real |
| P2 | Navegación catálogo ↔ detalle ↔ menú | Integridad del grafo de navegación |
| Bonus | Producir/consumir telemetría en Kafka | Pérdida o corrupción de eventos GPS |

**Decisiones de arquitectura contra la fragilidad (flakiness):**
- **Localizadores estables**: `accessibility id` y `resource-id`; cero XPath absolutos. Todos los selectores están centralizados en cada Page Object ([mobile-tests/page-objects/](mobile-tests/page-objects/)) — un cambio de UI se corrige en una sola línea.
- **Esperas dinámicas explícitas**: `waitForDisplayed`/`waitUntil` con mensajes de timeout accionables; ningún `pause()` fijo.
- **Aislamiento de estado**: la app se relanza en cada caso (`relaunchApp`), los payloads de API son dinámicos (data factory) y el consumidor Kafka usa `groupId` único por ejecución.
- **Aislamiento de entorno**: toda la configuración vive en `.env` (ver [.env.example](.env.example)); ningún spec lee `process.env` directamente.

---

## 2. Requisitos previos

| Herramienta | Versión mínima | Notas |
|---|---|---|
| Node.js | 18+ (probado con 25) | https://nodejs.org |
| Java JDK | 11+ (probado con 21) | Requerido por Android SDK y Allure |
| Android Studio + SDK | API 30+ | Solo para la suite móvil |
| Docker Desktop | reciente | Solo para la suite Kafka (opcional) |

### Variables de entorno del sistema (Windows)

```powershell
# Ajusta la ruta si tu SDK está en otro lugar (por defecto con Android Studio):
[Environment]::SetEnvironmentVariable('ANDROID_HOME', "$env:LOCALAPPDATA\Android\Sdk", 'User')
[Environment]::SetEnvironmentVariable('Path', $env:Path + ";$env:LOCALAPPDATA\Android\Sdk\platform-tools;$env:LOCALAPPDATA\Android\Sdk\emulator", 'User')
# JAVA_HOME debe apuntar al JDK, p. ej.:
# [Environment]::SetEnvironmentVariable('JAVA_HOME', 'C:\Program Files\Eclipse Adoptium\jdk-21...', 'User')
```

> Abre una terminal **nueva** después de setear variables. Verifica con `adb --version` y `java -version`.

### Emulador Android

En Android Studio → **Device Manager → Create Device** (p. ej. Pixel 6, API 33) y déjalo corriendo, o por CLI:

```powershell
emulator -avd <NOMBRE_DEL_AVD>
adb devices   # debe listar el emulador como "device"
```

### APK bajo prueba

Descarga `mda-2.2.0-25.apk` desde [releases de my-demo-app-android](https://github.com/saucelabs/my-demo-app-android/releases) y colócala en la **raíz del repo** (o apunta `APP_PATH` en `.env` a su ubicación). La APK no se versiona en git.

---

## 3. Instalación

```powershell
git clone <URL_DEL_REPO>
cd <repo>
npm install                      # instala Playwright, WebdriverIO, Appium, KafkaJS, etc.
npm run setup:appium-driver      # instala el driver UiAutomator2 de Appium (una sola vez)
copy .env.example .env           # configura variables (los defaults funcionan tal cual)
```

Diagnóstico opcional del entorno móvil: `npm run appium:doctor`

---

## 4. Ejecución de las suites

### API (no requiere emulador ni Docker)

```powershell
npm run test:api        # 10 casos: estado, cabeceras, contratos JSON Schema, SLA < 1.5s
npm run report:api      # abre el reporte HTML de Playwright
```

### Móvil (requiere emulador corriendo + APK en la raíz)

```powershell
npm run test:mobile           # 7 casos: login, navegación, carrito (Appium se levanta solo)
npm run test:mobile:login     # solo la suite de login
npm run report:mobile         # genera y abre el reporte Allure (con screenshots de fallos)
```

### Eventos Kafka (requiere Docker)

```powershell
npm run kafka:up        # levanta Kafka 3.9 (KRaft) en localhost:9092
npm run test:events     # produce y consume telemetría en gps-raw-events, valida contrato
npm run kafka:down      # apaga el broker
```

---

## 5. Estructura del repositorio

```
/
├── .gitignore
├── .env.example            # Plantilla de variables (copiar a .env)
├── README.md               # Esta guía
├── AI_USAGE.md             # Bitácora de co-pilotaje con IA
├── docker-compose.yml      # Kafka local ligero (KRaft, sin ZooKeeper)
├── package.json            # Scripts y dependencias de las 3 suites
├── mobile-tests/           # Suite móvil (WebdriverIO + Appium, POM)
│   ├── wdio.conf.js        #   Capabilities, Appium service, Allure, esperas globales
│   ├── data/users.js       #   Datos de prueba aislados
│   ├── page-objects/       #   AppScreen (base), Menu, Login, Catalog, ProductDetail, Cart
│   └── specs/              #   login / navigation / cart
├── api-tests/              # Suite de API (Playwright + Ajv)
│   ├── playwright.config.js
│   ├── config/             #   env.js, helpers (schema+SLA), data-factory, schemas/
│   └── specs/              #   auth / products / carts
└── event-tests/            # Suite de eventos Kafka (bonus)
    └── specs/telemetry.spec.js
```

---

## 6. Metodología del SLA de rendimiento

Cada test de API mide el tiempo alrededor de la petición y aserta `< 1500 ms` (configurable vía `SLA_MS`). En el `beforeAll` de cada spec se hace una petición de *warm-up* sobre el mismo contexto HTTP para que el SLA mida el **tiempo de respuesta del servicio** y no el handshake TLS/DNS inicial de la máquina local. Los retries están deshabilitados en local para no enmascarar violaciones del SLA.

## 7. Hallazgos documentados durante el desarrollo

1. **Reordenamiento en `/carts/add`**: DummyJSON puede reordenar los productos de la respuesta y reasignar cantidades posicionalmente. Las aserciones de negocio se hacen sobre agregados (`totalQuantity`, `totalProducts`) y pertenencia de ids, no sobre el orden ([carts.spec.js](api-tests/specs/carts.spec.js)).
2. **Token vía cookie**: el login de DummyJSON también persiste el token como cookie; un contexto HTTP compartido autenticaba la petición "sin token". El caso negativo usa un contexto limpio ([auth.spec.js](api-tests/specs/auth.spec.js)).

## 8. Troubleshooting

| Síntoma | Causa probable | Solución |
|---|---|---|
| `adb: not found` | `ANDROID_HOME`/Path sin configurar | Sección 2 y abrir terminal nueva |
| Appium no encuentra el dispositivo | Emulador apagado | `emulator -avd <AVD>` y verificar `adb devices` |
| `Could not find app` | APK fuera de la raíz | Ajustar `APP_PATH` en `.env` |
| Selector no encontrado en móvil | Versión de APK distinta a 2.2.0 | Verificar con Appium Inspector y corregir el selector en el page object correspondiente |
| `No fue posible conectar al broker` | Kafka apagado | `npm run kafka:up` y esperar el healthcheck |
| SLA falla esporádicamente | Latencia real de red | El SLA es una aserción de negocio: revisar red antes de subir `SLA_MS` |
