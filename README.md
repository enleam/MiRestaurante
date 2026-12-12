
# Mi Restaurante

![Kotlin](https://img.shields.io/badge/Kotlin-Android-7F52FF?logo=kotlin&logoColor=white)
![Jetpack Compose](https://img.shields.io/badge/Jetpack_Compose-UI-4285F4?logo=jetpackcompose&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Backend-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express.js-API_REST-000000?logo=express&logoColor=white)
![SQL Server](https://img.shields.io/badge/SQL_Server-Database-CC2927)
![JWT](https://img.shields.io/badge/JWT-Authentication-000000?logo=jsonwebtokens)
![Scrum](https://img.shields.io/badge/Metodología-Scrum-blue)
![Estado](https://img.shields.io/badge/Aplicación_móvil-Implementada-success)

## 1. Descripción del proyecto

**Mi Restaurante** es una aplicación móvil desarrollada para
optimizar la gestión operativa de un restaurante, facilitando
la comunicación entre los mozos y el personal de cocina.

El sistema permite gestionar mesas, consultar la carta,
visualizar reservas, registrar pedidos, realizar el seguimiento
de su preparación, registrar métodos de pago, cerrar atenciones
y visualizar comprobantes simples de venta.

La solución integra una aplicación Android con una API REST
desarrollada en Node.js y Express.js, utilizando Microsoft SQL
Server como motor de base de datos.

### Información académica

- **Universidad:** Universidad Nacional Mayor de San Marcos.
- **Facultad:** Facultad de Ingeniería de Sistemas e Informática.
- **Curso:** Desarrollo de Aplicaciones Móviles.
- **Ciclo académico:** VIII - 2026-II.
- **Metodología de desarrollo:** Scrum.
- **Sprints desarrollados:** 5.
- **Historias de usuario implementadas:** 16.

## 2. Objetivo del proyecto

Desarrollar una aplicación móvil que permita digitalizar
y optimizar los procesos de atención de un restaurante,
reduciendo los errores en el registro de pedidos y mejorando
la coordinación entre los mozos y el personal de cocina.

### Objetivos específicos

- Facilitar la gestión y consulta del estado de las mesas.
- Digitalizar el registro y modificación de pedidos.
- Mejorar la comunicación entre el mozo y cocina.
- Permitir el seguimiento de los estados de los pedidos.
- Calcular automáticamente el consumo de cada atención.
- Registrar métodos de pago y ventas.
- Generar y visualizar comprobantes simples.
- Garantizar el acceso a las funcionalidades según el rol
  del usuario.

## 3. Roles del sistema

### Mozo

El mozo puede realizar las siguientes operaciones:

- Iniciar y cerrar sesión.
- Consultar el estado de las mesas.
- Iniciar una atención.
- Consultar la carta de productos.
- Consultar las reservas registradas.
- Registrar pedidos.
- Consultar y modificar pedidos.
- Enviar pedidos a cocina.
- Registrar la entrega de pedidos.
- Cancelar pedidos según las reglas de negocio.
- Consultar el total consumido de una mesa.
- Registrar el método de pago.
- Cerrar la atención y liberar la mesa.
- Visualizar el comprobante simple de venta.

La gestión de pedidos se realiza desde las mesas ocupadas,
centralizando las operaciones de cada atención.

### Personal de cocina

El personal de cocina puede:

- Iniciar y cerrar sesión.
- Consultar los pedidos enviados a cocina.
- Visualizar los productos y cantidades solicitadas.
- Identificar la mesa correspondiente a cada pedido.
- Actualizar el estado de preparación de los pedidos.
- Informar al mozo cuando un pedido se encuentra listo.

## 4. Tecnologías utilizadas

| Componente | Tecnología |
|---|---|
| Aplicación móvil | Android |
| Lenguaje móvil | Kotlin |
| Interfaz gráfica | Jetpack Compose |
| Diseño de componentes | Material Design 3 |
| Comunicación HTTP | Retrofit |
| Conversión de JSON | Gson |
| Operaciones asíncronas | Kotlin Coroutines |
| Backend | Node.js |
| Framework backend | Express.js |
| Base de datos | Microsoft SQL Server |
| Conexión con SQL Server | mssql |
| Autenticación | JSON Web Token (JWT) |
| Protección de contraseñas | bcrypt |
| Pruebas de API | Yaak |
| Control de versiones | Git y GitHub |
| Metodología | Scrum |

## 5. Arquitectura del sistema

La aplicación utiliza una arquitectura cliente-servidor
organizada en tres componentes principales:

```mermaid
flowchart TD
    A["Aplicación Android - MOZO"]
    B["Aplicación Android - COCINA"]
    C["API REST - Node.js y Express"]
    D["Microsoft SQL Server"]

    A <-->|HTTP / JSON / Retrofit| C
    B <-->|HTTP / JSON / Retrofit| C
    C <-->|Consultas SQL parametrizadas| D
```

### Aplicación móvil

Responsable de presentar las interfaces de usuario,
gestionar las interacciones y consumir los servicios
expuestos por la API REST.

### Backend

Responsable de procesar las solicitudes, validar los datos,
aplicar las reglas de negocio, controlar los permisos y
gestionar las operaciones sobre la base de datos.

El backend se encuentra organizado en las siguientes capas:

- **Routes:** definición de endpoints.
- **Controllers:** recepción de solicitudes y respuestas HTTP.
- **Services:** validaciones y lógica de negocio.
- **Models:** consultas y operaciones sobre SQL Server.
- **Middlewares:** autenticación y autorización.
- **Config:** configuración de la conexión a la base de datos.

```mermaid
flowchart LR
    A[Android] --> B[Routes]
    B --> C[Middlewares]
    C --> D[Controllers]
    D --> E[Services]
    E --> F[Models]
    F --> G[(SQL Server)]
```

### Base de datos

Responsable del almacenamiento y persistencia de usuarios,
mesas, reservas, productos, atenciones, pedidos, ventas
y comprobantes simples.

## 6. Estructura del repositorio

```text
MiRestaurante/
│
├── ANDROID/
│   ├── app/
│   │   └── src/
│   │       └── main/
│   │           ├── java/
│   │           │   └── com/example/mirestaurante/
│   │           │       ├── network/
│   │           │       ├── screens/
│   │           │       └── MainActivity.kt
│   │           ├── res/
│   │           └── AndroidManifest.xml
│   ├── gradle/
│   └── gradlew.bat
│
├── BACKEND/
│   ├── config/
│   ├── controllers/
│   ├── middlewares/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── package.json
│   ├── package-lock.json
│   └── server.js
│
├── .gitignore
└── README.md
```

La estructura anterior representa los componentes principales
del repositorio.

## 7. Historias de usuario implementadas

El desarrollo del aplicativo móvil se realizó de forma
incremental mediante cinco sprints.

| Sprint | HU | Funcionalidad | Estado |
|---|---|---|---|
| 1 | HU01 | Inicio de sesión | Implementado |
| 1 | HU02 | Acceso según el rol del usuario | Implementado |
| 2 | HU03 | Consulta del estado de las mesas | Implementado |
| 2 | HU04 | Inicio de atención de una mesa | Implementado |
| 2 | HU05 | Consulta de la carta de productos | Implementado |
| 2 | HU06 | Consulta de reservas | Implementado |
| 3 | HU07 | Registro de pedidos | Implementado |
| 3 | HU08 | Consulta y modificación de pedidos | Implementado |
| 3 | HU09 | Envío de pedidos a cocina | Implementado |
| 4 | HU10 | Consulta de pedidos desde cocina | Implementado |
| 4 | HU11 | Actualización del estado de preparación | Implementado |
| 4 | HU12 | Registro de entrega de pedidos | Implementado |
| 4 | HU13 | Cancelación de pedidos | Implementado |
| 5 | HU14 | Consulta del total consumido | Implementado |
| 5 | HU15 | Registro de pago y cierre de atención | Implementado |
| 5 | HU16 | Visualización del comprobante simple | Implementado |

## 8. Flujo principal del sistema

```mermaid
flowchart TD
    A[Inicio de sesión del mozo]
    B[Seleccionar mesa libre]
    C[Iniciar atención]
    D[Registrar pedido]
    E[Enviar pedido a cocina]
    F[Preparar pedido]
    G[Marcar pedido como listo]
    H[Registrar entrega]
    I[Consultar total consumido]
    J[Seleccionar método de pago]
    K[Cerrar atención]
    L[Registrar venta y comprobante]
    M[Liberar mesa]
    N[Visualizar comprobante]

    A --> B --> C --> D --> E --> F --> G --> H
    H --> I --> J --> K --> L --> M --> N
```

### Estados de los pedidos

```mermaid
stateDiagram-v2
    [*] --> REGISTRADO
    REGISTRADO --> ENVIADO
    ENVIADO --> EN_PREPARACION
    EN_PREPARACION --> LISTO
    LISTO --> ENTREGADO
    ENTREGADO --> CERRADO
    REGISTRADO --> CANCELADO
    CERRADO --> [*]
    CANCELADO --> [*]
```

La cancelación y modificación de pedidos se encuentran
sujetas a las validaciones implementadas en el backend.
El diagrama representa el flujo principal y una transición
de cancelación.

### Estados operativos de las mesas

| Estado | Descripción |
|---|---|
| LIBRE | Disponible para iniciar una atención. |
| OCUPADA | Cuenta con una atención activa. |

La interfaz también permite visualizar información relacionada
con las mesas reservadas.

### Estados de una atención

| Estado | Descripción |
|---|---|
| ABIERTA | Atención en curso. |
| CERRADA | Atención finalizada después de registrar la venta. |

## 9. Base de datos

El proyecto utiliza Microsoft SQL Server como sistema
gestor de base de datos relacional.

### Esquemas principales

| Esquema | Responsabilidad |
|---|---|
| seguridad | Usuarios, roles y autenticación. |
| salon | Mesas y atenciones. |
| clientes | Clientes y reservas. |
| catalogo | Categorías y productos. |
| pedidos | Pedidos y detalle de pedidos. |
| ventas | Ventas y comprobantes simples. |

### Tablas principales

- seguridad.Rol
- seguridad.Usuario
- salon.Mesa
- salon.AtencionMesa
- clientes.Cliente
- clientes.Reserva
- catalogo.Categoria
- catalogo.Producto
- pedidos.Pedido
- pedidos.DetallePedido
- ventas.Venta
- ventas.ComprobanteSimple

### Reglas de negocio

- Una atención activa se encuentra asociada a una mesa.
- Cada pedido pertenece a una atención.
- Los pedidos contienen productos, cantidades y precios.
- El consumo se calcula utilizando los precios almacenados
  en el detalle de los pedidos.
- Los pedidos cancelados no forman parte del importe final.
- Solo se permite cerrar una atención cuando los pedidos
  no cancelados han sido entregados.
- El cierre requiere al menos un pedido entregado y un
  importe de venta mayor que cero.
- Cada atención puede generar una única venta.
- Cada venta puede generar un único comprobante simple.
- El cierre de atención libera la mesa correspondiente.

El registro de la venta, la generación del comprobante,
el cierre de pedidos, el cierre de atención y la liberación
de la mesa se realizan mediante una transacción de SQL Server.

## 10. Requisitos de instalación

Para ejecutar el proyecto localmente se requiere:

- Git.
- Node.js y npm.
- Microsoft SQL Server.
- SQL Server Management Studio (SSMS).
- Android Studio.
- Android SDK.
- Android SDK Platform-Tools (ADB).
- JDK compatible con la configuración Gradle del proyecto.
- Dispositivo Android o emulador.
- Cable USB para las pruebas mediante ADB Reverse.

Se recomienda utilizar las versiones compatibles con los
archivos de configuración incluidos en el repositorio.

## 11. Instalación y configuración

### 11.1. Clonar el repositorio

Abrir una terminal y ejecutar:

```bash
git clone https://github.com/enleam/MiRestaurante.git
cd MiRestaurante
```

### 11.2. Configurar la base de datos

1. Abrir SQL Server Management Studio.
2. Conectarse a una instancia de SQL Server.
3. Ejecutar el script SQL actualizado del proyecto.
4. Verificar la creación de la base de datos MiRestaurante.
5. Cargar los datos iniciales de mesas, productos,
   categorías y usuarios de prueba.
6. Verificar que existan usuarios activos con los roles
   MOZO y COCINA.

El script utilizado debe ser compatible con las historias
de usuario implementadas hasta HU16, incluyendo el estado
CERRADO de los pedidos.

Las contraseñas de los usuarios deben almacenarse mediante
hashes bcrypt y no como texto plano.

### 11.3. Configurar SQL Server

Para la conexión local desde Node.js:

1. Abrir SQL Server Configuration Manager.
2. Habilitar el protocolo TCP/IP de la instancia utilizada.
3. Configurar el puerto TCP correspondiente.
4. Reiniciar el servicio de SQL Server si se modificó
   la configuración.
5. Verificar que el usuario de conexión tenga acceso
   a la base de datos MiRestaurante.

Para conexiones mediante usuario y contraseña de SQL Server,
la instancia debe permitir este tipo de autenticación.

El puerto utilizado habitualmente en el proyecto es 1433.

### 11.4. Instalar las dependencias del backend

Desde la raíz del repositorio:

```bash
cd BACKEND
npm install
```

### 11.5. Configurar las variables de entorno

Crear un archivo `.env` dentro de la carpeta `BACKEND`.

```env
PORT=3000

DB_SERVER=localhost
DB_PORT=1433
DB_DATABASE=MiRestaurante
DB_USER=TU_USUARIO_SQL
DB_PASSWORD=TU_CONTRASENA_SQL

JWT_SECRET=TU_CLAVE_SECRETA_SEGURA
```

Reemplazar los valores de ejemplo por los correspondientes
al entorno local.

El archivo `.env` contiene información sensible y no debe
publicarse en GitHub.

### 11.6. Ejecutar el backend

Desde la carpeta `BACKEND`, ejecutar:

```bash
node server.js
```

Si la configuración es correcta, el servidor se encontrará
disponible en:

```text
http://localhost:3000
```

### 11.7. Verificar el funcionamiento de la API

Realizar una petición GET a:

```http
GET http://localhost:3000/api/health
```

Respuesta esperada:

```json
{
  "mensaje": "Api de MiRestaurante funcionando correctamente"
}
```

## 12. Configuración de la aplicación Android

### 12.1. Abrir el proyecto

1. Abrir Android Studio.
2. Seleccionar la opción Open.
3. Seleccionar la carpeta ANDROID del repositorio.
4. Esperar a que Gradle sincronice las dependencias.
5. Verificar la configuración del Android SDK.

### 12.2. Configurar la comunicación con el backend

La configuración de Retrofit se encuentra en:

```text
ANDROID/app/src/main/java/com/example/mirestaurante/network/RetrofitClient.kt
```

La URL base utilizada durante el desarrollo es:

```kotlin
private const val BASE_URL = "http://127.0.0.1:3000/"
```

Esta configuración permite acceder al servidor local
mediante ADB Reverse.

### 12.3. Conectar un dispositivo Android físico

1. Activar las opciones de desarrollador del teléfono.
2. Habilitar la depuración USB.
3. Conectar el teléfono a la computadora mediante USB.
4. Autorizar la conexión de depuración.

Verificar que el dispositivo sea reconocido:

```bash
adb devices
```

Configurar la redirección del puerto:

```bash
adb reverse tcp:3000 tcp:3000
```

Verificar la redirección:

```bash
adb reverse --list
```

El backend debe permanecer ejecutándose mientras se utiliza
la aplicación móvil.

### 12.4. Ejecutar la aplicación

1. Seleccionar el dispositivo desde Android Studio.
2. Presionar Run.
3. Esperar la compilación e instalación.
4. Iniciar sesión con un usuario registrado en la base
   de datos.
5. Verificar el acceso a las funcionalidades según el rol.

En caso de utilizar un emulador sin ADB Reverse, se puede
configurar la dirección del host correspondiente, como
10.0.2.2 para el emulador estándar de Android.

## 13. Endpoints principales de la API REST

### Autenticación

| Método | Endpoint | Descripción |
|---|---|---|
| POST | /api/auth/login | Iniciar sesión. |

### Mesas y atenciones

| Método | Endpoint | Descripción |
|---|---|---|
| GET | /api/mesas | Consultar mesas. |
| GET | /api/mesas/:mesaId | Consultar una mesa. |
| POST | /api/atenciones | Iniciar atención. |
| GET | /api/atenciones/mesa/:mesaId/abierta | Consultar atención abierta. |

### Catálogo y reservas

| Método | Endpoint | Descripción |
|---|---|---|
| GET | /api/catalogo/categorias | Consultar categorías. |
| GET | /api/catalogo/productos | Consultar productos. |
| GET | /api/reservas | Consultar reservas. |

### Pedidos

| Método | Endpoint | Descripción |
|---|---|---|
| POST | /api/pedidos | Registrar pedido. |
| GET | /api/pedidos/atencion/:atencionId | Consultar pedidos. |
| PUT | /api/pedidos/:pedidoId | Modificar pedido. |
| PATCH | /api/pedidos/:pedidoId/enviar | Enviar pedido a cocina. |
| GET | /api/pedidos/cocina | Consultar pedidos de cocina. |
| PATCH | /api/pedidos/:pedidoId/estado | Actualizar preparación. |
| PATCH | /api/pedidos/:pedidoId/entregar | Registrar entrega. |
| PATCH | /api/pedidos/:pedidoId/cancelar | Cancelar pedido. |
| GET | /api/pedidos/mesa/:mesaId/total-consumido | Consultar consumo. |

### Ventas y comprobantes

| Método | Endpoint | Descripción |
|---|---|---|
| POST | /api/ventas/atencion/:atencionId/cerrar | Registrar pago y cerrar atención. |
| GET | /api/ventas/comprobante/:comprobanteId | Consultar comprobante simple. |

Los endpoints protegidos requieren un token JWT enviado
mediante la cabecera Authorization.

```http
Authorization: Bearer TOKEN_DEL_USUARIO
```

## 14. Métodos de pago

La aplicación permite registrar los siguientes métodos
de pago:

- Efectivo.
- Tarjeta.
- Yape.
- Plin.

El método seleccionado se almacena junto con la venta
registrada.

La aplicación registra el método de pago utilizado,
pero no procesa transacciones bancarias ni realiza cobros
directamente a través de pasarelas de pago.

## 15. Comprobante simple

Una vez cerrada la atención, el sistema permite visualizar
un comprobante con la siguiente información:

- Número de comprobante.
- Fecha de emisión.
- Número de venta.
- Número de mesa.
- Identificador de atención.
- Productos consumidos.
- Cantidades.
- Precios unitarios.
- Subtotales.
- Importe total.
- Método de pago.

El comprobante generado es de uso interno y no constituye
una factura o boleta electrónica autorizada por SUNAT.

## 16. Seguridad

El proyecto implementa mecanismos de seguridad orientados
a proteger el acceso a las funcionalidades del sistema:

- Autenticación mediante JWT.
- Validación de credenciales.
- Protección de contraseñas mediante bcrypt.
- Autorización de endpoints según el rol.
- Validación de usuarios activos.
- Validación de parámetros recibidos.
- Consultas SQL parametrizadas.
- Control de acceso a las atenciones y comprobantes.
- Transacciones para operaciones críticas.
- Manejo de errores mediante códigos HTTP.
- Variables de entorno para credenciales.

La comunicación HTTP local corresponde al entorno de
desarrollo. Para un despliegue en producción se requiere
configurar HTTPS y revisar la seguridad de la infraestructura.

## 17. Pruebas del sistema

Durante el desarrollo se realizaron pruebas utilizando:

- Yaak para verificar los endpoints de la API REST.
- SQL Server Management Studio para comprobar la
  persistencia de los datos.
- Android Studio para la compilación de la aplicación.
- Dispositivos Android físicos para las pruebas funcionales.
- ADB Reverse para la comunicación con el servidor local.

### Escenarios funcionales principales

| Escenario | Resultado esperado |
|---|---|
| Inicio de sesión válido | Acceso según el rol. |
| Credenciales incorrectas | Acceso rechazado. |
| Consulta de mesas | Visualización de estados. |
| Inicio de atención | Mesa ocupada. |
| Registro de pedido | Pedido almacenado. |
| Envío a cocina | Pedido disponible para cocina. |
| Actualización de preparación | Cambio de estado. |
| Registro de entrega | Pedido entregado. |
| Cancelación de pedido | Pedido cancelado. |
| Consulta de consumo | Importe calculado. |
| Cierre con pedidos pendientes | Operación rechazada. |
| Registro de venta | Venta almacenada. |
| Cierre de atención | Atención cerrada y mesa libre. |
| Consulta del comprobante | Detalle de venta visible. |

## 18. Generación del APK

Para generar un APK de pruebas desde Android Studio:

1. Abrir el proyecto ANDROID.
2. Verificar que Gradle sincronice correctamente.
3. Compilar el proyecto.
4. Seleccionar la opción de generación de APK
   disponible en el menú Build.

También puede generarse desde PowerShell:

```powershell
cd ANDROID
.\gradlew.bat assembleDebug
```

Ubicación habitual del APK generado:

```text
ANDROID/app/build/outputs/apk/debug/app-debug.apk
```

El APK de pruebas necesita comunicación con el backend
para realizar las operaciones del sistema.

Para una distribución formal se deberá generar un APK
firmado de tipo release y configurar el acceso al servidor.

## 19. Control de versiones

El código fuente se encuentra administrado mediante Git
y GitHub.

La rama principal del proyecto es:

```text
main
```

Repositorio:

https://github.com/enleam/MiRestaurante

El desarrollo se realizó de manera incremental, registrando
los avances correspondientes a las historias de usuario,
las correcciones de integración y las mejoras del sistema.

## 20. Estado del proyecto

La aplicación móvil cuenta con las 16 historias de usuario
implementadas, distribuidas en cinco sprints.

Los módulos de gestión de mesas, pedidos, cocina,
atenciones, ventas y comprobantes se encuentran integrados
mediante una API REST y una base de datos centralizada.

El proyecto ha sido desarrollado con fines académicos
como parte del curso de Desarrollo de Aplicaciones Móviles.

---

**Mi Restaurante**

Universidad Nacional Mayor de San Marcos

Facultad de Ingeniería de Sistemas e Informática

Desarrollo de Aplicaciones Móviles - 2026-II