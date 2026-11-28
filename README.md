# Delfines · Resultados

Aplicación experimental. Repositorio privado: `delfinessiglo21/Delfinessiglo21-App`.

## Uso

Abrir `index.html` o servir esta carpeta con un servidor estático. La base del repositorio contiene solo ejemplos ficticios. Necesita conexión para PDF.js y Google Fonts, pero no envía los archivos o resultados a un servidor de datos.

En «Cargar acta» se puede seleccionar un JSON conciliado, revisar su alcance y confirmar la carga. «Descargar copia JSON» conserva el conjunto abierto; «Descargar CSV» exporta los resultados filtrados. Las copias pueden contener datos personales y deben guardarse en el archivo privado autorizado.

## Almacenamiento y límites

- Datos privados y demostración usan claves diferentes de localStorage. Volver a la demostración conserva la copia privada, recuperable con «Abrir datos del club guardados».
- Cada navegador y origen tienen su almacenamiento: no hay sincronización entre equipos, autenticación o base compartida. No es una aplicación de producción multiusuario.
- El archivo privado de OneDrive está separado. Cambiar la copia del navegador no modifica ese archivo automáticamente.
- El repositorio nunca debe contener resultados reales, expedientes, credenciales o copias privadas. Las ediciones locales con datos precargados permanecen fuera de este repositorio.
- Se admite un arranque mediante `window.DELFINES_PRIVATE_DATA`, reservado a ediciones privadas generadas fuera de GitHub. Su identificador conserva los cambios guardados del mismo conjunto. `meta.version_orden` identifica revisiones conciliadas: una nueva archiva la copia anterior del navegador antes de guardarse; una antigua no sustituye una más reciente. Igual orden con distinto identificador exige conciliación. El archivo privado conserva además sus versiones anteriores fuera del repositorio.
- Las mejores marcas se refieren solo a los datos cargados, con piscinas separadas. La interfaz muestra la versión vigente, el alcance de cada fuente y las clases pendientes. Los resultados provisionales conservan su estado; no se inventan puestos o puntos ausentes.
- Podios de equipo y medallas individuales son unidades separadas. Los conjuntos del club usan medallas explícitas; los ejemplos pueden simular reglas de final.

## Lector PDF experimental

Solo formato Splash compatible; no importa relevos. Bloquea repeticiones exactas y marca las correcciones para conciliación. Fecha y piscina obligatorias. El lector se usa en demostración; el conjunto privado se actualiza mediante JSON conciliado para evitar uniones incorrectas de identidades.

## Pruebas

`node test.cjs`: 39 comprobaciones sobre marcas, estados, fechas, medallas, duplicados, correcciones, JSON, CSV y errores de almacenamiento.

Prueba de lectura real de PDF con datos ficticios:

1. `python tests/generar-fixtures.py` (requiere ReportLab).
2. `node tests/pdf-smoke.mjs RUTA_A_PDFJS/legacy/build/pdf.mjs RUTA_A_QA_APP`.

Comprobados en navegador: panel, fichas, filtros, gráfico, móvil, descarga CSV y persistencia/recuperación del conjunto privado. El selector automatizado de archivos no pudo completarse; ese recorrido íntegro en navegador queda pendiente. La prueba PDF usa PDF.js del runtime y no certifica todos los formatos federativos ni la versión CDN de la interfaz.

Sin publicación, servicios de pago o base compartida. Autoría/licencia del material aportado pendientes de aclarar antes de hacerlo público.
