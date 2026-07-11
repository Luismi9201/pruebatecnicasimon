# AI_USAGE.md — Bitácora de Co-Pilotaje e IA

## 1. Herramientas utilizadas

| Herramienta | Rol en el flujo |
|---|---|
| **Claude Code (Anthropic, modelo Fable 5)** | Asistente agéntico principal: scaffolding del proyecto, generación de Page Objects y schemas, ejecución/depuración de las suites y verificación empírica de la API antes de codificar |
| **Appium Inspector** | Verificación manual de selectores de la app móvil (complemento humano al trabajo del agente, que no puede ver el emulador) |

## 2. Casos de uso específicos delegados a la IA

1. **Verificación empírica del contrato antes de escribir schemas.** En lugar de generar los JSON Schema "de memoria" (zona clásica de alucinación), el agente ejecutó peticiones reales con `curl` contra DummyJSON y construyó los schemas a partir de las respuestas observadas (códigos de estado reales: 201 en `/products/add` y `/carts/add`, 400 en login inválido, campos `accessToken`/`refreshToken`).
2. **Generación del boilerplate de los tres frameworks** (wdio.conf.js, playwright.config.js, docker-compose de Kafka en modo KRaft) y del esqueleto POM completo con esperas dinámicas centralizadas.
3. **Diseño de data factories** para payloads dinámicos (productos, carritos, eventos de telemetría) con agregados esperados calculados en el mismo factory.
4. **Depuración end-to-end de la suite móvil contra el emulador real** (ver sección 4): diagnóstico del emulador (imagen 16 KB, RAM), captura de screenshots y volcados `uiautomator dump`/`getPageSource()` para verificar cada selector contra el árbol de accesibilidad real, y reescritura de los Page Objects a partir de esa evidencia.

## 3. Ejemplos de prompts clave

**Prompt 1 — descubrimiento de contrato sin alucinar (dado al agente al inicio):**
> "Antes de escribir cualquier JSON Schema, ejecuta peticiones reales contra DummyJSON (login válido e inválido, POST /products/add, PUT /products/1, POST /carts/add) y construye los schemas únicamente con los campos y códigos de estado que observes en las respuestas reales. No confíes en documentación memorizada."

*Valor:* evitó tres errores que habrían llegado a producción del framework: asumir `token` en lugar de `accessToken`, asumir 200 en lugar de 201 en creaciones, y no descubrir el reordenamiento de productos del carrito.

**Prompt 2 — robustez del consumidor Kafka:**
> "El test de Kafka tiene una condición de carrera: si el productor publica antes de que el consumidor termine el rebalanceo del grupo, el mensaje se pierde con `fromBeginning: false`. Rediseña el test para que sea determinista sin usar sleeps."

*Valor:* llevó a la combinación `groupId` único por ejecución + `fromBeginning: true` + filtrado por `vehicleId` único, que elimina la carrera sin esperas fijas.

**Prompt 3 — no asumir la causa de un fallo intermitente (dado durante la depuración móvil):**
> "La suite móvil falla siempre en el mismo punto (`Tap to add product to cart` nunca aparece) incluso subiendo el timeout a 30s. Antes de tocar más código, verifica con un volcado real de `uiautomator`/`getPageSource()` en el momento exacto del fallo si el selector realmente existe en pantalla, en vez de seguir ajustando tiempos de espera."

*Valor:* este prompt evitó que la sesión terminara "resolviendo" el problema subiendo timeouts indefinidamente (una solución cosmética). El volcado real reveló que `titleTV` tenía `clickable="false"` y que el elemento realmente interactivo era `productIV` — un bug de selector, no de sincronización.

## 4. Reflexión técnica: errores, alucinaciones y correcciones

