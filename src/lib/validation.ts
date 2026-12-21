import { z } from "zod";

const emptyToUndefined = (value: unknown) =>
  value === "" || value === null || value === undefined ? undefined : value;

export const optionalString = z.preprocess(emptyToUndefined, z.string().trim().optional());
export const optionalEmail = z.preprocess(
  emptyToUndefined,
  z.string().trim().email("Ingresa un correo válido").optional(),
);
export const optionalUuid = z.preprocess(emptyToUndefined, z.string().uuid("Selecciona un registro válido").optional());
export const optionalInt = z.preprocess(emptyToUndefined, z.coerce.number().int().optional());
export const optionalNumber = z.preprocess(emptyToUndefined, z.coerce.number().min(0).optional());

export const loginSchema = z.object({
  email: z.string().trim().email("Ingresa un correo válido"),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres"),
});

const tipoDocumentoCliente = z.enum(["DNI", "RUC", "CE", "PASAPORTE"]);
const tipoDocumentoPersonal = z.enum(["DNI", "CE", "PTP"]);
export const rolUsuario = z.enum(["ADMINISTRADOR", "JEFE_TALLER", "ASESOR", "ALMACENERO", "TECNICO"]);
export type RolUsuario = z.infer<typeof rolUsuario>;

export const clienteSchema = z
  .object({
    tipoDocumento: tipoDocumentoCliente,
    numeroDocumento: z.string().trim().min(1, "El número de documento es obligatorio").max(20),
    nombreRazonSocial: z.string().trim().min(3, "Ingresa el nombre o razón social").max(200),
    telefono: z.string().trim().min(6, "Ingresa un teléfono válido").max(25),
    email: optionalEmail,
    direccion: z.preprocess(emptyToUndefined, z.string().trim().max(250).optional()),
    aseguradoraConvenio: z.preprocess(emptyToUndefined, z.string().trim().max(100).optional()),
  })
  .superRefine((data, ctx) => {
    if (data.tipoDocumento === "DNI" && !/^\d{8}$/.test(data.numeroDocumento)) {
      ctx.addIssue({
        code: "custom",
        path: ["numeroDocumento"],
        message: "El DNI debe tener 8 dígitos",
      });
    }
    if (data.tipoDocumento === "RUC" && !/^\d{11}$/.test(data.numeroDocumento)) {
      ctx.addIssue({
        code: "custom",
        path: ["numeroDocumento"],
        message: "El RUC debe tener 11 dígitos",
      });
    }
  });

export const vehiculoSchema = z.object({
  clienteId: z.string().uuid(),
  placa: z
    .string()
    .trim()
    .min(5, "Ingresa la placa")
    .max(10)
    .transform((value) => value.toUpperCase()),
  marca: z.string().trim().min(2, "Ingresa la marca").max(50),
  modelo: z.string().trim().min(1, "Ingresa el modelo").max(50),
  anioFabricacion: z.coerce.number().int().min(1950).max(2100),
  color: z.string().trim().min(2, "Ingresa el color").max(40),
  vinChasis: z.preprocess(emptyToUndefined, z.string().trim().max(30).optional()),
  kilometrajeActual: optionalNumber,
});

export const clienteConVehiculoSchema = clienteSchema.and(
  z.object({
    placa: z.string().trim().optional(),
    marca: z.string().trim().optional(),
    modelo: z.string().trim().optional(),
    anioFabricacion: optionalInt,
    color: z.string().trim().optional(),
    kilometrajeActual: optionalNumber,
  }),
);

export const servicioSchema = z.object({
  codigo: optionalString,
  nombre: z.string().trim().min(3, "Ingresa el nombre del servicio").max(150),
  especialidad: z.string().trim().min(3, "Selecciona una especialidad").max(80),
  descripcion: z.preprocess(emptyToUndefined, z.string().trim().max(300).optional()),
  precioBase: z.coerce.number().positive("El precio debe ser mayor a cero"),
  tiempoEstimadoHoras: optionalNumber,
  personalDefaultId: optionalUuid,
});

export const proveedorSchema = z.object({
  ruc: z.string().trim().regex(/^\d{11}$/, "El RUC debe tener 11 dígitos"),
  razonSocial: z.string().trim().min(3, "Ingresa la razón social").max(200),
  contactoNombre: z.preprocess(emptyToUndefined, z.string().trim().max(120).optional()),
  telefono: z.string().trim().min(6, "Ingresa un teléfono válido").max(25),
  email: optionalEmail,
  categoriaSuministro: z.string().trim().min(3, "Ingresa la categoría").max(80),
  diasCredito: z.coerce.number().int().min(0).max(365).default(0),
});

