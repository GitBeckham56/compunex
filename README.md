# COMPUNEX · Sistema de ventas e inventario

Sistema web de gestión para **COMPUNEX**, una tienda de computadoras: punto de venta con boletas y facturas, control de stock con kardex, compras a proveedores, reportes y auditoría, con acceso por roles para el personal.

Proyecto del curso de **Base de Datos**. Motor: **Firebird 5.0**.

---

## Arquitectura

```
┌──────────────────────┐      ┌──────────────────────┐      ┌──────────────────────┐
│  FRONTEND            │      │  BACKEND (API REST)  │      │  BASE DE DATOS       │
│  React + Tailwind    │ ───► │  Node.js + Express   │ ───► │  Firebird 5.0        │
│  puerto 5173         │ JSON │  puerto 3000         │  SQL │  COMPUNEX.FDB        │
└──────────────────────┘      └──────────────────────┘      └──────────────────────┘
```

Las reglas de negocio importantes (stock, IGV, anulaciones, auditoría) están **dentro de Firebird**, en procedimientos almacenados y triggers. El backend solo los llama, siempre dentro de una transacción.

## Estructura del proyecto

```
compunex/
├── database/                      Scripts SQL versionados (migraciones)
│   ├── 00_crear_base_de_datos.sql
│   ├── V1__tablas.sql             14 tablas, dominios, PK, FK, CHECK
│   ├── V2__indices_y_vistas.sql
│   ├── V3__procedimientos_y_triggers.sql
│   ├── V4__seguridad.sql          roles y usuarios con mínimo privilegio
│   ├── V5__datos_de_prueba.sql
│   └── consultas_verificacion.sql evidencias de calidad de datos
├── backend/                       API REST
│   ├── src/
│   │   ├── config/                conexión a Firebird y logs
│   │   ├── routes/                capa 1: qué URL existe
│   │   ├── controllers/           capa 2: valida y responde
│   │   ├── services/              capa 3: SQL y transacciones
│   │   ├── middlewares/           login, roles, seguridad
│   │   ├── utils/                 validaciones, paginación, errores
│   │   └── docs/openapi.js        documentación Swagger
│   └── tests/                     pruebas automáticas
├── frontend/                      Página web
│   └── src/
│       ├── pages/                 pantallas
│       ├── components/            componentes reutilizables
│       ├── context/               sesión y tema claro/oscuro
│       └── api/                   cliente HTTP
└── .github/workflows/             integración continua
```

## Tecnologías

| Capa | Tecnología |
|---|---|
| Base de datos | Firebird 5.0 (PSQL: procedimientos, triggers, dominios, vistas) |
| Backend | Node.js 24, Express 5, node-firebird, JWT, bcrypt, Helmet, express-rate-limit, Pino, Swagger |
| Frontend | React 19, Vite, Tailwind CSS 4, React Router, Recharts, Lucide |
| Calidad | Pruebas con `node:test` + Supertest, GitHub Actions |

---

## Instalación

### Requisitos

- **Firebird 5.0** instalado como servicio
- **Node.js 24** o superior

### 1. Base de datos

Ejecute los scripts de `database/` en orden con `isql` (o use `database/crear_base.bat` en Windows):

```bat
isql -user SYSDBA -password TU_CLAVE -ch UTF8 -i database\00_crear_base_de_datos.sql
isql -user SYSDBA -password TU_CLAVE -ch UTF8 localhost:C:\MisBD\COMPUNEX.FDB -i database\V1__tablas.sql
:: ... y así con V2, V3, V4 y V5
```

> Antes de ejecutar `V4__seguridad.sql`, cambie las contraseñas de `APP_TIENDA` y `REPORTES_TIENDA`.

### 2. Backend

```bash
cd backend
npm install
copy .env.example .env      # y complete los datos de conexión
npm run dev
```

Archivo `.env`:

| Variable | Ejemplo | Descripción |
|---|---|---|
| `FB_HOST` | `localhost` | Servidor de Firebird |
| `FB_PORT` | `3050` | Puerto de Firebird |
| `FB_DATABASE` | `C:\MisBD\COMPUNEX.FDB` | Ruta de la base |
| `FB_USER` | `APP_TIENDA` | Usuario de la aplicación (**no** SYSDBA) |
| `FB_PASSWORD` | — | Contraseña de `APP_TIENDA` |
| `JWT_SECRET` | — | Clave aleatoria larga para firmar las sesiones |
| `JWT_EXPIRA` | `8h` | Duración de la sesión |
| `PORT` | `3000` | Puerto del backend |
| `LOG_LEVEL` | `info` | Nivel de los logs (`debug`, `info`, `warn`, `error`) |

Para generar `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Abra **http://localhost:5173**.

### Usuarios de prueba

| Usuario | Contraseña | Rol | Puede |
|---|---|---|---|
| `admin` | `Tienda2026!` | Administrador | Todo, incluida la anulación de ventas y la auditoría |
| `vendedor1` | `Tienda2026!` | Vendedor | Punto de venta, ventas y clientes |
| `almacen1` | `Tienda2026!` | Almacén | Productos, compras y kardex |

> Cambie estas contraseñas fuera del entorno de pruebas.

---

## Comandos

| Carpeta | Comando | Qué hace |
|---|---|---|
| `backend` | `npm run dev` | Inicia la API y se reinicia al guardar cambios |
| `backend` | `npm start` | Inicia la API (modo normal) |
| `backend` | `npm test` | Ejecuta las pruebas automáticas |
| `frontend` | `npm run dev` | Inicia la página en modo desarrollo |
| `frontend` | `npm run build` | Genera la versión final en `dist/` |

## Documentación de la API

Con el backend encendido: **http://localhost:3000/api/docs** (Swagger).

---

## Seguridad

- La aplicación se conecta a Firebird como `APP_TIENDA`, con el rol `R_APLICACION`: **no** puede borrar registros, cambiar el stock a mano ni modificar la auditoría.
- Contraseñas guardadas con **bcrypt**. Sesiones con **JWT** que vencen en 8 horas.
- Bloqueo de la cuenta tras **5 intentos fallidos**, más un límite de **10 intentos fallidos cada 15 minutos por IP**.
- **Permisos por rol** verificados en el backend en cada petición.
- Consultas siempre **parametrizadas** (`?`) y procedimientos almacenados: sin inyección SQL.
- **Cabeceras HTTP seguras** con Helmet y límite general de peticiones.
- Credenciales en `.env`, **excluido de Git**.
- **Auditoría** automática con triggers: usuario, IP, fecha y valores anteriores y nuevos.

## Respaldo

```bat
:: Backup
gbak -b -user SYSDBA -password TU_CLAVE localhost:C:\MisBD\COMPUNEX.FDB C:\backups\compunex.fbk
:: Restauración de prueba en otro archivo
gbak -c -user SYSDBA -password TU_CLAVE C:\backups\compunex.fbk localhost:C:\pruebas\COMPUNEX_RESTAURADA.FDB
```

Política: backup diario, restauración de prueba mensual, copias en otro disco. RPO 24 h · RTO 1 h.
