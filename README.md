# THE ARCHIVE

THE ARCHIVE es un museo personal de software construido a partir de proyectos preservados. Los ZIP y carpetas originales siguen siendo **THE SOURCE**. Esta web es una selección pública, estructurada y redactada: **THE MUSEUM**.

No intenta convertir los bots en documentación ni en un portfolio. Conserva fragmentos de código como objetos, relaciona proyectos cuando la evidencia permite hacerlo y muestra cambios de organización, estado, interacciones y alcance sin juzgar las soluciones antiguas.

## Ejecutar el museo

Requiere Node.js 18 o posterior y no instala dependencias.

```bash
npm run dev
```

Abre `http://127.0.0.1:4173/`. Los módulos JavaScript necesitan un servidor local; abrir `index.html` directamente no es suficiente en todos los navegadores.

Comprobaciones y build estático:

```bash
npm test
npm run build
npm run preview
```

El build genera `dist/client` con la web estática y `dist/server` con un adaptador mínimo para hosting. La aplicación sigue siendo HTML, CSS y JavaScript vanilla.

## Arquitectura

```text
/
├── index.html
├── css/                  # lenguaje visual, museo, artefactos y responsive
├── js/
│   ├── data/             # fuente estructurada del museo público
│   │   └── lineages.js   # dos identidades con snapshots y ediciones curatoriales
│   ├── render/           # páginas y componentes
│   ├── router.js         # rutas hash
│   ├── search.js         # búsqueda local
│   ├── artifact-viewer.js
│   └── app.js
├── docs/SOURCE_INVENTORY.md
├── scripts/              # servidor, validación y build sin dependencias
└── worker/               # adaptador de publicación; no contiene el museo
```

## Carpetas de linaje

`js/data/lineages.js` exporta `lineages` —un array de exactamente dos carpetas— y `lineageMap`, su índice por ID. Bunny agrupa las colecciones 006, 008 y 011; Bot Perdido agrupa 009 y 010. Cada `drop` conserva el `projectId` del snapshot, un `displayOrder` puramente catalográfico y una ventana de trazas validada de forma independiente. Ese orden visual no afirma secuencia de lanzamiento, creación ni evolución.

Cada carpeta tiene una selección interna: `BUNNY EDITION` reúne nueve artefactos de sus tres snapshots y `PERDIDO EDITION` reúne cinco de sus dos snapshots, incluido el entrypoint vacío. Ambas declaran `isSnapshot: false`, mantienen los `projectId` originales, no crean proyectos adicionales y no inventan código.

## Añadir una colección

1. Conserva el proyecto original fuera de la web.
2. Audita todos sus entry points, carpetas de comandos, eventos, handlers, configuración, estado y backups reales.
3. Excluye cualquier infraestructura o directorio de herramientas inyectado por la plataforma; no forma parte del proyecto preservado.
4. Añade un objeto a `js/data/projects.js` con un `id` único, número de colección, árbol real simplificado, sistemas, comandos, timestamps y cautelas.
5. Escribe un `epitaph` breve a partir de la evidencia y documenta defectos verificables en `topBugs` con `title`, `source` y `observation`. Un proyecto sin código suficiente puede tener `topBugs: []`; no inventes incidentes.
6. Inicializa `ownerMemory` como `null`. Solo una respuesta directa del propietario durante la entrevista puede completar ese campo.
7. Registra `firstLine` como la primera línea no vacía preservada del entrypoint auditado. Si está vacío, usa `code: null`; no la presentes como la primera línea que se escribió históricamente.
8. Añade una `archiveQuestion` específica, vinculada a un artefacto existente, con `answer: null` hasta entrevistar al propietario.
9. Asigna `hazard` según el riesgo de ejecutar **esa instantánea sin sanear**, no según la calidad del proyecto: `1 SAFE TO OPEN`, `2 QUESTIONABLE MATERIAL`, `3 DO NOT DEPLOY`, `4 CODE BIOHAZARD` o `5 CONTAINMENT FAILURE`. Justifica el nivel con evidencia en `rationale`.
10. Usa `worstFile` solo para una vitrina excepcional respaldada por `artifactIds` del mismo proyecto. El nombre es humor museográfico sobre un archivo, nunca una declaración de “peor proyecto”; el resto de colecciones usa `null`.
11. Describe cada fecha como `FILESYSTEM TRACE`, `GIT TRACE` o `PRESERVED STATE TRACE`. Un timestamp no demuestra la fecha de creación.
12. Añade relaciones entre colecciones solo cuando existan archivos compartidos, diffs, historial o evidencia equivalente.

