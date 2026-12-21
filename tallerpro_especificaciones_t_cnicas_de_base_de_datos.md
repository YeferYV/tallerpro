# TallerPro Precision Ops — Especificaciones Técnicas de Base de Datos
**Versión:** 1.0  
**Motor de la aplicación:** SQLite
**Nota:** Los tipos de este diccionario son lógicos; el mapeo ejecutable para SQLite está en [prisma/schema.prisma](./prisma/schema.prisma).
**Moneda base:** Soles (PEN - S/) | **Régimen tributario:** Perú (IGV 18%)  

---

## 1. Diagrama Entidad-Relación Conceptual (ERD)

```
[CLIENTES] 1 ──── N [VEHÍCULOS] 1 ──── N [ORDENES_TRABAJO] 1 ──── N [ORDEN_DETALLE_SERVICIOS]
                                                │                              │
                                                ├──── N [ORDEN_DETALLE_ITEMS]  │
                                                │                              │
[COTIZACIONES] 1 ───────────────────────────────┘                              │
                                                                               │
[PROVEEDORES] 1 ──── N [REPUESTOS_SUMINISTROS] 1 ──── N [ORDEN_DETALLE_ITEMS] │
                                                                               │
[PERSONAL] 1 ──────────────────────────────────────────────────────────────────┘
    │
    ├──── N [ASISTENCIA_LOG]
    └──── N [LIQUIDACION_DESTAJOS] 1 ──── 1 [GASTOS_SALIDAS]
```

---

## 2. Diccionario de Datos por Entidades

### 2.1. Tabla: `usuarios` (Autenticación y Accesos)
Gestiona las credenciales de inicio de sesión y roles administrativos y de planta.

| Columna | Tipo de Dato | Nulo | Descripción / Regla |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` / `BIGINT AUTO_INCREMENT` | PK | Identificador único |
| `nombre_completo` | `VARCHAR(150)` | NO | Nombre del usuario (ej. "David Miller") |
| `email` | `VARCHAR(120)` | NO | Correo electrónico corporativo (Único) |
| `password_hash` | `VARCHAR(255)` | NO | Hash seguro (Argon2id o bcrypt) |
| `rol` | `ENUM('ADMINISTRADOR', 'JEFE_TALLER', 'ASESOR', 'ALMACENERO', 'TECNICO')` | NO | Nivel de permisos en el sistema |
| `activo` | `BOOLEAN` | NO | Estado del usuario (Default: `TRUE`) |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | NO | Fecha de creación |
| `updated_at` | `TIMESTAMP WITH TIME ZONE` | NO | Fecha de última actualización |

---

### 2.2. Tabla: `clientes` (Personas Naturales y Empresas)
| Columna | Tipo de Dato | Nulo | Descripción / Regla |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` / `BIGINT AUTO_INCREMENT` | PK | Identificador único de cliente |
| `tipo_documento` | `ENUM('DNI', 'RUC', 'CE', 'PASAPORTE')` | NO | Tipo de documento tributario/identidad |
| `numero_documento`| `VARCHAR(20)` | NO | DNI (8 dígitos), RUC (11 dígitos). Índice único. |
| `nombre_razon_social` | `VARCHAR(200)` | NO | Nombre de persona o Razón Social |
| `telefono` | `VARCHAR(25)` | NO | Teléfono principal o WhatsApp de contacto |
| `email` | `VARCHAR(120)` | SÍ | Correo para envío de proformas y facturas |
| `direccion` | `VARCHAR(250)` | SÍ | Dirección fiscal o particular |
| `aseguradora_convenio` | `VARCHAR(100)` | SÍ | Pacífico, Rímac, La Positiva, o Particular |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | NO | Fecha de registro |

---

