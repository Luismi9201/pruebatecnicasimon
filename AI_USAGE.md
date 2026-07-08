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
4. **Depuración de fallos reales** durante la ejecución (ver sección 4).

## 3. Ejemplos de prompts clave

**Prompt 1 — descubrimiento de contrato sin alucinar (dado al agente al inicio):**
> "Antes de escribir cualquier JSON Schema, ejecuta peticiones reales contra DummyJSON (login válido e inválido, POST /products/add, PUT /products/1, POST /carts/add) y construye los schemas únicamente con los campos y códigos de estado que observes en las respuestas reales. No confíes en documentación memorizada."

*Valor:* evitó tres errores que habrían llegado a producción del framework: asumir `token` en lugar de `accessToken`, asumir 200 en lugar de 201 en creaciones, y no descubrir el reordenamiento de productos del carrito.

**Prompt 2 — robustez del consumidor Kafka:**
> "El test de Kafka tiene una condición de carrera: si el productor publica antes de que el consumidor termine el rebalanceo del grupo, el mensaje se pierde con `fromBeginning: false`. Rediseña el test para que sea determinista sin usar sleeps."

*Valor:* llevó a la combinación `groupId` único por ejecución + `fromBeginning: true` + filtrado por `vehicleId` único, que elimina la carrera sin esperas fijas.

## 4. Reflexión técnica: errores, alucinaciones y correcciones

- **Falso positivo detectado por ejecución real:** el caso negativo "petición sin token a `/auth/me`" falló al ejecutarse: devolvía 200. La causa no era la API sino el diseño del test — el login previo había persistido el token **como cookie** en el contexto HTTP compartido. La corrección (contexto limpio por caso negativo) quedó documentada en el propio spec. Lección: un test negativo que nunca se vio fallar no está validado.
- **Comportamiento no documentado del SUT:** DummyJSON reasigna cantidades posicionalmente al reordenar los productos del carrito. Sin la verificación empírica, las aserciones por posición habrían producido tests flaky. Se asertan agregados (`totalQuantity`, `totalProducts`) y pertenencia de ids.
- **Riesgo de alucinación en selectores móviles:** los `accessibility id` de la app se tomaron del código y ejemplos oficiales de Sauce Labs, pero los generados por IA se tratan como *hipótesis a verificar* con Appium Inspector sobre la APK real. Mitigación estructural: todos los selectores están centralizados en getters de cada Page Object, de modo que corregir uno es un cambio de una línea sin tocar los specs.
- **Impacto en velocidad y calidad:** el andamiaje de tres frameworks (Appium/WDIO, Playwright, KafkaJS) más documentación se completó en una fracción del tiempo manual. La calidad no vino de "confiar" en la IA sino del bucle *generar → ejecutar → observar → corregir*: la suite de API se ejecutó contra el servicio real hasta quedar 10/10 en verde, y cada hallazgo del SUT quedó documentado como comentario en el código.