## Añadir un artefacto

Añade un objeto a `js/data/artifacts.js`. Los campos principales son:

- `projectId`: colección de origen.
- `category`: `note`, `naming`, `worked`, `error`, `earliest`, `system` o `deep-cut`.
- `source` y `trace`: archivo y tipo de fecha conservada.
- `code`: texto seleccionable que aparecerá en `<pre><code>`.
- `caption` y `context`: explicación breve basada en evidencia.
- `tags`: términos para búsqueda.
- `permanent`: incluye la pieza en la sala principal.
- `favorite`: reserva la pieza para OWNER'S PICKS.
- `forgotten`: reserva la pieza para I FORGOT THIS EXISTED.
- `wtf`: incluye una decisión demostrable en WHAT THE FUCK WAS I THINKING?.
- `awards`: concede cero o más trofeos con `title` y `citation` para el HALL OF SHAME.
- `redactions`: enumera los datos sustituidos en el snippet.

`favorite` y `forgotten` son decisiones manuales del propietario. No deben inferirse. `permanent` sí forma parte de la curaduría del museo y debe mantenerse pequeña.

`wtf` y `awards` pueden usar humor afectuoso, pero siempre deben apuntar a una línea o comportamiento visible en el material. No convierten una suposición en un hecho ni sustituyen el contexto técnico.

## Recuerdos del propietario

Después de la auditoría se entrevista al propietario por **identidad real**, no por snapshot. El flujo final contiene nueve entrevistas: siete proyectos independientes y las dos carpetas de linaje. Cada una recoge un `OWNER MEMORY` abierto y una respuesta adicional a la `archiveQuestion` vinculada a una pieza concreta. Ambas se presentan como memoria personal, separada de `FILESYSTEM TRACE`, `GIT TRACE` y otras evidencias del archivo.

En una carpeta de linaje, la entrevista de carpeta es la fuente primaria. Los campos de entrevista de sus drops pueden permanecer como evidencia pendiente o legacy, pero no generan entrevistas adicionales. Hasta recibir respuestas, `ownerMemory` y `archiveQuestion.answer` permanecen en `null` y no se muestran como contenido del museo. La entrevista también puede decidir `favorite` y `forgotten`, aclarar apodos o aportar contexto, pero nunca reescribe silenciosamente el contenido recuperado: cuando memoria y fuente difieren, ambas voces se etiquetan.

## Añadir una entrada temporal

Añade un objeto a `js/data/timeline-data.js` con fecha ISO, fecha visible, tipo de evidencia, colección, nota y fuente. No conviertas una fecha de filesystem en una historia de origen. Cuando falte contexto utiliza `DATE UNKNOWN`, `CONTEXT UNKNOWN` o `POSSIBLE DEVELOPMENT ARTIFACT`.

## Redactar secretos y datos privados

La redacción ocurre **antes** de guardar el texto en los módulos públicos. Nunca se oculta con CSS.

Sustituye, como mínimo:

```text
[REDACTED_DISCORD_USER_ID]
[REDACTED_DISCORD_CHANNEL_ID]
[REDACTED_DISCORD_GUILD_ID]
[REDACTED_API_KEY]
[REDACTED_TOKEN]
[REDACTED_PRIVATE_URL]
[PRIVATE MESSAGE REDACTED]
```

No copies bases de datos crudas, reflogs, tokens, claves, webhooks, contraseñas, correos, URLs privadas, códigos de invitación, headers de autorización ni IDs personales al output. Si un fragmento necesita demasiadas redacciones, describe el sistema y conserva el original únicamente en el archivo privado.

Ejecuta `npm test` antes de publicar. La validación comprueba referencias, IDs duplicados, flags, la Permanent Collection, la firma final y patrones frecuentes de secretos o identificadores sin redactar.

## Regla de preservación

Los originales no viven dentro del bundle público. THE ARCHIVE conserva una lectura del material; no reemplaza los ZIP, carpetas, bases de datos ni repositorios privados de los que procede.