### 2.3. Tabla: `vehiculos` (Parque Automotor Registrado)
| Columna | Tipo de Dato | Nulo | Descripción / Regla |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` / `BIGINT AUTO_INCREMENT` | PK | Identificador único del vehículo |
| `cliente_id` | `UUID` / `BIGINT` | NO | FK → `clientes(id)` |
| `placa` | `VARCHAR(10)` | NO | Matrícula vehicular en mayúsculas (ej. `ABC-123`). Único. |
| `marca` | `VARCHAR(50)` | NO | Ej. Toyota, Hyundai, Kia, Nissan |
| `modelo` | `VARCHAR(50)` | NO | Ej. Hilux 4x4, Tucson, Sportage, Sentra |
| `anio_fabricacion`| `SMALLINT` | NO | Año (ej. 2022) |
| `color` | `VARCHAR(40)` | NO | Ej. Blanco perlado, Gris grafito, Rojo rubí |
| `vin_chasis` | `VARCHAR(30)` | SÍ | Número de serie / VIN |
| `kilometraje_actual` | `INT` | SÍ | Registro del último odómetro |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | NO | Fecha de ingreso |

---

### 2.4. Tabla: `bahias_trabajo` (Infraestructura de Planta)
| Columna | Tipo de Dato | Nulo | Descripción / Regla |
| :--- | :--- | :--- | :--- |
| `id` | `SMALLINT AUTO_INCREMENT` | PK | Identificador de bahía |
| `codigo` | `VARCHAR(10)` | NO | B1, B2, B3, B4, B5 |
| `nombre` | `VARCHAR(100)` | NO | "Elevador 1 - Planchado", "Cabina Horno A - Pintura", etc. |
| `especialidad` | `VARCHAR(80)` | NO | Planchado, Pintura, Desmontaje, Alineación, Detailing |
| `estado` | `ENUM('DISPONIBLE', 'OCUPADA', 'EN_MANTENIMIENTO')` | NO | Estado físico operativo |

---

### 2.5. Tabla: `cotizaciones` (Presupuestos Previos)
| Columna | Tipo de Dato | Nulo | Descripción / Regla |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` / `BIGINT AUTO_INCREMENT` | PK | Identificador de cotización |
| `codigo` | `VARCHAR(20)` | NO | Correlativo único (ej. `COT-2024-0142`) |
| `cliente_id` | `UUID` / `BIGINT` | NO | FK → `clientes(id)` |
| `vehiculo_id` | `UUID` / `BIGINT` | NO | FK → `vehiculos(id)` |
| `fecha_emision` | `TIMESTAMP WITH TIME ZONE` | NO | Fecha/hora de generación |
| `fecha_vigencia`| `DATE` | NO | Fecha de vencimiento de precios |
| `subtotal` | `DECIMAL(12,2)` | NO | Monto antes de impuestos |
| `igv` | `DECIMAL(12,2)` | NO | 18% del subtotal |
| `total` | `DECIMAL(12,2)` | NO | Subtotal + IGV |
| `estado` | `ENUM('BORRADOR', 'AUTORIZADA', 'RECHAZADA', 'CONVERTIDA_A_OT')` | NO | Estado de negociación |

---

### 2.6. Tabla: `ordenes_trabajo` (OTs Activas e Históricas)
| Columna | Tipo de Dato | Nulo | Descripción / Regla |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` / `BIGINT AUTO_INCREMENT` | PK | Identificador de orden |
| `numero_ot` | `VARCHAR(20)` | NO | Correlativo de orden (ej. `OT-2024-0095`, `OT-1048`) |
| `cotizacion_id` | `UUID` / `BIGINT` | SÍ | FK opcional → `cotizaciones(id)` |
| `cliente_id` | `UUID` / `BIGINT` | NO | FK → `clientes(id)` |
| `vehiculo_id` | `UUID` / `BIGINT` | NO | FK → `vehiculos(id)` |
| `bahia_id` | `SMALLINT` | SÍ | FK → `bahias_trabajo(id)` |
| `fecha_ingreso` | `TIMESTAMP WITH TIME ZONE` | NO | Fecha real de ingreso al taller |
| `fecha_entrega_estimada`| `TIMESTAMP WITH TIME ZONE` | NO | Compromiso de entrega pactado |
| `fecha_entrega_real` | `TIMESTAMP WITH TIME ZONE` | SÍ | Fecha en que el vehículo sale entregado |
| `estado` | `ENUM('EN_PROCESO', 'EN_ESPERA', 'FINALIZADA', 'ENTREGADA', 'ANULADA')` | NO | Default: `'EN_PROCESO'` |
| `subtotal` | `DECIMAL(12,2)` | NO | Base imponible |
| `igv` | `DECIMAL(12,2)` | NO | 18% |
| `total` | `DECIMAL(12,2)` | NO | Total final orden |
| `monto_adelanto` | `DECIMAL(12,2)` | NO | Anticipo cobrado al ingreso |
| `saldo_pendiente`| `DECIMAL(12,2)` | NO | Saldo a cobrar contra entrega |
| `observaciones` | `TEXT` | SÍ | Notas técnicas o inventario vehicular inicial |

---

### 2.7. Tabla: `personal` (Colaboradores y Técnicos)
| Columna | Tipo de Dato | Nulo | Descripción / Regla |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` / `BIGINT AUTO_INCREMENT` | PK | Identificador del empleado |
| `tipo_documento` | `ENUM('DNI', 'CE', 'PTP')` | NO | Default: `'DNI'` |
| `numero_documento`| `VARCHAR(15)` | NO | Número de identidad (Único) |
| `nombres` | `VARCHAR(100)` | NO | Nombres |
| `apellidos` | `VARCHAR(100)` | NO | Apellidos |
| `cargo` | `VARCHAR(80)` | NO | Ej. Mecánico Principal, Maestro Pintor, Desabollador |
| `telefono` | `VARCHAR(25)` | NO | Número móvil |
| `fecha_nacimiento`| `DATE` | NO | Para alertas de cumpleaños y RRHH |
| `modalidad_pago`| `ENUM('PLANILLA', 'DESTAJO', 'MIXTO')` | NO | Modalidad de liquidación laboral |
| `activo` | `BOOLEAN` | NO | Empleado vigente (Default: `TRUE`) |

