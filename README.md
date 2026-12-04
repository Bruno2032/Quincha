# Quincha · Web y sistema de reservas

Sitio web de **Quincha · Comida & Encuentro** con reservas online reales, panel de administración y confirmaciones por correo.

**Tecnologías:** Next.js 15 (App Router) · React 19 · Tailwind CSS · Supabase (PostgreSQL) · Resend (correo) · TypeScript.

---

## Qué incluye

| Parte | Dónde | Qué hace |
|---|---|---|
| Web pública | `/` | Portada, experiencia, galería con pantalla completa, reservas, ubicación, pie. Botón fijo “Reservar ahora” en celulares. |
| Reserva en 5 pasos | sección `#reservas` | Fecha → horario → personas → datos → confirmación. Disponibilidad real, validación en navegador **y** servidor. |
| Gestión del cliente | `/reserva/gestionar` | Con código + correo: consultar, modificar o cancelar (según la política configurada). |
| Panel privado | `/admin` | Reservas por día, próximas o todas; búsqueda por nombre/teléfono/correo/código; confirmar, cancelar, modificar, marcar asistencia; horarios, capacidad, reglas y fechas bloqueadas. |
| API | `/api/...` | Disponibilidad, creación, gestión y administración. |

### Cómo funcionan las reservas

- Cada día tiene uno o varios **turnos** (ej. mediodía y noche) que se cargan en el panel. Dentro de cada turno, los horarios salen cada *N* minutos (por defecto 30).
- **Capacidad por horario** = cantidad máxima de personas que pueden ingresar en ese horario (por defecto 20).
- Antes de guardar, el servidor **vuelve a comprobar** la disponibilidad dentro de una transacción con bloqueo por fecha: dos personas reservando el último lugar al mismo tiempo no pueden superponerse (probado con 8 solicitudes simultáneas).
- **Sin duplicados:** una persona (mismo correo o teléfono) solo puede tener una reserva activa por día. Hay además índices únicos en la base.
- Las reservas nuevas quedan **pendientes** hasta que el equipo las confirma en el panel (se puede activar “Confirmar automáticamente”).
- El cliente puede modificar o cancelar online hasta *X* horas antes (por defecto 3 h).
- Si el correo no está configurado o falla, la reserva **igual queda guardada** y la pantalla final no promete un correo que no se envió.
- Si la base de datos no está conectada, la web **no simula** una reserva: muestra un aviso y ofrece los contactos que estén cargados.

---

## Puesta en marcha

### 1. Supabase

