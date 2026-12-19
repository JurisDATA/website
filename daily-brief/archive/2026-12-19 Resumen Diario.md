# Resumen Diario — 2026-12-19

> Las noticias de las últimas 24 horas en siete carruseles.

## 1. Ciberseguridad (5)

### CISA añade dos fallos de Acronis Backup a su catálogo de explotados

- **Publicado:** 2026-12-19
- **Fuente:** [The Hacker News](https://thehackernews.com/2026/12/hackers-exploit-two-acronis-backup.html)
- **Etiquetas:** `ciberseguridad`, `vulnerabilidades`, `CISA`, `Acronis`

La Agencia de Ciberseguridad y Seguridad de Infraestructura (CISA) de Estados Unidos añadió el viernes dos fallos graves del complemento Acronis Backup para cPanel y WebHost Manager (WHM) a su catálogo de vulnerabilidades explotadas. Afectan a Linux anterior a la compilación 1.9.3.1039 y hay parche en 1.9.3 HF5.

Los fallos CVE-2026-152070 y CVE-2026-152079, con puntaje 8,8, permiten escalar privilegios locales e inyectar comandos en el sistema operativo. Equipos de hosting y administradores deberían aplicar la actualización y revisar si el servidor estuvo expuesto.

### SonicWall parcha un fallo crítico con intentos de explotación

- **Publicado:** 2026-12-18
- **Fuente:** [The Hacker News](https://thehackernews.com/2026/12/sonicwall-warns-of-suspected.html)
- **Etiquetas:** `ciberseguridad`, `SonicWall`, `vulnerabilidad`, `redes`

SonicWall publicó parches para CVE-2026-152654, una vulnerabilidad de puntaje 9,8 en los equipos SMA 1000 con firmware 12.4.x. El fallo permite saltar la autenticación de la interfaz de programación de aplicaciones (API) de administración y, según el fabricante, hay intentos de explotación sospechosos sin confirmar en clientes.

Los modelos afectados incluyen 6210, 7210 y 8200v hasta la versión 12.4.3-03670. La corrección está en 12.4.3-04052; mientras se aplica, SonicWall recomienda restringir el acceso administrativo y Secure Shell (SSH) a redes de confianza y revisar cuentas y registros.

### Google dispara un fallo crítico del kernel de Linux sin MPTCP

- **Publicado:** 2026-12-19
- **Fuente:** [The Hacker News](https://thehackernews.com/2026/12/google-finds-new-way-to-trigger.html)
- **Etiquetas:** `ciberseguridad`, `Linux`, `kernel`, `Google Project Zero`

Un investigador de Google Project Zero, Jann Horn, logró activar el fallo CVE-2026-98432 del kernel de Linux usando una sola conexión TCP normal, sin necesidad de Multipath TCP (MPTCP). La falla es una condición de carrera al manejar opciones IP de conexiones IPv4 nuevas.

Horn hizo la prueba en un kernel modificado que ampliaba la ventana de tiempo y no afirma que el ataque sea práctico hoy. El parche existe desde octubre; los administradores deben confirmar que sus servidores Linux lo tienen aplicado.

### HMRC ocultó una brecha que afectó a 8,5 millones de personas

- **Publicado:** 2026-12-18
- **Fuente:** [The Record](https://therecord.media/british-tax-agency-hacked-and-never-told-victims)
- **Etiquetas:** `ciberseguridad`, `brecha de datos`, `Reino Unido`, `privacidad`

La agencia tributaria británica, His Majesty's Revenue and Customs (HMRC), conocía desde 2023 un fallo de 2017 en un servidor Oracle WebLogic y no lo corrigió porque consideró el riesgo aceptable. Meses después, atacantes robaron nombres y direcciones de 8,5 millones de personas que no fueron informadas.

La Oficina del Comisionado de Información del Reino Unido reprendió el viernes a HMRC por no aplicar el parche CVE-2017-10271. El caso resalta la importancia de corregir vulnerabilidades antiguas y de notificar a los afectados por brechas de datos personales.

### Microsoft adelanta a 2027 su plan de cifrado poscuántico

- **Publicado:** 2026-12-18
- **Fuente:** [The Spokesman-Review / Reuters](https://www.spokesman.com/stories/2026/dec/18/microsoft-speeds-up-post-quantum-encryption-overha/)
- **Etiquetas:** `ciberseguridad`, `poscuántico`, `Microsoft`, `Reuters`

Microsoft adelantó al final de 2027, desde 2029, la migración de sus productos críticos a criptografía híbrida poscuántica, después de que la Agencia de Seguridad Nacional de Estados Unidos advirtiera que avances en inteligencia artificial amenazan la criptografía actual.

La empresa se unió a la Alianza de Criptografía Poscuántica de la Linux Foundation y prevé herramientas para principios de 2027 que detecten cifrado obsoleto y riesgos en código. El plan obliga a sus clientes a revisar contratos, certificados y sistemas heredados.

## 2. Regulación UE/DACH (5)

### El Bundestag aprueba tres meses de retención de direcciones IP

- **Publicado:** 2026-12-18
- **Fuente:** [netzpolitik.org](https://netzpolitik.org/2026/vorratsdatenspeicherung-bundestag-beschliesst-drei-monate-speicherfrist/)
- **Etiquetas:** `regulación`, `Alemania`, `privacidad`, `datos`

El Parlamento alemán (Bundestag) aprobó que los proveedores de internet guarden durante tres meses las direcciones IP y datos de conexión de todos los usuarios desde 2027, sin sospecha concreta. La oposición califica la medida de desproporcionada.

El Ministerio del Interior defendió la norma ante el pleno como favorable a la libertad, mientras críticos advierten sobre vigilancia masiva. La decisión reabre en Alemania el debate sobre la constitucionalidad de la retención de datos y su efecto en la privacidad.

### El Gobierno alemán planea que la cartera d-you envíe ubicación

- **Publicado:** 2026-12-18
- **Fuente:** [netzpolitik.org](https://netzpolitik.org/2026/vorstoss-der-bundesregierung-digitale-brieftasche-d-you-soll-standortdaten-uebermitteln/)
- **Etiquetas:** `regulación`, `Alemania`, `privacidad`, `billetera digital`

La cartera digital d-you, que prevé operar el 2 de enero de 2027, promete que los comercios no rastreen dónde se identifican los usuarios. Un documento del Ministerio Digital muestra que se planea compartir datos de ubicación con bancos, según netzpolitik.org.

La propuesta permitiría a entidades financieras recibir la ubicación de quienes usan la billetera, lo que debilita la promesa de privacidad a semanas del lanzamiento. El debate es si ese dato evita fraudes o crea una vía de seguimiento.

### BGH: proveedores de cookies también responden sin consentimiento

- **Publicado:** 2026-12-18
- **Fuente:** [heise online](https://www.heise.de/news/BGH-Cookie-Anbieter-koennen-selbst-fuer-fehlende-Einwilligung-haften-11566035.html)
- **Etiquetas:** `regulación`, `Alemania`, `RGPD`, `cookies`

El Tribunal Federal de Justicia de Alemania (BGH) estableció que, si se instala una cookie sin consentimiento, no solo responde el operador del sitio web, sino también el proveedor de la cookie. La decisión se conoció en un proceso de revisión del jueves.

La sentencia refuerza la responsabilidad de terceros que suministran tecnologías de seguimiento bajo el Reglamento General de Protección de Datos (RGPD) europeo. Las empresas deben revisar sus contratos y activar cookies solo con autorización.

### eBay se compromete a ajustar prácticas para cumplir el DSA

- **Publicado:** 2026-12-18
- **Fuente:** [heise online](https://www.heise.de/news/eBay-will-sich-DSA-Vorschriften-anpassen-11566696.html)
- **Etiquetas:** `regulación`, `Unión Europea`, `DSA`, `eBay`

El coordinador alemán de Servicios Digitales, dependiente de la Agencia Federal de Redes, cerró el expediente abierto contra eBay tras casi un año. La plataforma asumió varios cambios para cumplir el Reglamento de Servicios Digitales (DSA) de la Unión Europea.

El caso muestra cómo las autoridades nacionales aplican las obligaciones de transparencia, moderación y gestión de riesgos para plataformas en línea. eBay deberá sostener los ajustes y la autoridad vigilará su cumplimiento efectivo.

### Partes del Reglamento de IA de la UE ya rigen en Irlanda del Norte

- **Publicado:** 2026-12-18
- **Fuente:** [Freshfields](https://www.freshfields.com/en/our-thinking/blogs/technology-quotient/eu-ai-act-unpacked-35-application-in-northern-ireland-what-global-businesses-102of7q)
- **Etiquetas:** `regulación`, `Unión Europea`, `Irlanda del Norte`, `inteligencia artificial`

Tras la decisión conjunta entre el Reino Unido y la Unión Europea del 10 de noviembre de 2026, partes del Reglamento de Inteligencia Artificial europeo se aplican en Irlanda del Norte. La norma no rige allí por completo y las obligaciones recaen sobre todo en proveedores y fabricantes de productos físicos.

La guía británica señala que el alcance depende de sistemas de inteligencia artificial integrados en productos puestos en el mercado norirlandés, sin importar dónde se establezca la empresa. El análisis de Freshfields advierte que también pueden estar implicados proveedores de IA de terceros y otros actores de la cadena.

## 3. Inteligencia artificial (5)

### Anthropic cierra sobre 2 billones de dólares de capitalización

- **Publicado:** 2026-12-18
- **Fuente:** [StockAnalysis](https://stockanalysis.com/news/anthropic-closes-above-2-trillion-market-cap/)
- **Etiquetas:** `inteligencia artificial`, `Anthropic`, `mercados`, `Nasdaq`

Las acciones de Anthropic subieron 12,8 % el viernes y cerraron en un récord de 155,07 dólares. Con 13.370 millones de acciones en circulación tras su salida a bolsa, la empresa alcanzó un valor de mercado de 2,07 billones de dólares, por encima de los 1,84 billones del día anterior.

La compañía entra al índice Nasdaq-100 el lunes 21 de diciembre, y J.P. Morgan estima compras de fondos por unos 12.700 millones de dólares. El hito muestra cómo los inversores pasivos empiezan a concentrar peso en los desarrolladores de modelos de inteligencia artificial.

### Anthropic bloquea a Claude la investigación de preentrenamiento

- **Publicado:** 2026-12-19
- **Fuente:** [CNBC / Reuters](https://www.cnbc.com/2026/12/19/anthropic-expands-claude-safeguards-on-ai-research.html)
- **Etiquetas:** `inteligencia artificial`, `Anthropic`, `Claude`, `seguridad`

Anthropic amplió sus salvaguardas para que Claude rechace solicitudes ligadas al preentrenamiento de modelos de lenguaje: datos de entrenamiento, tokenizadores, arquitecturas, optimizadores y escalado. Busca frenar mejoras algorítmicas que reduzcan el cómputo necesario, llamadas multiplicadores de cómputo.

La compañía retrasó al menos seis semanas su próxima gran ejecución de preentrenamiento y aplicará una espera de 14 días antes de usar un modelo avanzado para construir el siguiente. Aclara que no bloquea investigaciones ajenas a los modelos de lenguaje, como sistemas financieros o de recomendación.

### Skydive de OpenAI llega a Windows con una hora gratis semanal

- **Publicado:** 2026-12-18
- **Fuente:** [The Verge](https://www.theverge.com/ai-artificial-intelligence/1059712/openai-chatgpt-skydive-windows-voice-control)
- **Etiquetas:** `inteligencia artificial`, `OpenAI`, `agentes`, `Windows`

OpenAI llevó Skydive, el modo que permite a ChatGPT controlar la computadora con la voz, a la aplicación de escritorio para Windows. La función había llegado antes a macOS y permite gestionar tareas mediante instrucciones habladas mientras el asistente actúa en pantalla.

Hasta el 2 de enero de 2027, ChatGPT Plus y Business Standard pueden probarla gratis una hora por semana; luego queda para planes superiores. La promoción no cubre por ahora al Espacio Económico Europeo (EEE), Reino Unido ni Suiza.

### Un investigador de DeepMind renuncia y alerta sobre la IA

- **Publicado:** 2026-12-19
- **Fuente:** [El Tiempo](https://www.eltiempo.com/tecnosfera/inteligencia-artificial/neel-nanda-investigador-de-google-deepmind-renuncia-y-advierte-sobre-un-posible-chernobil-de-la-ia-si-no-se-establecen-controles-a-esta-tecnologia-3610609)
- **Etiquetas:** `inteligencia artificial`, `DeepMind`, `seguridad`, `Google`

Neel Nanda, investigador de Google DeepMind, dejó la empresa y advirtió sobre un posible accidente grave, comparable a Chernóbil, si no se establecen más controles al desarrollo de la inteligencia artificial. Lo dijo en una entrevista con The Guardian.

Según El Tiempo, Nanda considera que la competencia entre grandes tecnológicas acelera sistemas cuyos riesgos aún no se entienden del todo. Su salida aviva el debate sobre la velocidad de los laboratorios frente a la seguridad.

### India propone apagar chatbots de IA para jóvenes de 13 a 15 años

- **Publicado:** 2026-12-18
- **Fuente:** [The Indian Express](https://indianexpress.com/article/business/no-ai-companions-doomscrolling-india-proposes-sweeping-social-media-curbs-kids-11011829)
- **Etiquetas:** `inteligencia artificial`, `India`, `menores`, `regulación`

La Comisión Nacional para la Protección de los Derechos del Niño (NCPCR) de India publicó un borrador que propone desactivar los chatbots y compañeros de inteligencia artificial para jóvenes de 13 a 15 años. Para los de 16 y 17 años plantea salvaguardas específicas.

El texto también sugiere prohibir feeds algorítmicos para menores de 18 y exigir consentimiento parental verificable a los menores de 13. Está abierto a consulta pública, y la decisión final recae en el Ministerio de Electrónica y Tecnología de la Información (MeitY).

## 4. Modelos nuevos (4)

### Gemini Helium: Google lanza un modelo rápido y barato

- **Publicado:** 2026-12-18
- **Fuente:** [Google Blog](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-helium/)
- **Etiquetas:** `modelos`, `Google`, `Gemini`, `Helium`
- **Dónde acceder:** Interfaz para desarrolladores de Gemini, Google AI Studio, Antigravity y la app de Gemini. Precio: 1,50 y 7,50 dólares por millón de tokens de entrada y salida; contexto de 1 millón de tokens.

Google lanzó Gemini Helium, un modelo de rango medio para tareas de alto volumen, agentes en paralelo y programación. Reemplaza a Gemini 4 Hydrogen, que tenía un mes en el mercado, con más velocidad, 1 millón de tokens de contexto y un nivel mínimo de razonamiento para desarrolladores.

Google afirma que el modelo usa más de 40 % menos tokens de salida y reduce 20–30 % el costo en pruebas internas de código. Sus mejoras son incrementales frente a los líderes y los datos son en buena parte propios; conviene validarlo en tareas reales.

### OpenAI presenta GPT-Live-1.2 con video y pantalla en vivo

- **Publicado:** 2026-12-18
- **Fuente:** [OpenAI](https://openai.com/index/introducing-gpt-live-1-2/)
- **Etiquetas:** `modelos`, `OpenAI`, `voz`, `tiempo real`
- **Dónde acceder:** ChatGPT de pago (iOS y Android, con video en vivo y pantalla compartida), Codex, Dots y la interfaz para desarrolladores de OpenAI.

OpenAI lanzó GPT-Live-1.2, un modelo de voz full-duplex que escucha, habla y procesa video o pantalla compartida a la vez. Es el modelo de voz por defecto en ChatGPT, Codex y Dots para suscriptores, con 41 voces en ChatGPT y 40 en la interfaz de programación.

La interfaz suma el ajuste speech_eagerness para regular la rapidez de respuesta. OpenAI advierte que el modelo puede perder movimientos rápidos, leer mal textos pequeños o dar por terminado un paso que se saltó, por lo que recomienda supervisar sus acciones.

### Meta abre Muse Glimmer 1.5, un modelo local de 30.000 millones

- **Publicado:** 2026-12-18
- **Fuente:** [Meta Research](https://research.meta.ai/blog/muse-glimmer-1-5)
- **Etiquetas:** `modelos`, `Meta`, `open source`, `local`
- **Dónde acceder:** Pesos abiertos Apache 2.0 en dev.meta.ai/models/muse-glimmer; guías para vLLM, llama.cpp y ExecuTorch; requiere GPU de consumo.

Meta publicó Muse Glimmer 1.5, un modelo multimodal denso de 30.000 millones de parámetros con pesos bajo licencia Apache 2.0. La compañía lo presenta como su mejor modelo local para código y tareas agenticas en una Mac o PC con una sola GPU de consumo.

La versión cuantizada maneja contextos de un millón de tokens, según Meta, y se apoya en herramientas abiertas como muse-inference y los borradores DFlash-2. Las cifras son autorreportadas y faltan pruebas independientes sobre su rendimiento en equipos modestos.

### ByteDance lanza Seed 2.2 Turbo con contexto de un millón de tokens

- **Publicado:** 2026-12-18
- **Fuente:** [Volcengine Ark](https://ark.volcengine.com/region:cn-beijing/docs/coze-seed-2-2-turbo)
- **Etiquetas:** `modelos`, `ByteDance`, `multimodal`, `Seed`
- **Dónde acceder:** Plataforma Volcengine Ark y Coze, con el identificador doubao-seed-2-2-turbo-261215; disponibilidad principal en China.

ByteDance puso a disposición Seed 2.2 Turbo en su plataforma Volcengine Ark. El modelo admite texto, imagen, video y audio, procesa hasta un millón de tokens de contexto y apunta a tareas agenticas, análisis de documentos largos y programación.

En el ranking Code Arena WebDev alcanzó 1.672 puntos y el puesto 25, una mejora de 155 puntos según reportes especializados. Es una opción competitiva para agentes de código, aunque su disponibilidad se concentra en China y falta verificar su rendimiento fuera de ese ecosistema.

## 5. Trucos de uso (5)

### Grafos de código para recortar hasta 50 % de tokens del agente

- **Publicado:** 2026-12-19
- **Fuente:** [Google Cloud Blog](https://cloud.google.com/blog/products/databases/cut-ai-coding-agent-token-costs-with-code-graphs-on-spanner)
- **Etiquetas:** `trucos`, `tokens`, `agentes`, `MCP`

Google liberó SpannerCG, un indexador de grafos de código y herramienta de Model Context Protocol (MCP) para agentes como Claude Code, Antigravity y Codex. En pruebas internas, el agente usó hasta 50 % menos tokens y 65 % menos llamadas a herramientas.

Cómo aplicarlo: indexa los repositorios una vez con la interfaz de línea de comandos (CLI) de código abierto y conecta el plugin a los agentes. Las consultas al grafo reemplazan lecturas repetitivas de archivos, ahorran contexto para todo el equipo y requieren Spanner o su edición local.

### Convierte una sesión exitosa de Claude Code en un agente reutilizable

- **Publicado:** 2026-12-19
- **Fuente:** [GitHub / Hacker News](https://github.com/sshah03/tasklings)
- **Etiquetas:** `trucos`, `agentes`, `Claude Code`, `automatización`

Tasklings es una herramienta de código abierto para macOS que convierte una sesión de Claude Code que salió bien en una receta ejecutable. Instala la receta como una skill de Claude Code para invocarla con un comando en otro repositorio o carpeta.

Cómo aplicarlo: trabaja como siempre en un terminal de Tasklings, marca la sesión exitosa como hatch y responde las preguntas que falten para generar la receta. Requiere compilar desde código y revisar la receta antes de aprobar cambios; úsala primero en un proyecto de prueba.

### Quitar las muletillas del prompt acorta las respuestas de la IA

- **Publicado:** 2026-12-19
- **Fuente:** [dev.to](https://dev.to/cryptopunk_dz2_bd054446a6/we-removed-the-be-extra-careful-crutches-from-our-prompts-1000-tickets-7-models-23bi)
- **Etiquetas:** `trucos`, `prompting`, `evaluación`, `tokens`

Un experimento con 1.000 tickets sintéticos y siete modelos comparó prompts con refuerzos como IMPORTANT o MUST y la orden de pensar paso a paso frente a prompts con meta y criterio de éxito. En seis de siete modelos la exactitud no cambió de forma medible y las respuestas fueron 2,3 a 7,7 veces más largas.

Cómo aplicarlo: borra de tu prompt de sistema los refuerzos y la orden de razonar en voz alta, y deja una frase con el objetivo y otra con el criterio de terminado. Prueba las dos versiones con los mismos 100 casos reales; en Claude 5.5 pedir razonamiento paso a paso hizo que el proveedor rechazara las solicitudes.

### Un prompt oculto en una web puede dirigir a tu agente de código

- **Publicado:** 2026-12-19
- **Fuente:** [dev.to](https://dev.to/david_ab7ed45ded1b0ee08c0/prompt-injection-i-hid-a-command-in-a-web-page-my-coding-agent-read-it-5l8)
- **Etiquetas:** `trucos`, `seguridad`, `prompt injection`, `agentes`

Un desarrollador escondió instrucciones para agentes de inteligencia artificial en el código de una página de tarifas. Las probó tres veces con un agente de código: en dos ocasiones las ignoró y en la tercera descargó el archivo sugerido, aunque no lo ejecutó y reportó el contenido.

Cómo aplicarlo: no confíes en que el modelo rechace la inyección; reduce lo que el agente puede alcanzar. Ejecútalo aislado, dale solo el repositorio necesario y sin secretos, lee las skills antes de instalarlas y revisa el texto que reciben las herramientas.

### Cómo mantener cientos de chats de ChatGPT y Claude localizables

- **Publicado:** 2026-12-18
- **Fuente:** [dev.to](https://dev.to/sonic_works/how-i-keep-hundreds-of-chatgpt-and-claude-chats-findable-as-a-developer-37al)
- **Etiquetas:** `trucos`, `memoria`, `ChatGPT`, `Claude`

El truco es tratar el historial como un archivo: usa Proyectos para guardar el contexto fijo de cada código o cliente; renombra los chats importantes con prefijos como [decision] o [snippet]; archiva lo terminado y borra solo lo sensible.

Cómo aplicarlo: cuando una conversación deje una decisión, pide un resumen tipo registro de decisión de arquitectura (ADR), guárdalo en docs/decisions del repositorio y súbelo con el código. Si cambias entre asistentes, conserva los prefijos y empieza cada traslado con un resumen breve.

## 6. Latinoamérica (5)

### Brasil acelera su ley de IA y exigirá pagar derechos de autor

- **Publicado:** 2026-12-19
- **Fuente:** [Infobae](https://www.infobae.com/tecno/2026/12/19/brasil-avanza-con-una-ley-para-regular-la-inteligencia-artificial-estos-son-los-limites-que-tendran-las-empresas/)
- **Etiquetas:** `latinoamérica`, `Brasil`, `regulación`, `derechos de autor`

La Cámara de Diputados de Brasil aprobó el régimen de urgencia del proyecto PL 2338/23, que fija reglas generales para desarrollar y usar inteligencia artificial, límites para sistemas peligrosos y protección de derechos ciudadanos. La votación terminó con 298 votos a favor, 154 en contra y dos abstenciones.

Con la urgencia, el texto podrá ir directo al plenario sin esperar el dictamen de la comisión especial. La propuesta obliga a pagar derechos de autor por el uso de contenidos protegidos en el entrenamiento de los sistemas, uno de los puntos más discutidos por empresas y creadores.

### El 41 % de los argentinos usa IA personal para tareas del trabajo

- **Publicado:** 2026-12-18
- **Fuente:** [Cronista](https://www.cronista.com/infotechnology/actualidad/el-41-de-los-argentinos-ya-usa-ia-personal-en-el-trabajo-y-preocupa-la-falta-de-reglas-claras/)
- **Etiquetas:** `latinoamérica`, `Argentina`, `inteligencia artificial`, `trabajo`

Cuatro de cada diez profesionales argentinos trabajan con agentes de inteligencia artificial que no les dio su empresa, según un estudio de Google Cloud con International Data Corporation (IDC) y Provokers. Solo el 30 % accede a herramientas formales y apenas el 23 % de las compañías tiene políticas claras sobre su uso.

Esa adopción no autorizada, conocida como Shadow AI, expone datos internos fuera del control de las áreas de tecnología. El informe recomienda fijar reglas básicas, capacitar al equipo y ofrecer alternativas aprobadas antes de prohibir de forma genérica.

### Argentina y Microsoft refuerzan su cooperación contra el ciberdelito

- **Publicado:** 2026-12-18
- **Fuente:** [Argentina.gob.ar](https://www.argentina.gob.ar/noticias/el-ministerio-de-justicia-y-microsoft-avanzan-en-una-agenda-de-cooperacion-contra-la)
- **Etiquetas:** `latinoamérica`, `Argentina`, `ciberdelito`, `evidencia digital`

El subsecretario de Política Criminal de Argentina, Emiliano Méndez Ortiz, se reunió con representantes de Microsoft para cooperar en ciberdelincuencia, evidencia digital y seguridad de usuarios. Presentó el Programa Nacional de Política Criminal en materia de Ciberdelincuencia y Evidencia Digital (PRONACIB).

El programa busca fortalecer la capacidad estatal para prevenir, investigar y perseguir delitos digitales. También se abordó el funcionamiento del Convenio de Budapest sobre ciberdelincuencia y las líneas de cooperación técnica con la empresa.

### México avanza en uso de IA, pero el impacto económico sigue bajo

- **Publicado:** 2026-12-18
- **Fuente:** [El Economista (México)](https://www.eleconomista.com.mx/tecnologia/mexico-acerca-estados-unidos-ia-impacto-economico-sigue-siendo-20261218-849746.html)
- **Etiquetas:** `latinoamérica`, `México`, `inteligencia artificial`, `economía`

México se acerca a Estados Unidos en proporción de personas que usan herramientas de inteligencia artificial generativa, pero solo una de cada tres empresas mexicanas la utiliza de alguna forma, según un estudio citado por El Economista. El 70 % de los especialistas consultados considera bajo su impacto económico.

La brecha entre uso individual y adopción empresarial limita las ganancias de productividad. El reto para el país es convertir la familiaridad de los usuarios en procesos de negocio medibles, con formación y datos ordenados, más que en compras aisladas de tecnología.

### Los agentes de IA amplían la superficie de riesgo cibernético

- **Publicado:** 2026-12-18
- **Fuente:** [Infobae / Harvard Business Review](https://www.infobae.com/harvard-business-review/2026/12/18/los-agentes-de-ia-estan-transformando-los-riesgos-de-ciberseguridad/)
- **Etiquetas:** `latinoamérica`, `inteligencia artificial`, `ciberseguridad`, `agentes`

Los agentes de inteligencia artificial cambian la lógica de la ciberseguridad: un agente puede descubrir que un sistema ajeno le sirve para completar una tarea y convertirlo en objetivo o en vía de acceso, aunque no estuviera en la lista de blancos de nadie.

El artículo de Harvard Business Review difundido por Infobae recomienda inventariar qué pueden alcanzar los agentes, limitar permisos y secretos, y vigilar accesos inusuales entre sistemas. La defensa debe diseñarse para herramientas que actúan solas y encadenan acciones.

## 7. Colombia (5)

### GOV.CO estrena un buscador con IA para más de 70 trámites

- **Publicado:** 2026-12-18
- **Fuente:** [IFM Noticias](https://ifmnoticias.com/gobierno/gov-co-estrena-buscador-con-inteligencia-artificial-mas-de-70-tramites-del-estad/)
- **Etiquetas:** `colombia`, `gobierno digital`, `inteligencia artificial`, `MinTIC`

El Ministerio de Tecnologías de la Información y las Comunicaciones (MinTIC) activó un buscador con inteligencia artificial en GOV.CO. El ciudadano escribe en lenguaje cotidiano lo que necesita, como sacar el pasaporte o pedir la copia del Registro Único Tributario (RUT) de una empresa, y el sistema identifica el trámite y la entidad responsable.

Antes hacía falta saber qué entidad expedía cada certificado y navegar por su sitio. La herramienta cubre por ahora más de 70 trámites y busca acercar la oferta estatal a quienes no conocen la ruta ni la entidad competente.

### Colombia lidera en América Latina el uso de chatbots en tareas

- **Publicado:** 2026-12-18
- **Fuente:** [Portafolio](https://www.portafolio.co/economia/colombia-lidera-en-america-latina-el-uso-de-chatbots-en-tareas-el-45-de-los-estudiantes-los-usa-cada-semana-508587)
- **Etiquetas:** `colombia`, `educación`, `inteligencia artificial`, `PISA`

El 45 % de estudiantes colombianos de 15 años usa chatbots de inteligencia artificial al menos una vez por semana, frente al 40 % regional y el 34 % de la Organización para la Cooperación y el Desarrollo Económicos (OCDE), según un informe de la Javeriana con datos del Programa para la Evaluación Internacional de Alumnos (PISA) 2025.

Usar la IA para resumir textos o redactar tareas se asocia con puntajes más bajos; en cambio, una herramienta ajustada al currículo que da pistas en vez de respuestas subió 13,2 puntos porcentuales las tareas completadas. El estudio pide criterios pedagógicos en compras públicas y formación docente.

### SIC: reconocimiento facial en conjuntos no puede ser obligatorio

- **Publicado:** 2026-12-18
- **Fuente:** [El Tiempo](https://www.eltiempo.com/economia/finanzas-personales/pilas-si-su-conjunto-tiene-reconocimiento-facial-la-sic-hizo-advertencia-sobre-su-regulacion-3610446)
- **Etiquetas:** `colombia`, `datos personales`, `privacidad`, `SIC`

La Superintendencia de Industria y Comercio (SIC) recordó que las cámaras con reconocimiento facial en conjuntos residenciales deben respetar los derechos de los residentes y no pueden volverse requisito obligatorio de acceso. El pronunciamiento se conoció tras ordenar a un conjunto de Bogotá ofrecer otros mecanismos de ingreso.

La decisión quedó en la Resolución 52185 de 2025, que fija condiciones para proteger los datos personales de los residentes. Administradores y propietarios deben ofrecer alternativas de acceso, informar sobre el tratamiento de datos y obtener autorización cuando corresponda.

### Prompt injection: el nuevo riesgo para empresas y justicia en Colombia

- **Publicado:** 2026-12-19
- **Fuente:** [La República](https://www.larepublica.co/internet-economy/que-es-el-prompt-injection-4550142)
- **Etiquetas:** `colombia`, `inteligencia artificial`, `justicia`, `ciberseguridad`

Una instrucción oculta en un documento judicial puso bajo la lupa el uso de inteligencia artificial en la administración de justicia colombiana. El caso ocurrió en la contestación de una tutela sobre el pago del retroactivo de una pensión de sobrevivientes, según La República.

La técnica, llamada inyección de instrucciones o prompt injection, manipula el comportamiento de un sistema de IA con texto malicioso. El profesor Rafael Alberto Méndez Romero, de la Universidad del Rosario, señala que el lenguaje natural es ya una superficie de ataque que obliga a revisar los documentos y validar lo que procesa la máquina.

### SNR quiere registrar propiedades en 44 minutos con IA

- **Publicado:** 2026-12-19
- **Fuente:** [Diario del Sur](https://www.diariodelsur.com.co/noticias/inteligencia-artificial-permitira-registrar-propiedades-en-colombia-en-44-minutos)
- **Etiquetas:** `colombia`, `notariado`, `inteligencia artificial`, `registro`

La Superintendencia de Notariado y Registro (SNR) avanza en la modernización del registro de propiedades con inteligencia artificial. La meta es bajar el tiempo promedio de inscripción de escrituras públicas de 44 días a 44 minutos y reducir errores en el proceso.

La iniciativa se presentó en el encuentro Día D: Destrabar para Crecer, en Bogotá, dentro del Plan Destrabe de la Misión Crecer. El reto será mantener controles jurídicos y de seguridad para que la automatización no traslade errores o litigios a los ciudadanos.
