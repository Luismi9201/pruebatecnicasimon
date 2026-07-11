# Estrategia de Pruebas Automatizadas — Plataforma de Telemetría y Movilidad

Suites de pruebas automatizadas para una **aplicación móvil** (SauceLabs My Demo App, Android) y su **capa de servicios API** (DummyJSON), con capa opcional de **eventos Kafka** para telemetría GPS.

| Capa | Framework | SUT | Estado |
|---|---|---|---|
| Móvil | WebdriverIO 9 + Appium 3 (UiAutomator2) | SauceLabs My Demo App v2.2.0 (`mda-2.2.0-25.apk`) | 7 casos ✅ |
| API | Playwright Test + Ajv (JSON Schema) | https://dummyjson.com | 10 casos ✅ |
| Eventos (bonus) | KafkaJS + node:test | Kafka 3.9 local (Docker, KRaft) | 1 caso E2E ✅ |

Las tres suites son **independientes**: puedes correr API sin emulador, Kafka sin Android, y móvil sin Docker.

---

## 1. Estrategia y priorización por riesgo

En una plataforma de telemetría/movilidad el riesgo de negocio se concentra en: (a) que el usuario **no pueda entrar** (login), (b) que la **transacción central falle** (carrito ≈ despacho de servicio) y (c) que los **datos viajen corruptos** entre servicios (contratos API / eventos). La priorización refleja ese orden:

| Prioridad | Flujo | Riesgo que mitiga |
|---|---|---|
| P0 | Login móvil (válido, locked-out, campos vacíos) | Bloqueo total de usuarios autenticados |
| P0 | Autenticación API + encadenamiento de token | Corte de acceso a toda la capa de servicios |
| P1 | Añadir al carrito + badge + consistencia del ítem | Ruptura del flujo transaccional core |
| P1 | Contratos JSON Schema (productos, carritos, auth) | Roturas silenciosas entre servicios/versiones |
| P1 | SLA < 1.5 s en cada endpoint | Degradación percibida en tiempo real |
| P2 | Navegación catálogo ↔ detalle ↔ menú | Integridad del grafo de navegación |
| Bonus | Producir/consumir telemetría en Kafka | Pérdida o corrupción de eventos GPS |

**Decisiones de arquitectura contra la fragilidad (flakiness):**
- **Localizadores estables**: `accessibility id` y `resource-id` (texto solo cuando no hay alternativa); cero XPath absolutos. Selectores centralizados en Page Objects ([mobile-tests/page-objects/](mobile-tests/page-objects/)).
- **Esperas dinámicas explícitas**: `waitForDisplayed` / `waitUntil` con mensajes accionables; ningún `pause()` fijo. Timeout global móvil: 30 s (`waitforTimeout` en `wdio.conf.js`).
- **Aislamiento de estado**: la app se relanza en cada caso (`relaunchApp` + `clearApp` cuando está disponible); payloads de API dinámicos (data factory); consumidor Kafka con `groupId` único por ejecución.
- **Aislamiento de entorno**: configuración en `.env` (ver [.env.example](.env.example)). La capa API la lee vía [api-tests/config/env.js](api-tests/config/env.js); la móvil vía [mobile-tests/wdio.conf.js](mobile-tests/wdio.conf.js); Kafka lee `KAFKA_BROKER` / `KAFKA_TOPIC` en el spec de eventos.
- **Mitigación de diálogos de sistema**: el catálogo espera “Products” descartando el diálogo nativo “Don't Show Again” (compatibilidad 16 KB) si aparece.

---

## 2. Requisitos previos

| Herramienta | Versión mínima | Notas |
|---|---|---|
| Node.js | 18+ (probado con 25) | https://nodejs.org |
| Java JDK | 11+ (probado con 21) | Requerido por Android SDK / Appium y Allure |
| Android SDK + emulador **o** teléfono | API 30+ | Solo suite móvil. Android Studio es la forma cómoda de instalar el SDK/AVD; **no hace falta tener el IDE abierto** para ejecutar los tests |
| Docker Desktop | reciente | Solo suite Kafka (bonus, opcional) |

### Variables de entorno del sistema (Windows)

```powershell
# Persistente (recomendado). Abre una terminal NUEVA después de setearlas:
[Environment]::SetEnvironmentVariable('ANDROID_HOME', "$env:LOCALAPPDATA\Android\Sdk", 'User')
[Environment]::SetEnvironmentVariable('Path', $env:Path + ";$env:LOCALAPPDATA\Android\Sdk\platform-tools;$env:LOCALAPPDATA\Android\Sdk\emulator", 'User')
# JAVA_HOME debe apuntar al JDK, p. ej.:
# [Environment]::SetEnvironmentVariable('JAVA_HOME', 'C:\Program Files\Eclipse Adoptium\jdk-21...', 'User')
```