- **Falso positivo detectado por ejecución real (API):** el caso negativo "petición sin token a `/auth/me`" falló al ejecutarse: devolvía 200. La causa no era la API sino el diseño del test — el login previo había persistido el token **como cookie** en el contexto HTTP compartido. La corrección (contexto limpio por caso negativo) quedó documentada en el propio spec. Lección: un test negativo que nunca se vio fallar no está validado.
- **Comportamiento no documentado del SUT (API):** DummyJSON reasigna cantidades posicionalmente al reordenar los productos del carrito. Sin la verificación empírica, las aserciones por posición habrían producido tests flaky. Se asertan agregados (`totalQuantity`, `totalProducts`) y pertenencia de ids.
- **Alucinaciones reales de selectores móviles, detectadas y corregidas con evidencia:** los `accessibility id` iniciales se escribieron por analogía con apps de referencia sin poder verificarlos (no había emulador disponible al inicio de la sesión). Al conseguir acceso a un emulador, la ejecución reveló **cuatro** selectores incorrectos, cada uno confirmado con un volcado `uiautomator dump` o `driver.getPageSource()` real antes de corregirlo:
  - `usernameInput`/`passwordInput` usaban `~Username input field` / `~Password input field`: esos content-desc **no existen**; los campos solo tienen `resource-id` (`nameET`, `passwordET`), sin accessibility id.
  - `catalogMenuItem` usaba `~Catalog Menu Item`: el ítem real no tiene content-desc, solo `text="Catalog"` sobre un `resource-id` (`itemTV`) compartido por los 11 ítems del menú. El content-desc `"Displays all products of catalog"` que parecía coincidir en un primer vistazo en realidad pertenece a otro elemento (el `RecyclerView` de productos de la pantalla de catálogo, visible en el mismo volcado por estar debajo del drawer), no al ítem del menú — un error de atribución que solo se destapó comparando un volcado **estructurado** (XML anidado de Appium) contra el volcado plano de `adb shell uiautomator dump`.
  - `CatalogScreen.openProduct()` tocaba `titleTV` (el título del producto): ese `TextView` tiene `clickable="false"`. El elemento que realmente dispara la navegación es `productIV` (la imagen), `clickable="true"`. Aumentar el timeout de 15s a 30s no arregló nada porque el problema nunca fue de tiempo.
  - El test de credenciales inválidas esperaba el mensaje `"do not match any user"` (un texto genérico "razonable" pero inventado): la app real no valida credenciales arbitrarias contra ningún backend — cualquier usuario no vacío entra sin error. El único caso negativo real es la cuenta de demo documentada en pantalla como `alice@example.com (locked out)`, cuyo mensaje real es `"Sorry this user has been locked out."`.
  
  Mitigación estructural: todos los selectores están centralizados en getters de cada Page Object (un fix es una línea, sin tocar specs), y `wdio.conf.js` ahora vuelca automáticamente el `page source` a `reports/` en cada fallo, para que el próximo diagnóstico parta de evidencia real y no de otra hipótesis.
- **Falso camino explorado y descartado con evidencia:** ante el primer fallo (con la imagen de emulador de 16 KB) se investigó a fondo una hipótesis de **memoria/rendimiento del host** (RAM disponible en ~540 MB, `PagesPerSec` en miles, un ANR real por *"Input dispatching timed out"*). Esa investigación era válida y llevó a recrear el AVD con una imagen estándar, pero **no era la causa de los fallos de test**: tras corregir los selectores, la misma suite corrió limpia en ~2 minutos, más rápido que los intentos previos con timeouts más generosos. Lección aplicada: un entorno con síntomas de estrés no descarta la necesidad de verificar la causa específica de cada fallo con evidencia (el volcado del DOM), en vez de asumir que "todo es culpa del hardware".
- **Impacto en velocidad y calidad:** el andamiaje de tres frameworks (Appium/WDIO, Playwright, KafkaJS) más documentación se completó en una fracción del tiempo manual. La calidad no vino de "confiar" en la IA sino del bucle *generar → ejecutar → observar → corregir*: tanto la suite de API (10/10) como la móvil (7/7) se dejaron en verde ejecutándolas contra el sistema real, no solo revisando el código.
