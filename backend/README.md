# MeGusta Joyería - Backend API

API REST construida con **FastAPI** y base de datos **JSON**.

## 🚀 Inicio Rápido

### 1. Crear entorno virtual
```bash
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
```

### 2. Instalar dependencias
```bash
pip install -r requirements.txt
```

### 3. Configurar variables de entorno

Crea un archivo `.env` dentro de `backend/` antes de iniciar la API:

```env
# PostgreSQL (obligatorias)
DATABASE_USER=postgres
DATABASE_PASSWORD=tu contraseña
DATABASE_HOST=localhost
DATABASE_PORT=puerto expuesto de la base de datos
DATABASE_NAME=postgres

# Integraciones
CLOUDINARY_API_SECRET=tu secreto de Cloudinary
STRIPE_SECRET_KEY=sk_test_tu_clave

# Opcionales
FRONTEND_URL=http://localhost:5173
PORT=8000
```

Las variables `DATABASE_USER`, `DATABASE_PASSWORD`, `DATABASE_HOST`, `DATABASE_PORT` y
`DATABASE_NAME` son obligatorias: el backend no inicia si falta alguna. `CLOUDINARY_API_SECRET`
es necesaria para subir imágenes y `STRIPE_SECRET_KEY` para crear sesiones de pago. Usa claves
de prueba de Stripe (`sk_test_...`) durante el desarrollo. `FRONTEND_URL` permite configurar el
origen adicional de CORS y, si no se define, se usa `http://localhost:5173`; `PORT` define el
puerto HTTP y, si no se define, se usa `8000`.

No subas el archivo `.env` al repositorio ni compartas sus secretos.

### Generar un hash de contraseña de administrador

Desde `backend/`, con el entorno virtual activado, ejecuta:

```bash
python hash_admin_password.py
```

El programa solicita la contraseña dos veces sin mostrarla y escribe el hash bcrypt
para copiarlo en `credentials.password_hash`. No guarda ni inserta la contraseña.

### 4. Ejecutar servidor
```bash
python main.py
# o
uvicorn main:app --reload
```

Servidor en: **http://localhost:8000**

## 📚 Documentación Interactiva

Una vez que el servidor esté corriendo:

- **Swagger UI**: http://localhost:8000/docs ⭐ (Recomendado)
- **ReDoc**: http://localhost:8000/redoc

## 📁 Estructura

```
app/
├── routes/              # 🔌 Endpoints de la API
│   ├── auth.py         # Autenticación (login, registro)
│   ├── productos.py    # Gestión de productos
│   └── carrito.py      # Gestión del carrito
├── schemas/             # 📋 Esquemas Pydantic
│   └── schemas.py      # Definiciones de datos
├── database/            # 💾 Gestión de datos
│   └── db.py           # Base de datos JSON
└── utils/               # 🛠️ Funciones auxiliares
    └── auth.py         # Hash, tokens, verificación

data/                   # 📊 Archivos JSON
├── usuarios.json       # Usuarios registrados
├── productos.json      # Catálogo de productos
└── carritos.json       # Carritos de compra
```

## 🔌 Endpoints Disponibles

### 🔐 Autenticación

#### Registro
```http
POST /auth/register
Content-Type: application/json

{
  "nombre": "Juan Pérez",
  "email": "juan@example.com",
  "password": "password123"
}
```

#### Login
```http
POST /auth/login
Content-Type: application/json

{
  "email": "juan@example.com",
  "password": "password123"
}

Response:
{
  "access_token": "token_1_abc123...",
  "token_type": "bearer",
  "usuario": {
    "id": 1,
    "nombre": "Juan Pérez",
    "email": "juan@example.com"
  }
}
```

#### Obtener Usuario Actual
```http
GET /auth/me?token=token_1_abc123...
```

### 📦 Productos

#### Obtener Todos
```http
GET /productos/
```

#### Filtrar por Categoría
```http
GET /productos/?categoria=collares
GET /productos/?categoria=manillas
GET /productos/?categoria=aretes
```

#### Variantes de producto
Las respuestas de `GET /productos/`, `GET /productos/categorias/{categoria}` y `GET /productos/search`
incluyen `variant_kind`, que es `"color"`, `"name"` o `"none"`. Las variantes ya no llevan un
campo `variant_type`. Para productos con `variant_kind: "color"`, `color_data` es opcional y,
cuando está presente, es una lista de códigos hexadecimales; por ejemplo,
`"color_data": ["#ff0000", "#0000ff"]`. En variantes que no son de color, `color_data` se
devuelve como `null`. Todas las variantes pueden incluir su propio campo `name`; es opcional,
acepta `null` o una cadena vacía, y su valor se devuelve en las respuestas.

#### Crear o actualizar un producto con variantes
`POST /productos/` y `PATCH /productos/{id}` reciben los datos del producto dentro de `producto`.
En ambos endpoints, `variant_kind` admite `"color"`, `"name"` o `"none"`. Las variantes no
incluyen `variant_type`; las variantes de color pueden incluir `color_data` como una lista de
códigos hexadecimales:

```json
{
  "token": "token_de_autenticacion",
  "producto": {
    "name": "Collar",
    "description": "Collar de colores",
    "price": 80000,
    "category": "collares",
    "variant_kind": "color",
    "variants": [
      {
        "name": "Rojo",
        "color_data": ["#ff0000", "#ff8080"],
        "quantity": 2,
        "is_showcase": true
      },
      {
        "color_data": ["#0000ff", "#8080ff"],
        "quantity": 1
      }
    ]
  }
}
```

### 🛒 Carrito

#### Ver Carrito
```http
GET /carrito/?token=token_1_abc123...
```

#### Agregar al Carrito
```http
POST /carrito/agregar?token=token_1_abc123...
Content-Type: application/json

{
  "producto_id": 1,
  "cantidad": 2
}
```

#### Remover del Carrito
```http
DELETE /carrito/remover/1?token=token_1_abc123...
```

#### Vaciar Carrito
```http
DELETE /carrito/vaciar?token=token_1_abc123...
```

## 🗄️ Base de Datos (JSON)

Los datos se guardan automáticamente en `data/`:
- **usuarios.json** - Usuarios registrados
- **productos.json** - 6 productos iniciales
- **carritos.json** - Carritos de compra

## 🔐 Autenticación

Sistema simple de tokens:
1. **Registro** → Usuario recibe ID
2. **Login** → Usuario recibe token
3. **Requests** → Envía token en cada request
4. **Validación** → Backend verifica token

## 🛠️ Tecnologías

- **FastAPI** - Framework web
- **Pydantic** - Validación de datos
- **Uvicorn** - Servidor ASGI
- **JSON** - Base de datos
- **Python 3.8+**

## 📖 Para más información

- [FastAPI Docs](https://fastapi.tiangolo.com)
- [README Principal](../README.md)

---

¡Comienza en: http://localhost:8000/docs!