---

### 2.8. Tabla: `asistencia_personal` (Control de Asistencia Diaria)
| Columna | Tipo de Dato | Nulo | Descripción / Regla |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT AUTO_INCREMENT` | PK | Identificador de marcaje |
| `personal_id` | `UUID` / `BIGINT` | NO | FK → `personal(id)` |
| `fecha` | `DATE` | NO | Fecha de jornada laboral |
| `estado` | `ENUM('SIN_REGISTRAR', 'PRESENTE', 'AUSENTE', 'PERMISO')` | NO | Default: `'SIN_REGISTRAR'` |
| `hora_ingreso` | `TIME` | SÍ | Registro de reloj o marcación |
| `observacion` | `VARCHAR(200)` | SÍ | Motivo de permiso o tardanza |

*Constraint:* `UNIQUE(personal_id, fecha)` para evitar registros duplicados por día.

---

### 2.9. Tabla: `proveedores` (Suministros y Repuestos)
| Columna | Tipo de Dato | Nulo | Descripción / Regla |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` / `BIGINT AUTO_INCREMENT` | PK | Identificador de proveedor |
| `ruc` | `VARCHAR(11)` | NO | Registro Único de Contribuyentes (Único) |
| `razon_social` | `VARCHAR(200)` | NO | Nombre comercial / Razón social |
| `contacto_nombre`| `VARCHAR(120)` | SÍ | Ejecutivo de ventas |
| `telefono` | `VARCHAR(25)` | NO | Teléfono de pedidos |
| `email` | `VARCHAR(120)` | SÍ | Correo electrónico |
| `categoria_suministro`| `VARCHAR(80)` | NO | Pinturas, Lubricantes, Autopartes, Tornillería |
| `dias_credito` | `SMALLINT` | NO | Plazo de pago comercial (Default: 0 para contado) |

---

### 2.10. Tabla: `almacen_inventario` (Repuestos e Insumos)
| Columna | Tipo de Dato | Nulo | Descripción / Regla |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` / `BIGINT AUTO_INCREMENT` | PK | Identificador del ítem |
| `codigo_sku` | `VARCHAR(30)` | NO | SKU interno (ej. `REP-001`, `OIL-5W30`) |
| `descripcion` | `VARCHAR(200)` | NO | Ej. Filtro de Aceite Hilux, Barniz UHS 3M |
| `marca` | `VARCHAR(60)` | NO | Ej. 3M, Bosch, Motul, Sherwin-Williams |
| `proveedor_id` | `UUID` / `BIGINT` | NO | FK → `proveedores(id)` |
| `unidad_medida` | `VARCHAR(20)` | NO | UNIDAD, LITRO, GALON, KIT |
| `stock_actual` | `INT` | NO | Cantidad disponible en almacén |
| `stock_minimo` | `INT` | NO | Umbral para alerta de reposición |
| `precio_costo` | `DECIMAL(12,2)` | NO | Costo neto de adquisición |
| `margen_ganancia_porc`| `DECIMAL(5,2)` | NO | Margen configurado (ej. 30.00%) |
| `precio_venta` | `DECIMAL(12,2)` | NO | Fórmula calculada: `precio_costo * (1 + margen/100)` |

---

### 2.11. Tabla: `servicios_catalogo` (Maestro de Servicios)
| Columna | Tipo de Dato | Nulo | Descripción / Regla |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` / `BIGINT AUTO_INCREMENT` | PK | Identificador del servicio |
| `codigo` | `VARCHAR(20)` | NO | Código de catálogo (ej. `SRV-001`, `SRV-010`) |
| `nombre` | `VARCHAR(150)` | NO | Planchado parachoques, Mantenimiento preventivo, etc. |
| `especialidad` | `VARCHAR(80)` | NO | Mecánica Integral, Carrocería y Acabados, Diagnóstico |
| `precio_base` | `DECIMAL(12,2)` | NO | Precio sugerido de venta en Soles |
| `tiempo_estimado_horas`| `DECIMAL(4,2)`| SÍ | Duración promedio para planificación |
| `personal_default_id` | `UUID` / `BIGINT` | SÍ | FK → `personal(id)` (Técnico sugerido) |

---

