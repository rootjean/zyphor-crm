# CRM SaaS — Guía de Inicio

## Stack Tecnológico

| Capa | Tecnología | Función |
|------|-----------|---------|
| Frontend | Next.js 14 + Tailwind CSS | UI de la app |
| Backend | NestJS + TypeScript | API REST + WebSockets |
| Base de datos principal | PostgreSQL | Usuarios, Leads, Sesiones WA |
| Base de datos mensajes | MongoDB | Conversaciones y mensajes |
| Cache / Tiempo real | Redis | Colas y sesiones futuras |
| WhatsApp | Baileys (Node.js) | Integración WhatsApp nativo |
| Auth | JWT + Passport | Autenticación segura |
| WebSockets | Socket.io | Mensajes en tiempo real |

---

## Requisitos Previos

- **Node.js 20+** → https://nodejs.org
- **Docker + Docker Compose** → https://docs.docker.com/get-docker/
- Git (opcional)

---

## Opción A — Inicio Rápido con Docker (Recomendado)

Con Docker levantarás PostgreSQL, MongoDB y Redis automáticamente.

### 1. Copia el .env del backend

```bash
cd backend
cp .env.example .env
# Edita .env si quieres cambiar contraseñas o el JWT_SECRET
```

### 2. Copia el .env del frontend

```bash
cd ../frontend
cp .env.local.example .env.local
```

### 3. Levanta todo con Docker Compose

```bash
# En la carpeta raíz del proyecto (donde está docker-compose.yml)
docker-compose up -d
```

Esto levantará:
- PostgreSQL en `localhost:5432`
- MongoDB en `localhost:27017`
- Redis en `localhost:6379`
- Backend API en `http://localhost:3001`
- Frontend en `http://localhost:3000`

### 4. Abre el navegador

```
http://localhost:3000
```

---

## Opción B — Ejecución Manual (Desarrollo)

### Paso 1: Inicia las bases de datos con Docker

```bash
docker-compose up -d postgres mongodb redis
```

Esto solo levanta las bases de datos, sin el backend/frontend de Docker.

---

### Paso 2: Instala y ejecuta el Backend

```bash
cd backend
npm install
cp .env.example .env
```

**Edita `.env`** con tus datos:

```env
PORT=3001
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USER=crm_user
DATABASE_PASSWORD=crm_pass
DATABASE_NAME=crm_saas
MONGODB_URI=mongodb://localhost:27017/crm_saas_messages
REDIS_HOST=localhost
REDIS_PORT=6379
JWT_SECRET=tu_clave_secreta_aqui
JWT_EXPIRES_IN=7d
FRONTEND_URL=http://localhost:3000
```

**Ejecuta el backend en modo desarrollo:**

```bash
npm run start:dev
```

El backend estará disponible en: `http://localhost:3001/api`

---

### Paso 3: Instala y ejecuta el Frontend

```bash
cd frontend
npm install
cp .env.local.example .env.local
```

**Edita `.env.local`:**

```env
NEXT_PUBLIC_API_URL=http://localhost:3001/api
NEXT_PUBLIC_WS_URL=http://localhost:3001
```

**Ejecuta el frontend:**

```bash
npm run dev
```

El frontend estará disponible en: `http://localhost:3000`

---

## Primer Uso

### 1. Registro

Ve a `http://localhost:3000/register` y crea tu primera cuenta.

El primer usuario creado tendrá rol `agent` por defecto. Para convertirlo en admin, actualiza directamente en la base de datos:

```sql
UPDATE users SET role = 'tenant_admin' WHERE email = 'tu@email.com';
```

O usa el panel de Administrador una vez que tengas otro admin.

---

## Módulos Disponibles

### 📋 Leads (`/leads`)

- Tabla paginada de leads con búsqueda y filtros por estado y canal
- Crear leads manualmente con: nombre, teléfono, email, canal, campaña, fuente y notas
- Editar cualquier campo y cambiar estado
- Eliminar leads
- Estadísticas por estado en el header
- **Canales soportados:** WhatsApp, Facebook, Instagram, TikTok, Formulario web, Orgánico (anuncios en calle, radio, etc.), Llamada telefónica

### 💬 Chats (`/chats`)

- Vista de todas las conversaciones ordenadas por último mensaje
- Mensajes en tiempo real via WebSocket
- Panel de información del lead a la derecha
- **Integración WhatsApp:**
  - Botón del ícono de WhatsApp (arriba derecha en el sidebar de chats) abre el panel de sesiones
  - Crear una sesión nueva con un nombre/etiqueta
  - Escanear el QR que aparece en pantalla con tu teléfono
  - Seleccionar la sesión activa para enviar mensajes
  - Los mensajes entrantes de WhatsApp crean leads automáticamente si no existen

### ⚙️ Administrador (`/admin`)

- Dashboard con estadísticas de leads por estado y canal
- Gestión de usuarios: cambiar nombre, rol, activar/desactivar
- Gráficos de distribución de leads

---

## Integración WhatsApp — Guía Detallada

1. Ve a **Chats**
2. Haz clic en el ícono de WhatsApp (esquina superior derecha del panel izquierdo)
3. En el panel que se abre, escribe el nombre de la sesión (ej: "Ventas Principal")
4. Haz clic en **Crear**
5. Espera unos segundos — aparecerá un código QR
6. Abre WhatsApp en tu teléfono → **Dispositivos vinculados** → **Vincular dispositivo**
7. Escanea el QR
8. ¡Listo! La sesión aparecerá como "Activo" en verde