> `SetEnvironmentVariable(..., 'User')` **no actualiza** procesos ya abiertos (p. ej. Cursor). Por eso `wdio.conf.js` también autodetecta `%LOCALAPPDATA%\Android\Sdk` si `ANDROID_HOME` / `ANDROID_SDK_ROOT` no están definidos en el proceso actual.
>
> Verifica con: `adb --version` y `java -version`.

### Emulador o dispositivo Android

**Emulador (recomendado para demos):** Android Studio → Device Manager → Create Device.

- Prefiere una imagen **`google_apis` estándar** (sin sufijo `ps16k` / 16 KB). Las imágenes de 16 KB muestran un diálogo de compatibilidad con la APK de demo.
- Ejemplo: Pixel 6, API 34.

```powershell
emulator -avd <NOMBRE_DEL_AVD>
adb devices   # debe listar el dispositivo como "device"
```

**Teléfono real:** activa Depuración USB, conecta por cable, acepta el diálogo RSA y verifica con `adb devices`.

### APK bajo prueba

Descarga `mda-2.2.0-25.apk` desde [releases de my-demo-app-android](https://github.com/saucelabs/my-demo-app-android/releases) y colócala en la **raíz del repo** (o apunta `APP_PATH` en `.env`). La APK no se versiona en git.

---

## 3. Instalación

```powershell
git clone <URL_DEL_REPO>
cd <repo>
npm install                      # Playwright, WebdriverIO, Appium, KafkaJS, Allure, etc.
npm run setup:appium-driver      # driver UiAutomator2 (una sola vez)
copy .env.example .env           # defaults válidos para API + Kafka local + APK en raíz
```

Diagnóstico opcional del entorno móvil: `npm run appium:doctor`

---

## 4. Ejecución de las suites

### API (no requiere emulador ni Docker)

```powershell
npm run test:api        # 10 casos: estado, cabeceras, contratos JSON Schema, SLA < 1.5s
npm run report:api      # abre el reporte HTML de Playwright (reports/api-report)
```

### Móvil (requiere emulador/teléfono + APK)

```powershell
npm run test:mobile           # 7 casos: login, navegación, carrito (Appium se levanta solo)
npm run test:mobile:login     # solo la suite de login
npm run report:mobile         # genera y abre Allure (screenshots + pagesource en fallos)
```

Appium se inicia automáticamente con WDIO en el puerto `4723`. Para inspeccionar selectores con **Appium Inspector**, levanta el servidor a mano en otra terminal (y no corras `test:mobile` a la vez):

```powershell
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
npx appium --address 127.0.0.1 --port 4723 --allow-cors
```

### Eventos Kafka (requiere Docker; bonus)

```powershell
npm run kafka:up        # Kafka 3.9 (KRaft) en localhost:9092 (contenedor qa-kafka)
npm run test:events     # produce + consume en gps-raw-events; valida integridad, key y JSON Schema
npm run kafka:down      # apaga el broker
```

El test E2E con KafkaJS:
1. Publica un JSON de telemetría dinámico (`vehicleId`, `lat`, `lng`, `speed`, `timestamp`).
2. Lo consume filtrando por `vehicleId` único (evita colisiones con mensajes previos).
3. Aserciones: payload idéntico, clave de partición = `vehicleId`, contrato Ajv.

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
├── mda-2.2.0-25.apk        # APK bajo prueba (local; no versionada)
├── mobile-tests/           # Suite móvil (WebdriverIO + Appium, POM)
│   ├── wdio.conf.js        #   ANDROID_HOME, capabilities, Appium service, Allure
│   ├── data/users.js       #   Credenciales de demo (válido / locked-out)
│   ├── page-objects/       #   AppScreen, Menu, Login, Catalog, ProductDetail, Cart
│   └── specs/              #   login / navigation / cart
├── api-tests/              # Suite de API (Playwright + Ajv)
│   ├── playwright.config.js
│   ├── config/             #   env.js, helpers, data-factory, schemas/
│   └── specs/              #   auth / products / carts
├── event-tests/            # Suite Kafka (bonus)
│   └── specs/telemetry.spec.js
└── reports/                # Generados en runtime (gitignore): Allure, Playwright, pagesource_*.xml
```

---

## 6. Metodología del SLA de rendimiento

Cada test de API mide el tiempo alrededor de la petición y aserta `< 1500 ms` (configurable vía `SLA_MS`). En el `beforeAll` de cada spec se hace una petición de *warm-up* sobre el mismo contexto HTTP para que el SLA mida el **tiempo de respuesta del servicio** y no el handshake TLS/DNS inicial. Los retries están deshabilitados en local para no enmascarar violaciones del SLA.

---

## 7. Hallazgos documentados durante el desarrollo

**API**

1. **Reordenamiento en `/carts/add`**: DummyJSON puede reordenar los productos de la respuesta y reasignar cantidades posicionalmente. Las aserciones de negocio se hacen sobre agregados (`totalQuantity`, `totalProducts`) y pertenencia de ids, no sobre el orden ([carts.spec.js](api-tests/specs/carts.spec.js)).
2. **Token vía cookie**: el login de DummyJSON también persiste el token como cookie; un contexto HTTP compartido autenticaba la petición "sin token". El caso negativo usa un contexto limpio ([auth.spec.js](api-tests/specs/auth.spec.js)).

**Móvil** (verificados con `uiautomator dump` / `driver.getPageSource()` — detalle en [AI_USAGE.md](AI_USAGE.md))

3. **Emulador con page size de 16 KB**: imágenes `..._ps16k` muestran el diálogo nativo “Android App Compatibility”. Mitigación preferida: recrear el AVD con imagen `google_apis` estándar. Mitigación en código: `CatalogScreen.waitForScreen()` descarta “Don't Show Again” mientras espera el catálogo.
4. **El botón de navegación al detalle no es el título**: `titleTV` tiene `clickable="false"`; se hace click en la imagen (`Product Image` / `productIV`) ([CatalogScreen.js](mobile-tests/page-objects/CatalogScreen.js)).
5. **Usuario/contraseña sin accessibility id**: se usan `resource-id` (`nameET`, `passwordET`) ([LoginScreen.js](mobile-tests/page-objects/LoginScreen.js)).
6. **Ítem "Catalog" del menú sin content-desc**: se localiza por texto `Catalog` ([MenuComponent.js](mobile-tests/page-objects/MenuComponent.js)).
7. **No hay backend real de login**: cualquier usuario no vacío entra. El único negativo real es `alice@example.com` (locked out) → mensaje `"Sorry this user has been locked out."` ([login.spec.js](mobile-tests/specs/login.spec.js), [users.js](mobile-tests/data/users.js)).

**Kafka**

8. **Condición de carrera productor/consumidor**: con `groupId` fijo y `fromBeginning: false`, el mensaje puede publicarse antes del rebalanceo y “perderse” para el test. Solución: `groupId` único por ejecución + `fromBeginning: true` + filtro por `vehicleId` único ([telemetry.spec.js](event-tests/specs/telemetry.spec.js)).

---

## 8. Troubleshooting

| Síntoma | Causa probable | Solución |
|---|---|---|
| `adb: not found` | SDK/Path sin configurar | Sección 2; abrir terminal nueva |
| `Neither ANDROID_HOME nor ANDROID_SDK_ROOT...` | Variable de usuario seteada pero el IDE ya estaba abierto | Reiniciar la terminal/IDE, o confiar en la autodetección de `wdio.conf.js` |
| Appium no encuentra el dispositivo | Emulador/teléfono apagado u offline | `adb devices` debe mostrar `device` |
| `Could not find app` | APK fuera de la raíz | Ajustar `APP_PATH` en `.env` |
| Diálogo “App isn't 16 KB compatible” | AVD con imagen `..._ps16k` | Recrear AVD con `google_apis` estándar (hallazgo 3) |
| Selector no encontrado | Selector no verificado contra la UI real | No subir timeouts a ciegas: revisar `reports/pagesource_*.xml` (volcado automático en fallos) y Allure |
| Appium Inspector: `Could not connect to ...4723` | No hay servidor Appium escuchando | `npx appium --address 127.0.0.1 --port 4723 --allow-cors` (sin `test:mobile` en paralelo) |
| Allure muestra “Test defects” antiguos | `allure-results` acumula historial | Limpiar `reports/allure-results` y volver a correr `test:mobile` antes de `report:mobile` |
| `No fue posible conectar al broker` | Kafka apagado o aún arrancando | `npm run kafka:up` y esperar estado `healthy` (`docker ps`) |
| SLA falla esporádicamente | Latencia real de red | Revisar red antes de subir `SLA_MS`; el SLA es aserción de negocio |