### 2.12. Tabla: `orden_detalle_servicios` (Líneas de Servicios en OT)
| Columna | Tipo de Dato | Nulo | Descripción / Regla |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT AUTO_INCREMENT` | PK | Identificador de detalle |
| `orden_id` | `UUID` / `BIGINT` | NO | FK → `ordenes_trabajo(id)` (CASCADE DELETE) |
| `servicio_id` | `UUID` / `BIGINT` | NO | FK → `servicios_catalogo(id)` |
| `personal_id` | `UUID` / `BIGINT` | NO | FK → `personal(id)` (Técnico ejecutor) |
| `cantidad` | `INT` | NO | Cantidad de prestaciones (Default: 1) |
| `precio_unitario`| `DECIMAL(12,2)` | NO | Precio cobrado al cliente |
| `monto_destajo`| `DECIMAL(12,2)` | NO | Comisión / pago asignado al mecánico |
| `destajo_liquidado`| `BOOLEAN` | NO | `TRUE` si ya fue pagado en gastos (Default: `FALSE`) |

---

### 2.13. Tabla: `gastos_salidas` (Flujo de Caja de Egresos)
| Columna | Tipo de Dato | Nulo | Descripción / Regla |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` / `BIGINT AUTO_INCREMENT` | PK | Identificador de egreso |
| `codigo_gasto` | `VARCHAR(20)` | NO | Correlativo (ej. `GAS-2024-0089`) |
| `fecha` | `DATE` | NO | Fecha de la transacción |
| `concepto` | `VARCHAR(250)` | NO | Motivo del egreso o liquidación a personal |
| `categoria` | `ENUM('PAGO_PERSONAL_DESTAJO', 'PLANILLA', 'COMPRA_REPUESTOS', 'SERVICIOS_BASICOS', 'ALQUILER', 'HERRAMIENTAS', 'OTROS')` | NO | Clasificación financiera |
| `tipo` | `ENUM('FIJO', 'VARIABLE')` | NO | Tipo de costo operativo |
| `monto` | `DECIMAL(12,2)` | NO | Monto total egresado en Soles |
| `medio_pago` | `ENUM('TRANSFERENCIA_BANCARIA', 'EFECTIVO', 'YAPE_PLIN', 'TARJETA_DEBITO_CREDITO')` | NO | Vía de desembolso |
| `personal_id` | `UUID` / `BIGINT` | SÍ | FK opcional → `personal(id)` (Si es pago a colaborador) |
| `orden_id` | `UUID` / `BIGINT` | SÍ | FK opcional → `ordenes_trabajo(id)` (Si es gasto directo de OT) |
| `comprobante_adjunto_url`| `VARCHAR(255)`| SÍ | Foto o PDF del voucher/recibo |

---

## 3. Reglas de Integridad y Procedimientos de Negocio (Business Rules)

1. **Conversión de Cotización a Orden de Trabajo:**
   - Una cotización en estado `AUTORIZADA` genera una nueva fila en `ordenes_trabajo`.
   - Su estado pasa inmediatamente a `CONVERTIDA_A_OT` para evitar duplicidad de aperturas sobre la misma proforma.

2. **Algoritmo de Liquidación de Destajo a Técnicos:**
   - La consulta para listar órdenes con destajo pendiente de liquidación ejecuta:
     ```sql
     SELECT ot.id, ot.numero_ot, p.nombres, ods.monto_destajo
     FROM orden_detalle_servicios ods
     JOIN ordenes_trabajo ot ON ods.orden_id = ot.id
     JOIN personal p ON ods.personal_id = p.id
     WHERE ot.estado IN ('FINALIZADA', 'ENTREGADA')
       AND ods.destajo_liquidado = FALSE
       AND ods.personal_id = :personal_seleccionado;
     ```
   - Al emitirse el registro en `gastos_salidas` (con categoría `PAGO_PERSONAL_DESTAJO`), se actualiza `ods.destajo_liquidado = TRUE` dentro de una transacción atómica (`BEGIN ... COMMIT`).

3. **Cálculo Tributario Oficial (Perú):**
   - Todos los precios en cabecera de cotización y orden de trabajo deben respetar la paridad impositiva:
     $$\text{Subtotal} = \sum (\text{ítems}) - \text{descuentos}$$
     $$\text{IGV} = \text{Subtotal} \times 0.18$$
     $$\text{Total} = \text{Subtotal} + \text{IGV}$$

4. **Índices de Rendimiento Recomendados:**
   - `CREATE INDEX idx_vehiculos_placa ON vehiculos(placa);`
   - `CREATE INDEX idx_clientes_doc ON clientes(numero_documento);`
   - `CREATE INDEX idx_ordenes_estado ON ordenes_trabajo(estado);`
   - `CREATE INDEX idx_asistencia_fecha ON asistencia_personal(fecha, personal_id);`
   - `CREATE INDEX idx_gastos_fecha ON gastos_salidas(fecha);`
