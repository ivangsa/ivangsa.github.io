---
title: "DDD as Code: cuando leer Markdown es el cuello de botella"
date: 2026-12-17
summary: "Los agentes escriben Markdown más rápido de lo que nadie puede leerlo. En esta charla en el Coruña JUG propongo DDD as Code: modelos compactos que un ingeniero puede leer y aprobar, y que un agente puede implementar, verificar y convertir en código."
tags:
  - ddd
  - zenwave
  - ai
  - architecture
  - formal-verification
  - spanish
featured: true
duration: "46 min"
slides: https://arcadia-editions.github.io/arcadia-editions-slides/2026-12-17-coruna-jug
video: https://youtu.be/uspfauEA6MY
event: https://www.eventbrite.es/e/ai-assisted-domain-driven-development-segunda-parte-tickets-2006010637818
---

Di esta charla en el Coruña JUG el 17 de diciembre de 2026, con el título *Agentic Engineering: what comes next*. La idea central es DDD as Code: escribir las especificaciones para los agentes como modelos de dominio, en vez de escribirlas en Markdown. Alrededor de esos modelos van las otras tres propuestas: verificación formal, Verification Contract y arquitectura consistente.

> El vídeo es la versión editada. También está [la charla completa](https://youtu.be/ir68tzvwy6k), con las preguntas del público y la parte de self-contained systems. Las herramientas de las que hablo son [ZenWave SDK](https://www.zenwave360.io/) y sus dos lenguajes, ZFL y ZDL, y son open source.

Lo que sigue es un resumen escrito a partir de la transcripción. Cada enlace de tiempo abre el vídeo en ese punto.

## Los cuellos de botella de 2026

**[0:23](https://youtu.be/uspfauEA6MY?t=23)** Hace más o menos un año llegaron modelos capaces de programar con una calidad parecida a la de un desarrollador senior, y de trabajar solos durante cada vez más tiempo. El primer cuello de botella fue la revisión de código: sacaban más código del que éramos capaces de revisar e integrar.

**[1:13](https://youtu.be/uspfauEA6MY?t=73)** Para aprovechar esos bucles largos surgió Spec-Driven Development, con frameworks como OpenSpec y Spec Kit. Y ahí llegó el segundo, que es en el que yo me quedé ahogado: un LLM escribe mucho más Markdown del que un humano puede leer, y además tiende a rellenar huecos e inventar un poco de más.

**[2:05](https://youtu.be/uspfauEA6MY?t=125)** En septiembre y octubre empezó a hablarse de verificación formal. Es una respuesta a algo que perdimos con los bucles agénticos largos.

**[2:39](https://youtu.be/uspfauEA6MY?t=159)** Antes, un desarrollo te llevaba semanas o meses, y todo ese tiempo estabas interactuando con el software. Hacías demos con compañeros, con el Product Owner y con stakeholders, había un equipo de QA, integrabas con otros microservicios... Muchos errores de diseño salían ahí, porque estábamos expuestos al software. Con un bucle agéntico que te devuelve todo hecho perdemos esa exposición, y hay errores que ni sabemos que están ahí.

**[3:49](https://youtu.be/uspfauEA6MY?t=229)** El tercer cuello de botella es validar el resultado. Y por último está la consistencia de la arquitectura: los agentes copian los patrones que encuentran, y si encuentran malos patrones copian malos patrones.

## Cuatro pilares para cuando el código es barato

**[4:51](https://youtu.be/uspfauEA6MY?t=291)** El código se ha hecho barato, pero la ingeniería de software sigue importando. Siguen siendo difíciles cuatro cosas, y para cada una traigo una propuesta:

| Lo que sigue siendo difícil | Propuesta |
| --- | --- |
| Entender el dominio | DDD as Code |
| Probar que el diseño es correcto | Verificación formal |
| Validar el resultado | Verification Contract |
| Mantener baja la entropía | Arquitectura determinista |

**[7:11](https://youtu.be/uspfauEA6MY?t=431)** Todo esto va sobre todo en el bucle humano, el del diseño, antes de entregar la especificación a los agentes. Creo que el bucle agéntico va a evolucionar mucho por su cuenta. Lo conté con más detalle en [los dos bucles de Spec-Driven Development](/articles/sdd-two-loops-model-driven-human-in-the-loop/).

## Cómo me ahogué en Markdown

**[8:44](https://youtu.be/uspfauEA6MY?t=524)** Todo lo que cuento lo probé en [Arcadia Editions](https://github.com/arcadia-editions), una empresa ficticia que monté para experimentar con gobierno de eventos. No me valía un CRUD, necesitaba por lo menos 4 o 5 microservicios intercambiando mensajes con Kafka, con sus OpenAPI y AsyncAPI. La hice con agentes, muchas veces dictando desde el móvil.

**[9:43](https://youtu.be/uspfauEA6MY?t=583)** Intenté aplicar Spec-Driven Development y dejé que Claude Code gestionara las especificaciones mientras yo dictaba. Hice un parón de dos semanas y, al volver, ya no tenía la misma sesión. Abrí aquello y no sabía por dónde seguir. Le preguntaba a una sesión nueva qué cosas había puesto yo y qué cosas se había inventado el agente, y no sabía decírmelo.

Sobre este problema escribí [Reading Markdown is the bottleneck](/articles/sdd-markdown-is-the-bottleneck/).

## DDD as Code: especificaciones que te apetece leer

**[10:23](https://youtu.be/uspfauEA6MY?t=623)** La propuesta es usar lo que llevamos 20 años aprendiendo a hacer: Event Storming, bounded contexts, agregados, máquinas de estado, comandos, eventos... y representarlo como código, en dos lenguajes de dominio. Tienen que ser compactos para que un humano los entienda y los apruebe, y tener la información suficiente para que un LLM los pueda implementar.

### ZFL: el flujo de negocio

**[12:02](https://youtu.be/uspfauEA6MY?t=722)** ZFL representa una sesión de Event Storming a nivel de proceso. Ahí se habla de hechos de negocio, no de APIs ni de Kafka. Al principio pensaba que lo más importante eran los eventos, pero la pieza central resultaron ser las policies: cuando sucede un evento, qué otras cosas tienen que suceder.

**[13:46](https://youtu.be/uspfauEA6MY?t=826)** Cada post-it de policy es un bloque: cuando pasa este evento, ejecuta este comando, en este servicio, y emite estos otros eventos. Eso es el 80 % del lenguaje.

**[15:01](https://youtu.be/uspfauEA6MY?t=901)** A partir de ese texto se dibujan los diagramas: el Event Storming original, los sistemas que intervienen y los diagramas de secuencia de cada alternativa. Sirven para validar que ese es el flujo que quieres implementar. ZFL es relativamente nuevo y todavía no lo he usado en producción.

### ZDL: cada microservicio por dentro

**[16:39](https://youtu.be/uspfauEA6MY?t=999)** Para diseñar cada servicio bajamos un nivel, a ZDL. Este lenguaje lo creé hace cuatro años, inspirado en JHipster, y sí lo he usado en producción.

**[16:56](https://youtu.be/uspfauEA6MY?t=1016)** Describe lo que dura. Puedes rehacer una aplicación dentro de un año en otro lenguaje, pero los datos, las APIs y los eventos van a seguir ahí, así que hay que diseñarlos con cabeza.

**[18:35](https://youtu.be/uspfauEA6MY?t=1115)** Un microservicio normal, con sus entidades, su API REST y sus eventos, cabe en unas 150 líneas. De ahí puedes exportar OpenAPI, AsyncAPI, código, tests, diagramas de estados, diagramas de clases...

**[19:59](https://youtu.be/uspfauEA6MY?t=1199)** Los dos lenguajes juntos forman un grafo conectado, porque los eventos y los comandos se llaman igual en los dos sitios. Un linter puede comprobarlo, y un LLM puede razonar sobre él: qué está sucediendo y qué puede ir mal.

La explicación completa, con ejemplos, está en [Domain-Driven Design as Code](/articles/three-pillars-domain-driven-design-as-code/).

## Las cifras de Arcadia Editions

**[20:54](https://youtu.be/uspfauEA6MY?t=1254)** Toda la especificación funcional de Arcadia Editions son 7 ficheros: un ZFL y seis ZDL. Son unas 1.450 líneas, de las que más de 400 son comentarios o líneas en blanco, y alrededor de 14.000 tokens. Con esos modelos se crearon tres monolitos modulares (Java, Kotlin y Quarkus) y la versión con microservicios.

**[22:02](https://youtu.be/uspfauEA6MY?t=1322)** En Markdown ocupa más, pero no tanto como yo esperaba. Pensaba que iban a ser 5 o 10 veces más, y en mis experimentos salen entre dos y tres. Tiene truco, porque el agente partía de algo que ya estaba muy destilado. Aun así, yo tengo claro qué prefiero leer y aprobar.

**[22:24](https://youtu.be/uspfauEA6MY?t=1344)** Los modelos no estaban solos. Aproximadamente el 58 % del código lo escribió un generador determinista y el 39 % los agentes. En el código de producción el generador llega al 77 %, y en los tests es al contrario: el generador da la estructura, y el agente pone los datos de prueba y las aserciones con sentido.

**[24:16](https://youtu.be/uspfauEA6MY?t=1456)** No hace falta que os fieis de mi palabra. En Arcadia Editions hay scripts que descargan los microservicios, los arrancan y hacen un checkout, y prompts para que tu agente analice el proyecto.

## Verificación formal para humanos

**[25:01](https://youtu.be/uspfauEA6MY?t=1501)** Se trata de analizar el diseño antes de implementarlo: si un flujo se puede quedar atascado, si puede llegar a un estado incorrecto. Esto se hacía con lenguajes como TLA+, muy difíciles de leer, y para un e-commerce normal era excesivo.

**[26:13](https://youtu.be/uspfauEA6MY?t=1573)** Me di cuenta de que mis dos lenguajes ya tienen lo necesario: una máquina de estados por cada agregado y un flujo de llamadas que los va cambiando. Así que le pregunté a un agente hasta dónde podía llegar con ellos.

**[26:30](https://youtu.be/uspfauEA6MY?t=1590)** Lo primero que encontró fueron 19 errores, casi todos nombres de eventos que no coincidían entre ficheros. Después recorrió los caminos posibles de un pedido: 220 estados y 8 estados finales, 3 de ellos incorrectos. Había una condición de carrera en la que el pago se estaba reintentando, saltaba el timeout y se liberaba el stock de un pedido que se estaba pagando.

**[28:13](https://youtu.be/uspfauEA6MY?t=1693)** ZFL nunca va a ser TLA+, pero se puede leer, y el grafo se lo puedes dar a un LLM para que razone qué condiciones de carrera puede haber. Más detalle en [Formal Verification in the age of agentic engineering](/articles/three-pillars-formal-verification/).

## Verification Contract: validar sin leer el código

**[29:05](https://youtu.be/uspfauEA6MY?t=1745)** Si un agente te devuelve un e-commerce entero, probarlo todo después es un cuello de botella muy grande. Hay que llevar parte de ese testing a antes de entregar la especificación.

**[29:40](https://youtu.be/uspfauEA6MY?t=1780)** En octubre se publicó un paper, [Who Verifies the Builder?](https://arxiv.org/abs/2610.28667), que propone escribir en lenguaje natural una lista de garantías. Para cada una dices con qué técnica se comprueba y qué evidencia quieres ver. Por ejemplo, que se puede dar de alta a un usuario, comprobado con Playwright, y con una captura en la que se vea el mensaje.

**[30:43](https://youtu.be/uspfauEA6MY?t=1843)** Después trabajan dos agentes por separado. Uno escribe los tests a partir del contrato. El otro implementa la solución y no conoce ni el contrato ni los tests, para no hacerse trampas al solitario. Al final se ejecutan unos contra otra, y el humano lee el informe y decide si las evidencias son suficientes.

**[32:24](https://youtu.be/uspfauEA6MY?t=1944)** Para bajarlo a tierra busqué una herramienta declarativa, portable, que hablase todos los protocolos y que permitiera reutilizar pasos. De las que investigué, la que más me convenció es [Citrus](https://citrusframework.org): tests en YAML que insertan datos con SQL, llaman por HTTP, escuchan Kafka y manejan el navegador. El property-based testing queda fuera, eso hay que hacerlo en el lenguaje de programación.

**[36:54](https://youtu.be/uspfauEA6MY?t=2214)** Alguien del público preguntó si te puedes fiar de esos tests. Tienes un informe con cada requisito y su evidencia, y no hace falta mirarlas todas. Miras el vídeo o la captura de la funcionalidad nueva, o de la que no te fías. Yo no lo he hecho en producción, pero hace un mes me parecía ciencia ficción y ahora empiezo a ver que se puede.

## Arquitectura consistente: determinista donde se pueda

**[38:14](https://youtu.be/uspfauEA6MY?t=2294)** Si la catedral está bien construida pero en una esquina hay cinta aislante, el siguiente agente que pase por ahí va a decir que en este proyecto las cosas se hacen con cinta aislante.

**[38:50](https://youtu.be/uspfauEA6MY?t=2330)** Cada tarea que resuelve un agente añade un poco de entropía, porque tiene que interpretar las reglas y a veces se las salta. Por eso prefiero linters, tests de arquitectura y generadores. No hay que programarlos a mano: se los pides a un agente una vez y, a partir de ahí, el resultado es repetible.

**[40:23](https://youtu.be/uspfauEA6MY?t=2423)** Con las plantillas de ZenWave pasa lo mismo. Le das a un agente un proyecto de referencia en tu stack, y él escribe las plantillas, genera, compila y corrige. En una tarde y pico puedes tener un generador para Node.js u otro lenguaje. Yo he creado varios así, y todavía no los he usado en producción. Hay [ejemplos publicados](https://github.com/ZenWave360/zenwave-sdk-template-examples).

## Solo en la charla completa: self-contained systems

**[1:03:25](https://youtu.be/ir68tzvwy6k?t=3805)** Los [self-contained systems](https://scs-architecture.org/) son sistemas autónomos con su propia interfaz de usuario, que se pueden desplegar como microservicios o como módulos de un monolito. Separar frontend y backend con un OpenAPI en el medio ayudaba cuando eran dos equipos. Un agente trabaja mejor si el sistema es autocontenido.

**[1:06:44](https://youtu.be/ir68tzvwy6k?t=4004)** Probé si el modelo de backend servía también para generar la interfaz, y sirve más o menos. Para una aplicación de administración genera formularios, navegación y textos internacionalizados. Para una interacción muy rica seguirás yendo a React.

## Por dónde empezar

**[42:22](https://youtu.be/uspfauEA6MY?t=2542)** Generar código es fácil, y lo difícil sigue siendo diseñar. DDD as Code es una propuesta para ingenieros, y abre la puerta a todo lo demás.

**[44:05](https://youtu.be/uspfauEA6MY?t=2645)** No hace falta montar una Arcadia Editions. Puedes empezar por un microservicio:

1. Instala las [skills de ZenWave](https://github.com/ZenWave360/zenwave-sdd). Llevan la gramática de los lenguajes, unos ejemplos y una documentación muy pequeña.
2. Díctale a tu agente la aplicación que quieres. Te escribe el modelo y lo pasa por el linter.
3. Léelo y corrígelo, con los diagramas de la [extensión de VS Code](https://marketplace.visualstudio.com/items?itemName=ZenWave360.zenwave-platform).
4. Genera a partir de él un OpenAPI, un AsyncAPI o el proyecto entero.

**[45:44](https://youtu.be/uspfauEA6MY?t=2744)** Y si os gusta, una estrella a [ZenWave SDK en GitHub](https://github.com/ZenWave360/zenwave-sdk) se agradece mucho. Llevo con él desde 2022, usándolo en producción con mis equipos, pero casi no lo había contado.

También estoy escribiendo un libro sobre todo esto, [When Code Is Cheap](/when-code-is-cheap/).

Gracias al [Coruña JUG](https://corunajug.org/) por la invitación y a odeene por patrocinar el encuentro.