const tipoItem = z.enum(["MATERIAL", "REPUESTO", "HERRAMIENTA"]);
const clasificacionItem = z.enum(["ORIGINAL", "ALTERNATIVO", "SEGUNDO_USO"]);
const abastecimientoItem = z.enum(["EN_STOCK", "A_PEDIDO", "AMBOS"]);

export const itemSchema = z.object({
  codigoSku: z
    .string()
    .trim()
    .min(3, "Ingresa el código")
    .max(30)
    .transform((value) => value.toUpperCase()),
  descripcion: z.string().trim().min(3, "Ingresa la descripción").max(200),
  marca: z.string().trim().min(2, "Ingresa la marca").max(60),
  tipo: tipoItem,
  clasificacion: clasificacionItem,
  abastecimiento: abastecimientoItem,
  proveedorId: z.string().uuid("Selecciona un proveedor"),
  unidadMedida: z.string().trim().min(1).max(20),
  stockActual: z.coerce.number().int().min(0),
  stockMinimo: z.coerce.number().int().min(0),
  precioCosto: z.coerce.number().min(0),
  margenGananciaPorc: z.coerce.number().min(0).max(500),
  precioVenta: optionalNumber,
});

export const movimientoSchema = z.object({
  itemId: z.string().uuid(),
  tipo: z.enum(["ENTRADA", "SALIDA_CONSUMO", "DEVOLUCION", "AJUSTE"]),
  cantidad: z.coerce.number().int().positive("La cantidad debe ser mayor a cero"),
  referencia: z.preprocess(emptyToUndefined, z.string().trim().max(40).optional()),
  observacion: z.preprocess(emptyToUndefined, z.string().trim().max(200).optional()),
});

export const personalSchema = z.object({
  tipoDocumento: tipoDocumentoPersonal.default("DNI"),
  numeroDocumento: z.string().trim().min(8, "Ingresa el número de documento").max(15),
  nombres: z.string().trim().min(2, "Ingresa los nombres").max(100),
  apellidos: z.string().trim().min(2, "Ingresa los apellidos").max(100),
  cargo: z.string().trim().min(3, "Ingresa el cargo o especialidad").max(80),
  telefono: z.string().trim().min(6, "Ingresa un teléfono válido").max(25),
  fechaNacimiento: z.coerce.date({ message: "Ingresa la fecha de nacimiento" }),
  direccion: z.preprocess(emptyToUndefined, z.string().trim().max(250).optional()),
  modalidadPago: z.enum(["PLANILLA", "DESTAJO", "MIXTO"]),
  activo: z.preprocess((value) => value === "on" || value === "true" || value === true, z.boolean()),
});

export const asistenciaSchema = z.object({
  personalId: z.string().uuid(),
  estado: z.enum(["SIN_REGISTRAR", "PRESENTE", "AUSENTE", "PERMISO"]),
  fecha: z.coerce.date().optional(),
  observacion: z.preprocess(emptyToUndefined, z.string().trim().max(200).optional()),
});

export const estadoOrden = z.enum(["EN_PROCESO", "EN_ESPERA", "FINALIZADA", "ENTREGADA", "ANULADA"]);
export type EstadoOrden = z.infer<typeof estadoOrden>;
export const estadoCotizacion = z.enum(["BORRADOR", "AUTORIZADA", "RECHAZADA", "CONVERTIDA_A_OT"]);

export const ordenPayloadSchema = z
  .object({
    clienteId: z.string().uuid("Selecciona un cliente"),
    vehiculoId: z.string().uuid("Selecciona un vehículo"),
    bahiaId: z.preprocess(emptyToUndefined, z.coerce.number().int().positive().optional()),
    fechaIngreso: z.coerce.date(),
    fechaEntregaEstimada: z.coerce.date(),
    montoAdelanto: z.coerce.number().min(0).default(0),
    observaciones: optionalString,
    servicios: z
      .array(
        z.object({
          servicioId: z.string().uuid(),
          personalId: z.string().uuid(),
          cantidad: z.coerce.number().int().positive(),
          precioUnitario: z.coerce.number().min(0),
          montoDestajo: z.coerce.number().min(0),
        }),
      )
      .default([]),
    items: z
      .array(
        z.object({
          itemId: z.string().uuid(),
          cantidad: z.coerce.number().int().positive(),
          precioUnitario: z.coerce.number().min(0),
        }),
      )
      .default([]),
  })
  .refine((data) => data.servicios.length + data.items.length > 0, {
    message: "Agrega al menos un servicio o repuesto",
    path: ["lineas"],
  });