**Mensajes entrantes:** Cuando alguien te escriba por WhatsApp, se creará automáticamente un lead con su número y el mensaje aparecerá en el chat.

**Múltiples sesiones:** Puedes conectar varios números de WhatsApp simultáneamente (uno por sesión).

---

## Estructura del Proyecto

```
crm-saas/
├── backend/
│   ├── src/
│   │   ├── app.module.ts              # Módulo raíz
│   │   ├── main.ts                    # Entry point
│   │   └── modules/
│   │       ├── auth/                  # Login, JWT, usuarios
│   │       │   ├── user.entity.ts     # Entidad PostgreSQL
│   │       │   ├── auth.service.ts
│   │       │   ├── auth.controller.ts
│   │       │   └── jwt.strategy.ts
│   │       ├── leads/                 # Gestión de leads
│   │       │   ├── lead.entity.ts     # Entidad PostgreSQL
│   │       │   ├── leads.service.ts
│   │       │   └── leads.controller.ts
│   │       ├── chats/                 # Mensajes y WebSocket
│   │       │   ├── message.schema.ts  # Schema MongoDB
│   │       │   ├── chats.service.ts
│   │       │   ├── chats.gateway.ts   # WebSocket gateway
│   │       │   └── chats.controller.ts
│   │       ├── whatsapp/              # Integración Baileys
│   │       │   ├── whatsapp.service.ts
│   │       │   ├── whatsapp.controller.ts
│   │       │   └── whatsapp-session.entity.ts
│   │       └── admin/                 # Panel admin
│   ├── .env.example
│   ├── Dockerfile
│   └── tsconfig.json
│
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx             # Root layout con AuthProvider
│   │   │   ├── page.tsx               # Redirect inteligente
│   │   │   ├── login/page.tsx         # Pantalla de login
│   │   │   ├── register/page.tsx      # Registro
│   │   │   ├── leads/page.tsx         # Módulo Leads
│   │   │   ├── chats/page.tsx         # Módulo Chats
│   │   │   └── admin/page.tsx         # Módulo Admin
│   │   ├── components/
│   │   │   ├── layout/
│   │   │   │   ├── Sidebar.tsx        # Navegación lateral
│   │   │   │   └── AppLayout.tsx      # Layout protegido
│   │   │   ├── leads/
│   │   │   │   ├── CreateLeadModal.tsx
│   │   │   │   └── EditLeadModal.tsx
│   │   │   ├── chats/
│   │   │   │   └── WaSessionsPanel.tsx # Panel QR WhatsApp
│   │   │   └── ui/
│   │   │       └── ChannelIcon.tsx
│   │   └── lib/
│   │       ├── api.ts                 # Cliente HTTP hacia el backend
│   │       ├── auth-context.tsx       # Contexto de autenticación
│   │       ├── socket.ts              # Hook WebSocket
│   │       └── utils.ts              # Helpers y metadatos de canales
│   ├── .env.local.example
│   ├── Dockerfile
│   └── next.config.js
│
├── docker-compose.yml
└── README.md
```

---

## API REST Endpoints

### Auth
| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/api/auth/register` | Crear cuenta |
| POST | `/api/auth/login` | Iniciar sesión |
| GET | `/api/auth/me` | Usuario actual |
| GET | `/api/auth/users` | Listar usuarios |
| PATCH | `/api/auth/users/:id` | Editar usuario |

### Leads
| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/leads` | Listar con filtros y paginación |
| GET | `/api/leads/stats` | Estadísticas |
| GET | `/api/leads/:id` | Detalle de un lead |
| POST | `/api/leads` | Crear lead |
| PATCH | `/api/leads/:id` | Actualizar lead |
| DELETE | `/api/leads/:id` | Eliminar lead |

### Chats
| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/chats/:leadId/messages` | Mensajes de un lead |
| GET | `/api/chats/:leadId/ai-context` | Contexto formateado para IA |

### WhatsApp
| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/whatsapp/sessions` | Listar sesiones |
| POST | `/api/whatsapp/sessions` | Crear sesión (genera QR) |
| DELETE | `/api/whatsapp/sessions/:id` | Desconectar sesión |
| POST | `/api/whatsapp/sessions/:id/send` | Enviar mensaje |

### WebSocket Events (`/ws`)
| Evento emitido | Descripción |
|---------------|-------------|
| `join_tenant` | Unirse al room del tenant |
| `join_lead` | Unirse al room de un lead |
| `send_message` | Enviar mensaje (guarda + envía WA si aplica) |

| Evento recibido | Descripción |
|----------------|-------------|
| `new_message` | Nuevo mensaje en tiempo real |
| `conversation_updated` | Preview de conversación actualizado |
| `whatsapp_status` | QR, conexión o desconexión de WA |

---

## Próximos Módulos a Implementar

- **Meta (Facebook/Instagram):** Webhooks de Meta Graph API
- **TikTok Lead Ads:** Webhook de TikTok for Business
- **Agente de IA:** Usar el endpoint `/api/chats/:id/ai-context` + OpenAI/Anthropic
- **Pipeline Kanban:** Vista de deals tipo Kanban
- **Multi-tenant real:** Gestión de tenants con facturación SaaS

---

## Notas de Producción

1. Cambia `JWT_SECRET` por una clave larga y aleatoria
2. Desactiva `synchronize: true` en TypeORM y usa migraciones
3. Configura un reverse proxy (Nginx) con SSL
4. Usa variables de entorno en el hosting, no archivos `.env`
5. Los archivos de sesión de WhatsApp están en `backend/whatsapp-auth/` — respáldalos