1. Creá un proyecto en [supabase.com](https://supabase.com).
2. Abrí **SQL Editor**, pegá el contenido de `supabase/migrations/0001_reservas.sql` y ejecutalo; después hacé lo mismo con `0002_horarios_quincha.sql` (carga los horarios del restaurante: todos los días de 12:00 a 20:00).
3. En **Project Settings → Database → Connection string**, copiá la URI del **Transaction pooler** (puerto 6543) y reemplazá `[YOUR-PASSWORD]`.

> La web se conecta directo a Postgres desde el servidor. Todas las tablas tienen RLS activado sin políticas públicas: las claves `anon`/`public` de Supabase no pueden leer ni escribir reservas.

### 2. Variables de entorno

Copiá `.env.example` como `.env.local` (local) o cargalas en tu hosting:

| Variable | Obligatoria | Para qué |
|---|---|---|
| `DATABASE_URL` | Sí | Conexión a Supabase |
| `SESSION_SECRET` | Sí | Firma de la sesión del panel (`openssl rand -hex 32`) |
| `NEXT_PUBLIC_SITE_URL` | Sí | Dominio público (SEO y enlaces en los correos) |
| `RESEND_API_KEY`, `EMAIL_FROM` | Para correos | Confirmaciones al cliente |
| `RESTAURANT_NOTIFY_EMAIL` | No | Copia de cada reserva al restaurante |

### 3. Instalar y crear el primer administrador

```bash
npm install
npm run admin:create -- tu-correo@dominio.com   # pide una contraseña (mín. 10 caracteres)
npm run dev                                       # http://localhost:3000
```

La contraseña se guarda solo como hash bcrypt. Podés crear varios administradores repitiendo el comando.

### 4. Configurar disponibilidad

Entrá a `/admin` → **Disponibilidad**:
- Cargá los turnos de cada día (sin turnos, la web no acepta reservas y muestra “Horarios a confirmar”).
- Ajustá capacidad, intervalo, máximo por reserva, anticipación y límite para cambios.
- Bloqueá feriados o eventos privados.

Los horarios cargados se muestran automáticamente en la sección **Ubicación** (se actualiza cada 5 minutos).

### 5. Correo (Resend)

1. Creá una cuenta en [resend.com](https://resend.com) y verificá el dominio del restaurante.
2. Cargá `RESEND_API_KEY` y `EMAIL_FROM` (ej. `Quincha <reservas@tudominio.com>`).

Se envían correos al crear, confirmar, modificar y cancelar una reserva. Cada correo incluye el código y un botón para gestionarla.

### 6. Publicar

Recomendado: [Vercel](https://vercel.com). Importá el repositorio, cargá las variables de entorno y desplegá. Funciona en cualquier hosting compatible con Next.js (Node 18.18+).

---

## Datos pendientes de Quincha

La web **no inventa información**. Mientras un dato falte, se muestra “a confirmar” y el botón correspondiente se oculta.

| Dato | Archivo | Estado |
|---|---|---|
| Instagram | `src/config/restaurant.ts` | ✅ `quincha.pilar` |
| Dirección (activa el mapa y “Cómo llegar”) | `src/config/restaurant.ts` → `address` | ✅ Del Viso |
| Teléfono (activa “Llamar”) | `src/config/restaurant.ts` → `phone` | ⏳ |
| WhatsApp (activa los botones de WhatsApp) | `src/config/restaurant.ts` → `whatsapp` | ⏳ |
| Correo de contacto | `src/config/restaurant.ts` → `email` | ⏳ |
| Horarios | Panel `/admin` → Disponibilidad (precargados por `0002_horarios_quincha.sql`: todos los días, de 12:00 a 20:00 cada 30 min) | ✅ |
| Fotos oficiales | `public/fotos/` + `src/config/gallery.ts` | ✅ 3 fotos en uso (+3 disponibles en `public/fotos/`) |
| Logo oficial | `public/brand/` (isotipo, logotipo y eslogan en SVG y PNG) | ✅ |
| Textos de presentación | `src/config/content.ts` | ✏️ editables |

**Fotos:** subí las imágenes a `public/fotos/` y completá `src` en `src/config/gallery.ts` (portada, experiencia y galería). Hasta entonces se muestran marcos con la leyenda “Fotografía oficial”. Recomendado: JPG/WebP de hasta 2000 px de ancho; Next.js las optimiza automáticamente.

**Logo:** el logo oficial está separado en tres piezas vectoriales en `public/brand/` (isotipo casa + árbol, logotipo QUINCHA y eslogan Comida & Encuentro), sin fondo. En la web se pintan del color que corresponda a cada sección. También hay versiones PNG en blanco y en negro, que se usan en los correos. El favicon (`src/app/icon.svg`) usa el isotipo oficial.

---

## Pruebas

```bash
# Con la app corriendo y una base de datos DE PRUEBA (modifica horarios y crea reservas):
BASE_URL=http://localhost:3000 ADMIN_EMAIL=... ADMIN_PASSWORD=... npm test
```

Cubre 30 casos: login y protección del panel, configuración, disponibilidad, creación, duplicados, concurrencia, validaciones, anti-bots, otros orígenes, fechas bloqueadas, modificación y cancelación del cliente, política de horas, acciones del administrador y reactivación con cupo.

## Seguridad

- Panel protegido con middleware y verificación en cada endpoint; sesión en cookie `HttpOnly` firmada (12 h).
- Contraseñas con bcrypt (costo 12); comparación en tiempo constante aunque el correo no exista.
- Validación con Zod en navegador y servidor; consultas parametrizadas.
- Límite de intentos por IP en reservas, gestión y login; campo trampa anti-bots; rechazo de solicitudes de otros orígenes.
- Encabezados de seguridad (`X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`).
- El límite de intentos es en memoria por instancia: si el tráfico crece, conviene sumar el firewall de la plataforma (ej. Vercel Firewall).

## Estructura

```
src/
  app/                 páginas y API (admin, reserva/gestionar, api/*)
  components/          Hero, Experiencia, Galería, Reservas, Ubicación, Navbar…
  config/              datos del restaurante, fotos y textos  ← editar acá
  lib/                 reservas, disponibilidad, correo, sesión, validación
supabase/migrations/   esquema de la base
scripts/               migración, alta de administrador y pruebas
```