export const cotizacionPayloadSchema = z
  .object({
    clienteId: z.string().uuid("Selecciona un cliente"),
    vehiculoId: z.string().uuid("Selecciona un vehículo"),
    fechaVigencia: z.coerce.date(),
    estado: z.enum(["BORRADOR", "AUTORIZADA"]).default("BORRADOR"),
    notas: optionalString,
    servicios: z
      .array(
        z.object({
          servicioId: z.string().uuid(),
          cantidad: z.coerce.number().int().positive(),
          precioUnitario: z.coerce.number().min(0),
        }),
      )
      .default([]),
    items: z
      .array(
        z.object({
          itemId: z.string().uuid(),
          cantidad: z.coerce.number().int().positive(),
          precioUnitario: z.coerce.number().min(0),
        }),
      )
      .default([]),
  })
  .refine((data) => data.servicios.length + data.items.length > 0, {
    message: "Agrega al menos un servicio o repuesto",
    path: ["lineas"],
  });

export const gastoSchema = z.object({
  fecha: z.coerce.date(),
  concepto: z.string().trim().min(3, "Ingresa el concepto").max(250),
  categoria: z.enum([
    "PAGO_PERSONAL_DESTAJO",
    "PLANILLA",
    "COMPRA_REPUESTOS",
    "SERVICIOS_BASICOS",
    "ALQUILER",
    "HERRAMIENTAS",
    "TRANSPORTE",
    "MANTENIMIENTO",
    "OTROS",
  ]),
  tipo: z.enum(["FIJO", "VARIABLE"]),
  monto: z.coerce.number().positive("El monto debe ser mayor a cero"),
  medioPago: z.enum(["TRANSFERENCIA_BANCARIA", "EFECTIVO", "YAPE_PLIN", "TARJETA_DEBITO_CREDITO"]),
  estado: z.enum(["PAGADO", "PENDIENTE"]).default("PAGADO"),
  personalId: optionalUuid,
  ordenId: optionalUuid,
  observaciones: z.preprocess(emptyToUndefined, z.string().trim().max(300).optional()),
});

export const pagoDestajoSchema = z.object({
  personalId: z.string().uuid("Selecciona un técnico"),
  medioPago: z.enum(["TRANSFERENCIA_BANCARIA", "EFECTIVO", "YAPE_PLIN", "TARJETA_DEBITO_CREDITO"]),
});

export const usuarioSchema = z.object({
  nombreCompleto: z.string().trim().min(3, "Ingresa el nombre completo").max(150),
  email: z.string().trim().email("Ingresa un correo válido").max(120),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres"),
  rol: rolUsuario,
  telefono: z.preprocess(emptyToUndefined, z.string().trim().max(25).optional()),
  activo: z.preprocess((value) => value === "on" || value === "true" || value === true, z.boolean()),
});

export const usuarioUpdateSchema = usuarioSchema
  .omit({ password: true })
  .extend({ password: z.preprocess(emptyToUndefined, z.string().min(8).optional()) });

export const empresaSchema = z.object({
  razonSocial: z.string().trim().min(3, "Ingresa el nombre comercial").max(200),
  ruc: z.string().trim().regex(/^\d{11}$/, "El RUC debe tener 11 dígitos"),
  telefono: z.string().trim().min(6, "Ingresa un teléfono válido").max(25),
  email: optionalEmail,
  direccion: z.string().trim().min(3, "Ingresa la dirección").max(250),
  logoUrl: z.preprocess(emptyToUndefined, z.string().trim().max(255).optional()),
  igvPorcentaje: z.coerce.number().min(0).max(50),
});

export const cuentaSchema = z.object({
  banco: z.string().trim().min(2, "Ingresa el banco").max(80),
  titular: z.string().trim().min(3, "Ingresa el titular").max(150),
  numeroCuenta: z.string().trim().min(6, "Ingresa el número de cuenta").max(30),
  cci: z.preprocess(emptyToUndefined, z.string().trim().max(30).optional()),
  moneda: z.enum(["PEN", "USD"]).default("PEN"),
});

export const updateOrdenEstadoSchema = z.object({
  ordenId: z.string().uuid(),
  estado: estadoOrden,
});

export const ordenServicioSchema = z.object({
  ordenId: z.string().uuid(),
  servicioId: z.string().uuid("Selecciona un servicio"),
  personalId: z.string().uuid("Selecciona un técnico"),
  cantidad: z.coerce.number().int().positive(),
  precioUnitario: z.coerce.number().min(0),
  montoDestajo: z.coerce.number().min(0),
});

export const ordenItemSchema = z.object({
  ordenId: z.string().uuid(),
  itemId: z.string().uuid("Selecciona un material"),
  cantidad: z.coerce.number().int().positive(),
  precioUnitario: z.coerce.number().min(0),
});

export const adelantoSchema = z.object({
  ordenId: z.string().uuid(),
  montoAdelanto: z.coerce.number().min(0),
});

export const idSchema = z.string().uuid("Identificador inválido");

export function zodErrors(error: z.ZodError) {
  const result: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.length ? issue.path.join(".") : "_form";
    result[key] = [...(result[key] ?? []), issue.message];
  }
  return result;
}
