# Sistema Comedor

Plataforma web para gestión operativa de comedores y pedidos de comensales.

- **Backend**: Java 21 + Spring Boot 3.4 + Flyway + PostgreSQL 16 (`backend/`)
- **Frontend**: React + TypeScript + Vite + Tailwind CSS (`frontend/`)

---

## 1. Correr el proyecto en local

### Requisitos
- Docker y Docker Compose
- Java 21
- Node.js 20+ y npm

### Levantar base de datos, backend y frontend

En tres terminales separadas desde la raíz del repositorio:

```bash
# 1. Base de datos PostgreSQL + Mailpit (bandeja SMTP local)
docker compose up -d
```

```bash
# 2. Backend (perfil dev con seed inicial)
cd backend && ./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
```

```bash
# 3. Frontend (Vite)
cd frontend && npm run dev
```

### URLs locales
- **Frontend**: `http://localhost:5173`
- **Backend API**: `http://localhost:8080`
- **Mailpit UI**: `http://localhost:8025`

### Credenciales de desarrollo (`-Dspring-boot.run.profiles=dev`)
El inicializador `DevSeedInitializer` crea establecimientos de ejemplo y las siguientes cuentas de personal (contraseña `DevPass2026`):
- **Admin**: `admin.dev@comedor.local` (`/staff/login` -> `/admin`)
- **Chef**: `chef.dev@comedor.local` (`/staff/login` -> `/kitchen`)
- **Mostrador**: `counter.dev@comedor.local` (`/staff/login` -> `/counter`)

---

## 2. Pruebas y build

```bash
# Backend (Maven + Testcontainers)
./backend/mvnw -B -f backend/pom.xml test

# Frontend (Vitest + TypeScript + Vite build)
npm --prefix frontend test -- --run && npm --prefix frontend run build
```

---

## 3. Despliegue en Render (`render.yaml`)

El archivo `render.yaml` define:
- `sistema-comedor-db`: PostgreSQL
- `sistema-comedor-api`: Web Service Docker (`backend/Dockerfile`)
- `sistema-comedor-web`: Static Site (`frontend/dist`) con rewrite SPA `/* -> /index.html`

### URLs de producción (Render)
- **Web (Frontend)**: `https://sistema-comedor-web.onrender.com`

Variables clave en producción:
- **`sistema-comedor-api`**:
  - `CORS_ALLOWED_ORIGINS`: URL pública del frontend (sin `/` final)
  - `MAIL_ENABLED=true`
  - `MAIL_PROVIDER=brevo-api`
  - `BREVO_API_KEY`: API Key HTTPS de Brevo (`xkeysib-...`)
  - `MAIL_FROM`: correo remitente verificado en Brevo
- **`sistema-comedor-web`**:
  - `VITE_API_BASE_URL`: URL pública del backend (sin `/` final ni `/api/v1`)

---

## 4. Base de datos: conectar, crear Admin + Restaurante y limpiar

### Conectarse con `psql`

Con la **External Database URL** de Render (o en local con `postgresql://postgres:postgres@localhost:5432/sistema_comedor`):

```bash
psql "TU_DATABASE_URL"
```

Si no tenés `psql` instalado localmente, podés usar Docker:

```bash
docker run --rm -it postgres:16-alpine psql "TU_DATABASE_URL"
```

### Crear un restaurante + horarios + usuario `ADMIN` inicial

Útil en entornos productivos donde no corre el perfil `dev`:

```sql
CREATE EXTENSION IF NOT EXISTS pgcrypto;

WITH new_est AS (
    INSERT INTO establishments (
        id,
        name,
        normalized_name,
        slug,
        timezone,
        enabled,
        open,
        created_at,
        updated_at
    )
    VALUES (
        gen_random_uuid(),
        'Comedor Central',
        'comedor central',
        'comedor-central',
        'America/Argentina/Buenos_Aires',
        TRUE,
        TRUE,
        NOW(),
        NOW()
    )
    RETURNING id
),
seed_hours AS (
    INSERT INTO establishment_operating_hours (
        id,
        establishment_id,
        day_of_week,
        is_open,
        open_time,
        close_time,
        created_at,
        updated_at
    )
    SELECT
        gen_random_uuid(),
        new_est.id,
        d.day_of_week,
        TRUE,
        TIME '08:00:00',
        TIME '22:00:00',
        NOW(),
        NOW()
    FROM new_est
    CROSS JOIN (
        VALUES
            ('MONDAY'),
            ('TUESDAY'),
            ('WEDNESDAY'),
            ('THURSDAY'),
            ('FRIDAY'),
            ('SATURDAY'),
            ('SUNDAY')
    ) AS d(day_of_week)
)
INSERT INTO users (
    id,
    email,
    password_hash,
    role,
    active,
    deleted_at,
    active_establishment_id,
    establishment_id,
    first_name,
    last_name,
    contact_email,
    created_at,
    updated_at
)
SELECT
    gen_random_uuid(),
    'admin@comedorcentral.local',
    crypt('AdminPass2026!', gen_salt('bf', 10)),
    'ADMIN',
    TRUE,
    NULL,
    NULL,
    new_est.id,
    'Admin',
    'Principal',
    'admin.personal@comedorcentral.local',
    NOW(),
    NOW()
FROM new_est;
```

Credenciales generadas para ingresar en `/staff/login`:
- **Email**: `admin@comedorcentral.local`
- **Contraseña**: `AdminPass2026!`

### Limpiar todos los datos de la base de datos

Vacía usuarios, horarios y establecimientos manteniendo intacto `flyway_schema_history`:

```sql
TRUNCATE TABLE users, establishment_operating_hours, establishments CASCADE;
```

Para salir de `psql`, ejecutá `\q`.
