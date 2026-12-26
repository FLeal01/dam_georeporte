<img width="2455" height="1651" alt="Logotipo_IPSS" src="https://github.com/user-attachments/assets/c5f41609-1ac3-46ba-9de2-a6cb7eea59aa" />
# GeoReporte

Aplicación móvil para que vecinos registren incidencias urbanas (baches, luminarias apagadas, microbasurales, señalética dañada, fugas de agua u otras) con **foto y ubicación GPS**, y para que el **municipio** las gestione: revise todos los reportes, cambie su estado y justifique los casos que no le corresponden.

Funciona con conectividad intermitente: los reportes se guardan en el teléfono y se envían solos cuando vuelve internet.

| | |
|---|---|
| Asignatura | Desarrollo de Aplicaciones Móviles S51|
| Docente | Boris Belmar M. |
| Estudiante  | Fabiola Leal C. |

> **Decisión de framework:** este proyecto se construyó con **React Native + Expo**. En [Comparativa de frameworks](#comparativa-de-frameworks) se justifica la elección.

---

## Contenido

1. [Funcionalidades](#funcionalidades)
2. [Stack tecnológico](#stack-tecnológico)
3. [Arquitectura](#arquitectura)
4. [Estructura del proyecto](#estructura-del-proyecto)
5. [Patrones de diseño](#patrones-de-diseño)
6. [Roles y reglas de negocio](#roles-y-reglas-de-negocio)
7. [Seguridad](#seguridad)
8. [Periféricos y permisos](#periféricos-y-permisos)
9. [Servicios web y APIs](#servicios-web-y-apis)
10. [Modo sin conexión](#modo-sin-conexión)
11. [Optimización](#optimización)
12. [Diseño de interfaz y UX](#diseño-de-interfaz-y-ux)
13. [Accesibilidad](#accesibilidad)
14. [Pruebas](#pruebas)
15. [Instalación y ejecución](#instalación-y-ejecución)
16. [Cuentas de demostración](#cuentas-de-demostración)
17. [Comparativa de frameworks](#comparativa-de-frameworks)
18. [Evidencias](#evidencias)


---

## Funcionalidades

**Cuentas**
- Registro con nombre, apellido, correo (único) y contraseña, e inicio de sesión.
- Requisitos de contraseña **validados en tiempo real**: 8 caracteres, mayúscula, minúscula, número y símbolo.
- Botón para **ver u ocultar** la contraseña, en el registro y en el inicio de sesión.
- Contraseñas cifradas con **BCrypt** antes de salir del teléfono.
- Sesión persistente con renovación automática del token, y cierre de sesión que limpia los datos locales (avisa si hay cambios sin enviar).

**Reportes**
- Crear con título, descripción, categoría, prioridad, foto (cámara o galería) y ubicación GPS.
- Categoría **"Otros"**, con un campo obligatorio para especificarla.
- Editar y eliminar según las reglas del rol.
- Estados: Pendiente, En revisión, Resuelto y **No corresponde**, con nota del municipio.
- Dirección legible (calle y comuna) y clima al momento del reporte, obtenidos desde la ubicación.

**Lista y navegación**
- Pestañas (Reportes, Nuevo, Resumen) y menú lateral deslizable.
- Búsqueda por texto, filtros por categoría (con opción "Todas") y por estado, y contador "Mostrando X de Y".
- Detalle del reporte, actualización arrastrando, paginación, indicadores de carga y estados vacíos con acciones.
- Resumen con conteos por estado y por categoría.

**Menú lateral:** filtros por estado, sincronización manual, estado de red y caché, limpiar caché y cerrar sesión.

---

## Stack tecnológico

| Capa | Tecnología | Versión |
|---|---|---|
| Framework | React Native + Expo | RN 0.88.2, Expo SDK 58 |
| Lenguaje | TypeScript | ~6.0 |
| Navegación | Expo Router (Stack, Tabs y Drawer) | ~58.1 |
| Estado | Zustand (con persistencia) | 5 |
| Formularios y validación | react-hook-form + Zod | Zod 4 |
| Backend | Supabase: Postgres, API REST, Auth y Storage | — |
| Cliente HTTP | Axios | 1.x |
| Almacenamiento local | AsyncStorage y expo-file-system | — |
| Cámara y galería | expo-image-picker + expo-image-manipulator | — |
| GPS | expo-location | — |
| Red y vibración | expo-network y expo-haptics | — |
| Cifrado | bcryptjs 2.4.3 + expo-crypto | — |
| APIs externas | OpenStreetMap Nominatim y Open-Meteo | — |
| Íconos | @expo/vector-icons (Ionicons) | — |
| Pruebas | Jest 30 + jest-expo + Testing Library | — |
| Depuración | React Native DevTools (panel Network) y registros en consola | — |

---

## Arquitectura

React Native no usa un WebView para dibujar la interfaz: los componentes JavaScript se convierten en **vistas nativas** de Android e iOS (arquitectura Fabric) y acceden al dispositivo mediante **JSI** y módulos nativos de Expo. La aplicación es una app **nativa multiplataforma**, distinta de una app híbrida (interfaz web dentro de un WebView) o de una PWA (sitio web instalable).

```mermaid
flowchart TD
  UI[Pantallas y componentes<br/>src/app, src/components] --> ST[Estado: stores Zustand<br/>src/stores]
  ST --> SV[Servicios<br/>src/services]
  SV --> API[ReportApiService<br/>httpClient con interceptores]
  SV --> ENR[EnrichmentService]
  SV --> PER[PeripheralsService]
  SV --> AUTH[supabase.ts / passwordHash.ts]
  API --> SB[(Supabase: REST, Storage y Auth)]
  ENR --> EXT[Nominatim y Open-Meteo]
  PER --> OS[Cámara, galería, GPS, red y vibración]
  ST --> LOC[(AsyncStorage y archivos locales)]
  UI --> DOM[Reglas: src/domain<br/>permisos, contraseña, validación]
```

**Flujo de un reporte nuevo:** el formulario valida con Zod → el store guarda el reporte en el teléfono y lo pone en la **cola** → la sincronización completa dirección y clima, sube la foto y envía el reporte a Supabase → el store se actualiza con la lista del servidor.

### Terminología
- **Aplicación nativa multiplataforma:** un único código TypeScript que produce una app nativa en Android e iOS.
- **Expo:** conjunto de herramientas y módulos sobre React Native. **Expo Go** es la app donde se ejecuta el proyecto durante el desarrollo.
- **Config plugins:** en `app.json` se declaran los permisos del sistema (cámara, ubicación), que Expo traduce a `AndroidManifest.xml` e `Info.plist`.
- **Hooks y estado:** `useState`, `useEffect` y los stores de Zustand reemplazan al ciclo de vida de clases.
- **Carga diferida:** las pestañas se montan al visitarse y las listas renderizan solo lo visible (`FlatList`).
- **Permisos en tiempo de ejecución:** se consultan y piden al usar la cámara o el GPS.
- **Sincronización:** envío de la cola local al servidor al recuperar conexión.

---

## Estructura del proyecto

```
georeporte/
├── app.json                      Configuración de Expo y permisos
├── package.json                  Dependencias, scripts y configuración de Jest
├── .npmrc                        legacy-peer-deps=true
├── .env.example                  Variables de entorno (copiar a .env)
├── assets/                       Icono y pantalla de inicio
├── supabase/
│   └── setup.sql                 Base de datos completa (tablas, seguridad y fotos)
└── src/
    ├── app/                      Pantallas (Expo Router)
    │   ├── _layout.tsx           Navegador raíz y rutas protegidas por sesión
    │   ├── login.tsx · registro.tsx
    │   ├── (drawer)/             Menú lateral
    │   │   ├── _layout.tsx
    │   │   └── (tabs)/           Reportes · Nuevo · Resumen
    │   └── reporte/
    │       ├── [id].tsx          Detalle
    │       └── editar/[id].tsx   Edición
    ├── components/               AuthForm, ReportForm, ReportCard, ui (Button, StatusBadge)
    ├── domain/                   Reglas puras: permissions, password, reportSchema
    ├── models/Report.ts          Tipos, estados, categorías y textos
    ├── services/
    │   ├── httpClient.ts         Axios: interceptores, reintentos y latencia
    │   ├── ReportApiService.ts   CRUD de reportes y fotos (DTOs y mapeo)
    │   ├── EnrichmentService.ts  Dirección y clima
    │   ├── PeripheralsService.ts Cámara, galería y GPS
    │   ├── passwordHash.ts       BCrypt con aleatoriedad de expo-crypto
    │   └── supabase.ts · session.ts · notify.ts · container.ts
    ├── stores/                   authStore y reportStore (Zustand)
    ├── theme/theme.ts            Colores, espaciados, radios y tipografía
    ├── hooks.ts · useSearch.ts   Sincronización automática y búsqueda con debounce
    └── __tests__/                Pruebas con Jest
```

---

## Patrones de diseño

| Patrón | Dónde | Qué aporta |
|---|---|---|
| **MVVM** | Modelo: `models/Report.ts`. ViewModel: `stores/*.ts` y `domain/`. Vista: `app/` y `components/` | Las pantallas solo dibujan; la lógica vive aparte y se puede probar |
| **Componentes** | `components/ui.tsx`, `ReportCard.tsx`, `ReportForm.tsx` | Piezas reutilizables y consistentes |
| **Singleton e inyección de dependencias** | `services/httpClient.ts` (cliente único), `services/container.ts` (Context) | Un solo punto de configuración; los periféricos se pueden reemplazar en pruebas |
| **Observer / programación reactiva** | Stores de Zustand; `hooks.ts` (red y estado de la app) | La interfaz se actualiza cuando cambia el estado |
| **Facade y Adapter** | `PeripheralsService.ts` oculta tres librerías de dispositivo; `toDto` y `fromDto` en `ReportApiService.ts` adaptan el formato del servidor | Cambiar una librería o el backend no toca las pantallas |

Ejemplo (regla de negocio centralizada, `src/domain/permissions.ts`):

```ts
export function can(role: Role, action: Action, report?: Report): boolean {
  if (role === 'vecino') {
    if (action === 'create') return true;
    if (action === 'edit' || action === 'delete') return !report || report.status === 'pendiente';
    return false;
  }
  if (action === 'changeStatus') return true;
  if (action === 'delete') return report?.status === 'resuelto';
  return false;
}
```

---

## Roles y reglas de negocio

| Acción | Vecino | Municipio |
|---|---|---|
| Crear reporte | Sí | No |
| Ver reportes | Solo los suyos | Todos |
| Editar contenido | Solo si está **pendiente** | No |
| Cambiar estado | No | Sí |
| Eliminar | Solo si está **pendiente** | Solo si está **resuelto** |
| Sincronizar y limpiar caché | Sí | Sí |

- **No corresponde** es el estado para lo que no es competencia municipal (caminos de Vialidad, redes de la empresa sanitaria o eléctrica, sitios privados). Exige una **nota obligatoria** que indique a quién acudir, y un reporte en ese estado no se puede eliminar. Así, un caso incómodo no desaparece sin explicación.
- **En revisión** admite una nota opcional. La nota se muestra al vecino en su reporte.
- Pasar a Pendiente o Resuelto borra la nota anterior.

Estas reglas se aplican en **dos niveles**: en la base de datos (seguridad real) y en la app (para mostrar u ocultar acciones).

---

## Seguridad

**Contraseñas**
- Al registrarse, la app genera una **sal aleatoria** (con `expo-crypto`), aplica **BCrypt** (`bcryptjs`, costo 10) y envía a Supabase solo el hash. La contraseña escrita no sale del teléfono, ni se guarda en el almacenamiento local ni en los registros.
- Al iniciar sesión, la app pide la sal de ese correo (función `get_login_salt`), vuelve a calcular el hash y lo envía. Si el correo no existe, la base devuelve una sal falsa estable, para no revelar qué correos están registrados.
- *Sal (salt)*: valor aleatorio único por usuario que se mezcla con la contraseña antes de cifrarla, para que dos personas con la misma contraseña tengan cifrados distintos.
- Supabase vuelve a cifrar con BCrypt en el servidor. La capa del cliente evita que el texto plano viaje o quede en registros, pero el hash pasa a ser, en la práctica, la contraseña que recibe el servidor.
- El correo es **único**: lo garantiza Supabase, y la app lo normaliza (minúsculas y sin espacios).

**Permisos en la base de datos (RLS)**

| Tabla | Regla |
|---|---|
| `reports`, lectura | Cada usuario ve los suyos; el municipio ve todos |
| `reports`, inserción | Solo vecinos, con estado pendiente y a su nombre |
| `reports`, edición | Vecino: lo suyo mientras esté pendiente. Municipio: cualquiera |
| `reports`, borrado | Vecino: lo suyo pendiente. Municipio: solo resueltos |
| `profiles` | Cada usuario ve su perfil; nadie puede cambiar su propio rol |
| Fotos | Subir y borrar exige sesión; la lectura es pública por el enlace |

Un *trigger* (`guard_reports`) aplica reglas por columna: el vecino no puede modificar el estado ni la nota, y el municipio solo cambia estado y nota (no el contenido). Sin sesión no se accede a ninguna tabla.

**Claves:** la app usa únicamente la clave pública (*anon* o *publishable*). Nunca debe usarse la clave `service_role` ni `secret`.

---

## Periféricos y permisos

Todo está encapsulado en `src/services/PeripheralsService.ts`.

- **Cámara y galería:** se pide permiso al usarlas. La imagen se redimensiona a **1280 px de ancho** y se comprime al **70 %** (JPEG), y se copia a un directorio persistente para que no se pierda sin conexión.
- **GPS:** latitud, longitud y precisión, con un **límite de 10 segundos** para no bloquear la app. Se toma automáticamente al guardar un reporte nuevo.
- **Red:** estado Online/Offline en tiempo real (`expo-network`).
- **Vibración:** respuesta táctil al guardar (`expo-haptics`).
- **Permisos:** flujo *consultar → solicitar → si se deniega, explicar y ofrecer abrir los ajustes*. Si se deniega la cámara o el GPS, la app no se cierra: se puede guardar sin foto o sin ubicación. Los textos de permiso se declaran en `app.json`.

---

## Servicios web y APIs

**Supabase (REST de reportes)**

| Método | Ruta | Uso |
|---|---|---|
| GET | `/rest/v1/reports?order=created_at.desc&limit=20&offset=0` | Listar (paginado) |
| GET | `/rest/v1/reports?or=(title.ilike.*x*,description.ilike.*x*)` | Buscar |
| POST | `/rest/v1/reports?on_conflict=id` | Crear (seguro ante reintentos) |
| PATCH | `/rest/v1/reports?id=eq.{id}` | Editar y cambiar estado |
| DELETE | `/rest/v1/reports?id=eq.{id}` | Eliminar |
| POST / DELETE | `/storage/v1/object/photos/{archivo}` | Subir y borrar fotos |
| POST | `/rest/v1/rpc/get_login_salt` | Sal del usuario para iniciar sesión |
| — | Supabase Auth (`/auth/v1/...`) | Registro, inicio de sesión y renovación de sesión |

Ejemplo de cuerpo para crear un reporte:

```json
{
  "id": "6f1c2a9e-0b7d-4c55-9a1e-2f4d8c3b7a10",
  "title": "Bache en la esquina", "description": "Ocupa medio carril",
  "category": "bache", "category_detail": null, "priority": "alta", "status": "pendiente",
  "latitude": -39.64, "longitude": -72.33, "accuracy": 12,
  "photo_url": "https://.../storage/v1/object/public/photos/abc.jpg",
  "created_at": "2026-12-24T15:00:00.000Z"
}
```

**APIs de enriquecimiento (sin clave)**
- **OpenStreetMap Nominatim** (`/reverse`): dirección legible desde latitud y longitud. Se respeta su política de uso: máximo 1 solicitud por segundo, caché por coordenadas y atribución a OpenStreetMap.
- **Open-Meteo** (`/v1/forecast` con `start_hour` y `end_hour`): temperatura y condición del clima **a la hora del reporte**.

El identificador del reporte se genera en el teléfono (UUID), de modo que reintentar un envío nunca lo duplica.

**Manejo de errores**

| Situación | Comportamiento |
|---|---|
| 2xx | Actualizar y confirmar |
| 400 / 422 | "El servidor rechazó los datos"; el reporte queda marcado con error |
| 401 | Se renueva la sesión y se repite una vez; si falla, "Sin permisos" |
| 403 | "Sin permisos para esta acción" |
| 404 | Si el reporte ya no existe, se quita de la lista y se avisa |
| 429, 5xx, tiempo agotado o sin red | Hasta 3 reintentos con espera creciente; el cambio queda en la cola |

Si falla la dirección o el clima, el reporte se guarda igualmente.

---

## Modo sin conexión

- Al abrir, la app muestra de inmediato los últimos reportes guardados y actualiza en segundo plano.
- Cada cambio (crear, editar, cambiar estado, eliminar) entra en una **cola persistente** y se muestra como "Pendiente de envío". La cola sobrevive al cierre de la app.
- La cola se envía en orden al **iniciar sesión, recuperar conexión, volver a la app, guardar un cambio** o con el botón **Sincronizar**.
- Una creación pendiente que se edita sigue siendo una creación; varias ediciones del mismo reporte se unen en una sola operación; nunca hay dos sincronizaciones simultáneas.
- Un reporte con cambios pendientes no es pisado por la lista del servidor.
- Las fotos se suben al sincronizar, y la copia local se elimina cuando ya no se necesita.
- El rol y el perfil se guardan en el teléfono, de modo que la app abre sin internet.

---

## Optimización

| Práctica | Dónde |
|---|---|
| Caché local y cola offline | `stores/reportStore.ts`, AsyncStorage |
| **Debounce de 400 ms + cancelación** de la solicitud anterior (`AbortController`) | `useSearch.ts` |
| **Tiempo límite** (10 s; 30 s para fotos) y **reintentos** con espera creciente | `services/httpClient.ts` |
| **Interceptor central**: cabeceras, token de sesión, renovación y **medición de latencia** (`[HTTP] 200 /rest/v1/reports 250 ms`) | `services/httpClient.ts` |
| **Paginación** de 20 en 20 (`onEndReached`) | `reportStore.ts`, `ReportApiService.ts` |
| **Compresión de imágenes** (1280 px, 70 %) | `PeripheralsService.ts` |
| Caché de direcciones y límite de 1 solicitud por segundo | `EnrichmentService.ts` |
| Rendimiento percibido: *skeleton* de carga y actualización arrastrando | `ReportCard.tsx`, `index.tsx` |

La latencia y los reintentos se pueden ver en los registros de la terminal de Expo y en el panel **Network** de React Native DevTools (tecla `j`).

---

## Diseño de interfaz y UX

**Principios de UI**
- **Jerarquía visual:** título destacado, luego estado y prioridad, luego metadatos; una sola acción principal por pantalla.
- **Balance:** tarjetas con miniatura y texto, espaciado uniforme y pocos elementos por fila.
- **Contraste:** todos los textos superan 4,5:1 y los bordes de los campos 3:1; el estado se distingue por color, icono y texto.
- **Ritmo:** espaciados, radios y tipografía centralizados en `theme/theme.ts`.
- **Proporción:** áreas táctiles de al menos 44 a 48 dp, pensadas para usar con una mano.

**Componentes:** pestañas, menú lateral, botón de retroceso, listas con miniatura, formularios con validación por campo, botones primarios, secundarios y destructivos, botón flotante, avisos, confirmación antes de eliminar y actualización arrastrando.

**UX:** retroalimentación inmediata (avisos y vibración), confirmación antes de eliminar, estados vacíos con acciones ("Crear primer reporte", "Reintentar", "Limpiar filtros"), prevención de envíos duplicados (botón deshabilitado mientras se procesa) y mensajes de error claros.

---

## Accesibilidad

Referencia: WCAG 2.1, nivel AA.

- **Lector de pantalla** (VoiceOver en iPhone, TalkBack en Android): roles, etiquetas y estados en botones, filtros, campos y tarjetas. Cada tarjeta se lee como **un solo elemento** ("Título. Estado: Pendiente. Categoría. Prioridad. Fecha").
- **Avisos y errores anunciados** al lector de pantalla con `AccessibilityInfo.announceForAccessibility`, porque los avisos flotantes no siempre se leen. Los errores del formulario se anuncian al guardar.
- Los requisitos de contraseña se anuncian como "cumplido" o "pendiente"; los iconos decorativos se ocultan al lector.
- **Contraste verificado automáticamente** (ver Pruebas).
- **Texto agrandado:** los contenedores usan alturas mínimas, y el crecimiento del texto está acotado para no romper el diseño.
- **Teclado externo:** soporte limitado propio de React Native; ver Limitaciones.

---

## Pruebas

**96 pruebas automatizadas** con Jest, en 7 archivos (`src/__tests__/`):

| Archivo | Qué verifica |
|---|---|
| `permissions.test.ts` | Reglas de negocio: todas las combinaciones de rol, acción y estado |
| `password.test.ts` | Requisitos de contraseña |
| `reportSchema.test.ts` | Validación del formulario, incluida la categoría "Otros" |
| `reportStore.test.ts` | Cola sin conexión: qué se encola, envío, reintentos, rechazos, fotos y sincronización simultánea |
| `contrast.test.ts` | Contraste WCAG de colores y estados (accesibilidad automatizada) |
| `components.test.tsx` | Accesibilidad de botones, etiquetas de estado, tarjetas y skeleton |
| `reportModel.test.ts` | Textos de categorías y clima |

```
npm test
```

**Pruebas manuales:** accesibilidad con lector de pantalla, texto grande y usabilidad. Resultados en [Evidencias](#evidencias).

---

## Instalación y ejecución

**Requisitos:** Node.js 22.13 o superior, una cuenta gratuita de [Supabase](https://supabase.com) y, para ver la app, un teléfono con **Expo Go** compatible con SDK 58 o un emulador de Android.

**1. Instalar**
```
npm install
```
El archivo `.npmrc` (`legacy-peer-deps=true`) resuelve un conflicto de versiones entre dependencias de Expo.

**2. Crear el proyecto en Supabase**
1. Crear un proyecto (organización personal, plan gratuito).
2. En **SQL Editor > New query**, pegar **todo** `supabase/setup.sql` y ejecutarlo. Al final devuelve una tabla de comprobación con **15 filas**.
3. En **Authentication**, dentro del proveedor **Email**, desactivar **Confirm email** (solo para la demostración; en producción debe ir activada).

**3. Variables de entorno.** Copiar `.env.example` como `.env` y completar:
```
EXPO_PUBLIC_SUPABASE_URL=https://TU-CODIGO.supabase.co
EXPO_PUBLIC_SUPABASE_KEY=tu_clave_publica
```
La URL y la clave están en *Project Settings > API Keys* (y el código de la URL aparece en la dirección del panel). Usar solo la clave **publishable** o **anon**.

**4. Ejecutar**
```
npx expo start --clear
```
Escanear el código QR con Expo Go, o presionar `a` con un emulador de Android abierto. Después de cambiar el `.env`, reiniciar con `--clear`.

**5. Crear las cuentas.** Registrarse desde la app (siempre desde la app, nunca desde el panel de Supabase, porque la contraseña se cifra en el teléfono). Para convertir una cuenta en **municipio**, en el SQL Editor:
```sql
update profiles set role = 'municipio'
where id = (select id from auth.users where email = 'correo@ejemplo.cl');
```
Cerrar sesión y volver a entrar para que cargue el rol.

---

## Cuentas de demostración

| Rol | Correo | Contraseña |
|---|---|---|
| Vecino | sandraretamal@gmail.com | Asd123@@ |
| Municipio | silviacarrasco@municipio.cl | Asd123@@ |

Son cuentas de prueba creadas para esta evaluación. El proyecto de Supabase se mantiene activo.

---

## Comparativa de frameworks

| Criterio | React Native + Expo | Ionic + Capacitor | Flutter | Nativo (Kotlin / Swift) |
|---|---|---|---|---|
| Lenguaje | TypeScript y React | TypeScript, HTML y CSS | Dart | Kotlin / Swift |
| Renderizado | Componentes nativos (Fabric) | WebView | Motor propio (Impeller / Skia) | Nativo |
| Rendimiento gráfico | Alto | Suficiente en formularios y listas | Muy alto y uniforme | Máximo |
| Acceso a periféricos | Módulos de Expo y nativos | Plugins de Capacitor | Plugins y *platform channels* | Total |
| Curva de aprendizaje | Media; baja con React | Baja para perfil web | Media; exige Dart | Alta; dos lenguajes |
| Comunidad | Amplia (Meta y Expo) | Menor | Amplia (Google) | La mayor |
| Plataformas | Android, iOS y Web | Android, iOS y Web | Android, iOS, Web y escritorio | Una por código |
| Fortaleza | Apariencia nativa y ecosistema React | Reutiliza código web | Control visual total | Rendimiento y acceso completo |
| Debilidad | Actualizaciones nativas y dependencias | Límites del WebView | Ecosistema Dart más acotado | Dos bases de código |

**Justificación.** GeoReporte necesita cámara, GPS y trabajar sin conexión, con listas con fotos que deben sentirse fluidas. React Native ofrece una interfaz nativa y acceso sencillo a esos periféricos con Expo, y una única base de código en TypeScript. Ionic habría sido adecuado si el equipo viniera del desarrollo web o se priorizara una PWA, y Flutter si se necesitaran gráficos muy personalizados. El desarrollo nativo solo se justificaría con integraciones muy profundas con el sistema y dos equipos disponibles.

---


## Evidencias


**Ejecución en dispositivo y emulador**
-Captura en iPhone (Expo Go):
[**Registro:**<img width="739" height="1600" alt="registro" src="https://github.com/user-attachments/assets/ef41ed6a-153a-4838-9f0d-4bacd21198bc" /> 
---
**Inicio sesión:** <img width="739" height="1600" alt="iniciosesion" src="https://github.com/user-attachments/assets/6739cfc0-d287-4dd9-964f-c3e3fff28ccf" />
---
**Lista:**<img width="739" height="1600" alt="home" src="https://github.com/user-attachments/assets/8064b25a-1a27-4cd7-8f03-f7da7cc08a13" /> 
---
**Menú**<img width="739" height="1600" alt="menú" src="https://github.com/user-attachments/assets/948d07be-1d2f-407e-b98b-41da8cb8c2ae" />
---
**Nuevo reporte:**<img width="739" height="1600" alt="nuevo_reporte" src="https://github.com/user-attachments/assets/1f97fb72-9749-4769-b834-70e1de3e60ec" /> 
---
**Permisos:** <img width="739" height="1600" alt="permiso_cam" src="https://github.com/user-attachments/assets/a62d3990-f5e5-446a-af61-5e6c3b59f85e" />
<img width="739" height="1600" alt="permiso_ubicacion" src="https://github.com/user-attachments/assets/ea640916-bbbb-45cd-80fb-5f3f917b05d8" /> <img width="739" height="1600" alt="reporte_por_guardar" src="https://github.com/user-attachments/assets/263e62b3-769c-49fa-a311-65a5d981ae89" />
<img width="739" height="1600" alt="reporte_guardado" src="https://github.com/user-attachments/assets/0643aac0-6c1b-4919-8095-49b8e13dff51" /> **Editar reporte:**<img width="739" height="1600" alt="edit" src="https://github.com/user-attachments/assets/46d6071a-68bb-4a1c-986f-dd11c7216ac7" />
<img width="739" height="1600" alt="edit1_cambio_de_foto" src="https://github.com/user-attachments/assets/d8dcb49b-1f05-42b5-a4f1-b5b0f8c2e158" />
<img width="591" height="1280" alt="edit2" src="https://github.com/user-attachments/assets/dac6a614-ebb7-457a-b26d-5fed930e4969" /> **Eliminar reporte:**<img width="739" height="1600" alt="eliminar" src="https://github.com/user-attachments/assets/274e3ccb-28df-4e7d-b33a-17ccef146989" /><img width="739" height="1600" alt="eliminado" src="https://github.com/user-attachments/assets/87294abf-a5a3-4353-b14c-469122a8914d" />   **EXTRA: Menú sin conexión :**<img width="739" height="1600" alt="menú_sin_conexion" src="https://github.com/user-attachments/assets/b906656d-26df-4eb1-885d-3910969cdf3e" /><img width="739" height="1600" alt="menu_con_conexion_retomada" src="https://github.com/user-attachments/assets/7192dff4-2532-4c9e-9797-0032053a717c" />
] 


- Captura en emulador Android con Rol Municipal: [
---
**Lista de reportes (Inicio):** <img width="478" height="869" alt="emul_lista" src="https://github.com/user-attachments/assets/efea681f-86b4-4ee9-9697-1c09ad1c230f" />
---
**Menú:**  <img width="481" height="875" alt="emul_iniciosesion" src="https://github.com/user-attachments/assets/031cb530-43ff-4d3c-af69-ffadb1ee3af1" />
---
**Actualización de estado** <img width="477" height="869" alt="emul_edit_estado" src="https://github.com/user-attachments/assets/acc77a1e-e0dc-4acd-bc58-11a44d497d5b" />
---
**Detalle reporte:** <img width="467" height="867" alt="emul_detalle_reporte" src="https://github.com/user-attachments/assets/24f26bb7-7b47-4801-8eed-bd38f015e5b9" /> 
---
**Lista actualizada:** <img width="478" height="874" alt="emul_lista_actualizada" src="https://github.com/user-attachments/assets/73783bfc-5cce-4e22-8d01-cd28f466c1b9" /> 
---
**Eliminación de un reporte (Sólo se pueden eliminar los reportes con estado "Resuelto"** <img width="461" height="871" alt="emul_eliminar" src="https://github.com/user-attachments/assets/c8ba102a-0bec-4d75-b117-043188d88c6e" />) 
---
**Filtros:** <img width="488" height="878" alt="emul_filtro por categoria" src="https://github.com/user-attachments/assets/465217dd-5d3d-4a58-9a5f-ac9ca8f66a03" />
<img width="478" height="873" alt="emul_filtro_pendiente" src="https://github.com/user-attachments/assets/3fdaac42-664e-4bbe-a5ac-d69a12562789" />] 
---
- Captura del modo sin conexión: reporte "Pendiente de envío" y luego sincronizado.[<img width="739" height="1600" alt="reporte_creado_sin_conexion" src="https://github.com/user-attachments/assets/5f77edcd-c13f-4968-b95f-fbb1f20e27d2" /> ]
---
- Captura del panel Network (tecla `j`) con la latencia y los reintentos. [<img width="1406" height="525" alt="j2" src="https://github.com/user-attachments/assets/7cb9569b-9b30-4dca-8081-43efed04a826" />]
---
- Captura de `npm test`: **96 pruebas aprobadas**.[<img width="542" height="342" alt="test" src="https://github.com/user-attachments/assets/4e1541d8-fe31-4776-a78e-17a630cb546c" />] 
---
**Accesibilidad**

| Prueba | Plataforma |
|---|---|
| Recorrido completo con lector de pantalla | iPhone (VoiceOver), con Expo Go | 
| Recorrido completo con lector de pantalla | Android (TalkBack), emulador | 
| Texto al tamaño máximo | iPhone y Android |
| Escáner de Accesibilidad de Google | Android |

**Registro de auditoría para la usabilidad**

| N.º | Hallazgo | Criterio WCAG | Corrección | Estado |
|---|---|---|---|---|
| 1 | Borde de los campos con contraste 1,5:1 | 1.4.11 | Color `#7B8794` (3,7:1) | Corregido |
| 2 | Estado deshabilitado no se anunciaba | 4.1.2 | `accessibilityState` | Corregido |
| 3 | Tarjeta se leía en fragmentos sueltos | 1.3.1 | Un solo elemento accesible | Corregido |
| 4 | Avisos flotantes no se leían | 4.1.3 | `notify()` con anuncio al lector | Corregido |
| 5 | Campos del registro sin indicación de qué escribir | 3.3.2 | Etiquetas específicas ("Correo electrónico") y pistas de uso | Corregido |
| 6 | Pantalla de la cámara: "Take Picture" y "Use Photo" no se leen completos | — | Es una pantalla del sistema operativo, fuera del control de la app. Al volver se anuncia "Foto agregada al reporte" | Mitigado |
| 7 | Botón del menú lateral leído en inglés | 3.1.1, 4.1.2 | Botón propio "Abrir menú de filtros y opciones" | Corregido |
| 8 | Menú lateral sin botón explícito para cerrarlo | 2.5.1 | Botón "Cerrar menú y volver a los reportes" | Corregido |
| 9 | Botones de categoría y prioridad del formulario sin contexto | 2.4.6, 4.1.2 | Se leen como "Categoría: Bache" y "Prioridad: Alta" | Corregido |
| 10 | Cierre de sesión sin confirmación | 4.1.3 | Aviso "Sesión cerrada con éxito" de 3 segundos, visible y anunciado | Corregido |

**Pruebas de usabilidad** (3 a 5 personas, sin conocer la app)

| Tarea | Persona 1 | Persona 2 |
|---|---|---|
| Registrarse | 5 | 5 |
| Crear un reporte con foto | 5 | 5 | 
| Encontrar los reportes de una categoría | 5 | 5 | 
| Ver el estado de su reporte | 5 | 5 | 
| (Municipio) Marcar "No corresponde" | 5 | 5 | 

Valoración de 1 a 5: facilidad de uso

---
