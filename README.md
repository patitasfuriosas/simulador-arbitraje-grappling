# Simulador de arbitraje Grappling

Herramienta para preparar la certificación de arbitraje de Grappling (reglamento nacional FELODA/UWW, edición de noviembre 2025, Grappling y Grappling-Gi). Todo se ejecuta en el navegador y funciona en el móvil.

Tiene tres partes:

- **Consola de mesa:** marcador, reloj, planilla, activity time y cálculo del resultado (superioridad técnica, 4 amonestaciones, ronda extra de 2 minutos y ronda de sumisión, y puntos de clasificación). El modo *Combate simulado* describe lo que pasa en el tapiz sin decir qué decisión toca; tú anotas y luego compruebas con la solución. El modo *Combate simulado realista* usa las mismas secuencias pero sin tarjetas de acciones: solo botones + y − para puntos y amonestaciones (`src/lib/simulador/realista.js`), comparación por secuencia y estadísticas propias (sus sesiones se guardan con `scenario = 'real:…'`, sin cambios en la base de datos).
- **Entrenador de decisiones:** preguntas de opción múltiple, en orden aleatorio, por temas.
- **Referencia y notas:** tablas de puntos, dudas abiertas del reglamento, apuntes del curso presencial y notas propias (se guardan en el navegador).

## Desarrollo

```bash
npm install
npm run dev      # servidor local
npm test         # pruebas del motor, el simulador y las preguntas
npm run build    # genera dist/
```

## Estructura

```
src/
  data/
    preguntas.json     # preguntas del entrenador
    puntos.json        # tablas de puntos y de clasificación
    apuntes.json       # apuntes del curso, con su estado (Igual / Distinto / Aclarar / Aclarado)
  content/
    dudas.md           # dudas abiertas del reglamento (Markdown)
  lib/
    motor.js           # reglas: puntos, progresión, 15 puntos, 4 C, desempates, resultado
    util.js, dom.js
    simulador/
      secuencias.js    # acciones del combate simulado (texto, puntos esperados, explicación)
      escenarios.js    # tipos de combate (planes de secuencias)
      generador.js     # genSim(): construye un combate coherente
  scripts/             # interfaz: app.js (consola), entrenador.js, notas.js
  components/, layouts/, pages/, styles/
tests/                 # Vitest
```

## Cómo ampliar

**Añadir una pregunta:** añade un objeto a `src/data/preguntas.json`.

```json
{"t":"Puntuación","q":"Texto de la situación","o":["Opción A","Opción B","Opción C"],"a":0,"w":"Explicación","r":"Art. 38"}
```

`a` es el índice de la opción correcta (se barajan al mostrarlas). `npm test` comprueba la estructura y que no haya preguntas repetidas.

**Añadir una acción simulada:** añade un objeto a `src/lib/simulador/secuencias.js`.

- `from`: dónde debe estar el combate (`stand`, `top`, `bottom`, `ground`, `any`).
- `to`: dónde queda (`stand`, `A`, `O`, `keep`).
- `aw`: lo que debe anotar el árbitro, p. ej. `[['A','T2'],['A','SIDE'],['*','RST']]`. `A` es quien protagoniza la acción y `O` el otro.
- `txt`: narración. **Solo hechos**: no debe revelar la decisión (el test falla si aparecen palabras como «punto», «amonestación» o «árbitro»).
- `why`: explicación que se muestra al comprobar.
- `last: 1` marca una acción que termina el combate; `only: 1` la reserva a escenarios concretos.

**Añadir un tipo de combate:** añade una entrada a `src/lib/simulador/escenarios.js` y su comprobación de resultado en `tests/simulador.test.js`.

**Cambiar una regla:** `src/lib/motor.js` (tabla `ACT` y funciones `add`, `result`, `tiebreak`).

## Perfil de entrenador (opcional, con Supabase)

La pestaña **Perfil** guarda nombre, foto y estadísticas (aciertos por tema, secuencias del simulador, racha) en el navegador. Con una cuenta se copian además a Supabase, esquema `trainer`, y se recuperan en otros dispositivos. Al cerrar sesión se suben los datos pendientes y se borra la copia local, de modo que la nube es la única fuente de verdad (no hay importar/exportar).

1. En Supabase, SQL Editor: ejecuta en orden `supabase/01_esquema_trainer.sql`, `02_foto_perfil.sql`, `03_versus.sql`, `04_graduacion.sql` y `05_alegaciones.sql`.
2. Settings > API > *Exposed schemas*: añade `trainer`.
3. Authentication > URL Configuration: añade la URL de GitHub Pages en *Redirect URLs* (se usa en los emails de confirmación y de recuperar contraseña). El acceso es con email y contraseña; en Authentication > Providers > Email puedes desactivar *Confirm email* si no quieres confirmar por correo.
4. En GitHub: Settings > Secrets and variables > Actions > *Variables*: crea `PUBLIC_SUPABASE_URL` con la URL del proyecto (`https://xxxx.supabase.co`).
5. En local, copia `.env.example` a `.env`.

La clave *publishable* va en el código y es pública por diseño; los datos los protege RLS (cada usuario solo ve sus filas y su carpeta de fotos). No pongas nunca la clave `service_role` ni la contraseña de la base de datos en el repositorio.

### Entrar con Google

1. Google Cloud Console > APIs y servicios > Credenciales > *Crear credenciales* > *ID de cliente de OAuth* (tipo «Aplicación web»). Si te lo pide, configura antes la pantalla de consentimiento (usuarios externos, con el nombre de la app y tu email).
2. En *URI de redirección autorizados* pon `https://<tu-proyecto>.supabase.co/auth/v1/callback`.
3. En Supabase > Authentication > Providers > Google: activa el proveedor y pega el *Client ID* y el *Client Secret*. El secreto solo va en Supabase, nunca en el repositorio ni en el chat.
4. En Authentication > URL Configuration: *Site URL* y *Redirect URLs* deben incluir `http://localhost:4321` y la URL de GitHub Pages.

Quien se registra con Google desde la pestaña «Crear cuenta» marca antes la casilla de visibilidad de datos. Si entra con Google sin haberla aceptado nunca, la app le pide aceptarla antes de sincronizar.

## Publicar en GitHub Pages

1. Crea el repositorio en GitHub y sube el proyecto a la rama `main`.
2. En **Settings → Pages**, elige **Source: GitHub Actions**.
3. Cada `git push` a `main` ejecuta las pruebas, compila y publica en `https://USUARIO.github.io/NOMBRE-DEL-REPO/`.

Si usas un dominio propio o un repo `USUARIO.github.io`, ajusta `SITE` y `BASE_PATH` en `.github/workflows/deploy.yml`.

## Reglas dudosas

Las contradicciones del texto del reglamento y las diferencias con los apuntes del curso están en `src/content/dudas.md` y `src/data/apuntes.json`. Si el curso aclara algo, actualiza ahí el texto y el motor.

## App instalable y sin conexión (PWA)

La build genera `dist/sw.js` (service worker, plantilla en `sw-template.js`) con todos los ficheros de la app, que se guardan en el dispositivo en la primera visita. Después funciona sin conexión; si hay red, carga siempre la versión más reciente. La sincronización con Supabase se reanuda sola al volver la conexión.

- **Android (Chrome):** aparece el botón «Instalar app» en la cabecera, o menú ⋮ → «Instalar aplicación».
- **iPhone/iPad (Safari):** Compartir → «Añadir a pantalla de inicio». Tiene que ser Safari.
- En `localhost` el service worker no se registra (evita cachés raras al desarrollar). Para probarlo en local: `npm run build && npm run preview` y abre `http://localhost:4321/?sw=1`.
- Los iconos están en `public/`. Cada despliegue crea una versión nueva de la caché; las anteriores se borran solas.
- Nota iOS: la app instalada tiene su propio almacenamiento, separado de Safari. Hay que iniciar sesión de nuevo dentro de ella (el inicio de sesión con Google en modo app instalada puede abrirse en Safari; si falla, usa correo y contraseña).

## Alegaciones (quejas y dudas) y administrador

Al terminar un combate simulado, cada acción tiene un botón para reportar o preguntar. Las alegaciones se guardan en `trainer.alegaciones`; cada usuario ve las suyas y su estado (pendiente / contestada) en la pestaña **Alegaciones**. Si no hay red, se guardan en el dispositivo y se envían solas.

- El administrador es el primer usuario del proyecto (`05_alegaciones.sql` lo añade a `trainer.admins` si la tabla está vacía). Comprueba quién es:
  `select u.email from trainer.admins a join auth.users u on u.id = a.user_id;`
- Cambiar de administrador: `delete from trainer.admins; insert into trainer.admins values ('<uuid>');`
- El administrador ve en esa pestaña un panel con todas las alegaciones, filtros y un cuadro para contestar. Los usuarios no pueden editar ni contestar; solo retirar las propias mientras estén pendientes. Límite: 30 por usuario cada 24 h.
