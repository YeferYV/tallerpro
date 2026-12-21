import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";
import type { EstadoOrden, RolUsuario } from "../src/lib/validation";

const prisma = new PrismaClient();

const now = new Date();
const YEAR = now.getFullYear();
const DEMO_PASSWORD = "Taller2026!";

const r2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
const day = (offset: number) => {
  const date = new Date(now);
  date.setDate(date.getDate() + offset);
  date.setHours(9, 30, 0, 0);
  return date;
};
const dateOnly = (offset: number) => {
  const date = day(offset);
  date.setHours(0, 0, 0, 0);
  return date;
};
const birth = (year: number, month: number, d: number) => new Date(year, month - 1, d);

async function main() {
  console.log("→ Limpiando datos anteriores…");
  await prisma.movimientoAlmacen.deleteMany();
  await prisma.gastoSalida.deleteMany();
  await prisma.ordenDetalleItem.deleteMany();
  await prisma.ordenDetalleServicio.deleteMany();
  await prisma.ordenTrabajo.deleteMany();
  await prisma.cotizacionDetalle.deleteMany();
  await prisma.cotizacion.deleteMany();
  await prisma.asistenciaPersonal.deleteMany();
  await prisma.servicioCatalogo.deleteMany();
  await prisma.almacenInventario.deleteMany();
  await prisma.personal.deleteMany();
  await prisma.vehiculo.deleteMany();
  await prisma.cliente.deleteMany();
  await prisma.proveedor.deleteMany();
  await prisma.cuentaBancaria.deleteMany();
  await prisma.configuracionEmpresa.deleteMany();
  await prisma.usuario.deleteMany();
  await prisma.bahiaTrabajo.deleteMany();

  console.log("→ Usuarios y configuración…");
  const passwordHash = await hash(DEMO_PASSWORD, 12);
  const usuarios: { nombre: string; email: string; rol: RolUsuario; telefono?: string }[] = [
    { nombre: "David Miller", email: "admin@tallerpro.pe", rol: "ADMINISTRADOR", telefono: "+51 987 654 321" },
    { nombre: "Lucía Herrera Campos", email: "jefe@tallerpro.pe", rol: "JEFE_TALLER", telefono: "+51 986 112 233" },
    { nombre: "Diego Ramírez Soto", email: "asesor@tallerpro.pe", rol: "ASESOR", telefono: "+51 985 445 566" },
    { nombre: "Patricia León Vargas", email: "almacen@tallerpro.pe", rol: "ALMACENERO", telefono: "+51 984 778 899" },
    { nombre: "Manuel Rivas Vega", email: "tecnico@tallerpro.pe", rol: "TECNICO", telefono: "+51 983 221 100" },
  ];
  await prisma.usuario.createMany({
    data: usuarios.map((usuario) => ({
      nombreCompleto: usuario.nombre,
      email: usuario.email,
      passwordHash,
      rol: usuario.rol,
      telefono: usuario.telefono,
      activo: true,
    })),
  });

  await prisma.configuracionEmpresa.create({
    data: {
      id: 1,
      razonSocial: "TallerPro Precision Ops S.A.C.",
      ruc: "20601234567",
      telefono: "+51 999 888 777",
      email: "contacto@tallerpro.pe",
      direccion: "Av. Los Próceres 245, Santiago de Surco, Lima",
      igvPorcentaje: 18,
      moneda: "PEN",
    },
  });
  await prisma.cuentaBancaria.createMany({
    data: [
      {
        banco: "BCP",
        titular: "TallerPro Precision Ops S.A.C.",
        numeroCuenta: "193-2384910-0-15",
        cci: "00219300238491001512",
        moneda: "PEN",
      },
      {
        banco: "BBVA",
        titular: "TallerPro Precision Ops S.A.C.",
        numeroCuenta: "0011-0287-0100458921",
        cci: "01128700010045892117",
        moneda: "PEN",
      },
    ],
  });

  console.log("→ Bahías…");
  const bahias = await Promise.all(
    [
      { codigo: "B1", nombre: "Elevador 1 · Planchado", especialidad: "Planchado", estado: "OCUPADA" as const },
      { codigo: "B2", nombre: "Cabina Horno A · Pintura", especialidad: "Pintura", estado: "OCUPADA" as const },
      { codigo: "B3", nombre: "Bahía de Desmontaje", especialidad: "Desmontaje", estado: "OCUPADA" as const },
      { codigo: "B4", nombre: "Alineación y Balanceo", especialidad: "Alineación", estado: "DISPONIBLE" as const },
      { codigo: "B5", nombre: "Detailing y Entrega", especialidad: "Detailing", estado: "EN_MANTENIMIENTO" as const },
    ].map((bahia) => prisma.bahiaTrabajo.create({ data: bahia })),
  );

  console.log("→ Personal…");
  const personalData = [
    {
      tipoDocumento: "DNI" as const,
      numeroDocumento: "46892301",
      nombres: "Manuel Antonio",
      apellidos: "Rivas Vega",
      cargo: "Planchador",
      telefono: "+51 987 111 222",
      fechaNacimiento: birth(1988, 5, 14),
      direccion: "Jr. Los Olivos 421, Surco",
      modalidadPago: "DESTAJO" as const,
    },
    {
      tipoDocumento: "DNI" as const,
      numeroDocumento: "72345612",
      nombres: "Jorge Luis",
      apellidos: "Ramos Castro",
      cargo: "Pintor",
      telefono: "+51 987 333 444",
      fechaNacimiento: birth(1990, 9, 22),
      direccion: "Av. Aviación 1280, San Borja",
      modalidadPago: "MIXTO" as const,
    },
    {
      tipoDocumento: "DNI" as const,
      numeroDocumento: "45120987",
      nombres: "Raúl Fernando",
      apellidos: "Quispe Huamán",
      cargo: "Planchador",
      telefono: "+51 986 555 666",
      fechaNacimiento: birth(1985, 2, 3),
      direccion: "Calle Las Begonias 782, Surquillo",
      modalidadPago: "DESTAJO" as const,
    },
    {
      tipoDocumento: "DNI" as const,
      numeroDocumento: "43908124",
      nombres: "Pedro Miguel",
      apellidos: "Flores Benites",
      cargo: "Pintor",
      telefono: "+51 985 777 888",
      fechaNacimiento: birth(1982, 11, 30),
      direccion: "Av. Tomás Marsano 1520, Surquillo",
      modalidadPago: "DESTAJO" as const,
    },
    {
      tipoDocumento: "DNI" as const,
      numeroDocumento: "40871265",
      nombres: "Luis Enrique",
      apellidos: "Salazar Paredes",
      cargo: "Mecánico Integral",
      telefono: "+51 984 999 000",
      fechaNacimiento: birth(1987, 7, 9),
      direccion: "Jr. Monte Real 233, Santiago de Surco",
      modalidadPago: "PLANILLA" as const,
    },
    {
      tipoDocumento: "DNI" as const,
      numeroDocumento: "47210983",
      nombres: "Carlos Eduardo",
      apellidos: "Mendoza Sánchez",
      cargo: "Pulidor",
      telefono: "+51 983 121 212",
      fechaNacimiento: birth(1993, 4, 18),
      direccion: "Av. Benavides 3455, Miraflores",
      modalidadPago: "DESTAJO" as const,
    },
    {
      tipoDocumento: "DNI" as const,
      numeroDocumento: "41239876",
      nombres: "Ana Lucía",
      apellidos: "Torres Rojas",
      cargo: "Jefa de Taller",
      telefono: "+51 982 343 434",
      fechaNacimiento: birth(1986, 12, 6),
      direccion: "Calle Enrique Palacios 115, Miraflores",
      modalidadPago: "PLANILLA" as const,
    },
  ];
  const personal = await Promise.all(
    personalData.map((data) => prisma.personal.create({ data })),
  );
  const bySpecialty = (specialty: string) => {
    const normalized = specialty.toLowerCase();
    if (normalized.includes("pint")) {
      return [personal[1], personal[3]];
    }
    if (normalized.includes("pulid") || normalized.includes("detail")) return [personal[5]];
    if (normalized.includes("mec") || normalized.includes("diagn")) return [personal[4]];
    if (normalized.includes("jefe")) return [personal[6]];
    return [personal[0], personal[2]];
  };

  console.log("→ Asistencia de los últimos días…");
  for (let offset = -5; offset <= 0; offset += 1) {
    for (const [index, persona] of personal.entries()) {
      const isToday = offset === 0;
      const estado = isToday && index === 4 ? "PERMISO" : isToday && index === 5 ? "AUSENTE" : "PRESENTE";
      await prisma.asistenciaPersonal.create({
        data: {
          personalId: persona.id,
          fecha: dateOnly(offset),
          estado,
          horaIngreso: estado === "PRESENTE" ? day(offset) : null,
          observacion: estado === "PERMISO" ? "Cita médica programada" : estado === "AUSENTE" ? "Sin marcación" : null,
        },
      });
    }
  }

  console.log("→ Clientes y vehículos…");
  const clientesData = [
    {
      tipoDocumento: "DNI" as const,
      numeroDocumento: "45892134",
      nombreRazonSocial: "Juan Carlos Pérez Mendoza",
      telefono: "+51 987 654 100",
      email: "juan.perez@correo.pe",
      direccion: "Av. Los Héroes 1120, San Juan de Miraflores",
      aseguradoraConvenio: "Pacífico",
      vehiculos: [
        { placa: "ABC-123", marca: "Toyota", modelo: "Hilux 4x4", anioFabricacion: 2022, color: "Gris plata", vinChasis: "8AJBA3CD9N1234567", kilometrajeActual: 84200 },
      ],
    },
    {
      tipoDocumento: "RUC" as const,
      numeroDocumento: "20601234567",
      nombreRazonSocial: "Transportes Andinos S.A.C.",
      telefono: "+51 987 654 200",
      email: "flota@transportesandinos.pe",
      direccion: "Av. Argentina 4750, Callao",
      aseguradoraConvenio: "Rímac",
      vehiculos: [
        { placa: "B4Z-789", marca: "Hyundai", modelo: "Tucson", anioFabricacion: 2021, color: "Blanco perlado", vinChasis: "KMHJ281A8MU445566", kilometrajeActual: 128000 },
        { placa: "T1X-456", marca: "Kia", modelo: "Sportage", anioFabricacion: 2020, color: "Rojo rubí", vinChasis: "KNAPB81ABLK778899", kilometrajeActual: 99000 },
      ],
    },
    {
      tipoDocumento: "DNI" as const,
      numeroDocumento: "09847123",
      nombreRazonSocial: "María Elena Quispe Ramos",
      telefono: "+51 987 654 300",
      email: "maria.quispe@correo.pe",
      direccion: "Jr. Puno 845, Lima Cercado",
      aseguradoraConvenio: "Particular",
      vehiculos: [
        { placa: "MQR-275", marca: "Kia", modelo: "Sportage", anioFabricacion: 2020, color: "Rojo rubí", kilometrajeActual: 78500 },
      ],
    },
    {
      tipoDocumento: "DNI" as const,
      numeroDocumento: "71234567",
      nombreRazonSocial: "Carlos Alberto Torres Vega",
      telefono: "+51 987 654 400",
      email: "carlos.torres@correo.pe",
      direccion: "Calle Los Cedros 210, San Borja",
      aseguradoraConvenio: "La Positiva",
      vehiculos: [
        { placa: "C3P-992", marca: "Nissan", modelo: "Frontier", anioFabricacion: 2023, color: "Negro ónix", vinChasis: "3N6CM0KN4PK778811", kilometrajeActual: 34000 },
      ],
    },
    {
      tipoDocumento: "RUC" as const,
      numeroDocumento: "20559874123",
      nombreRazonSocial: "Logística y Carga del Sur E.I.R.L.",
      telefono: "+51 987 654 500",
      email: "operaciones@logisticadelsur.pe",
      direccion: "Av. Paseo de la República 3255, San Isidro",
      aseguradoraConvenio: "Pacífico",
      vehiculos: [
        { placa: "F8M-102", marca: "Toyota", modelo: "Corolla", anioFabricacion: 2019, color: "Azul medianoche", kilometrajeActual: 152000 },
      ],
    },
    {
      tipoDocumento: "DNI" as const,
      numeroDocumento: "42109876",
      nombreRazonSocial: "Roberto Mendoza Flores",
      telefono: "+51 987 654 600",
      email: "roberto.mendoza@correo.pe",
      direccion: "Av. La Molina 1650, La Molina",
      aseguradoraConvenio: "Particular",
      vehiculos: [
        { placa: "GHI-321", marca: "Suzuki", modelo: "Swift", anioFabricacion: 2021, color: "Rojo fuego", kilometrajeActual: 46000 },
      ],
    },
    {
      tipoDocumento: "RUC" as const,
      numeroDocumento: "20551234891",
      nombreRazonSocial: "Comercial San José S.A.C.",
      telefono: "+51 987 654 700",
      email: "compras@comercialsanjose.pe",
      direccion: "Av. Grau 780, Barranco",
      aseguradoraConvenio: "Rímac",
      vehiculos: [
        { placa: "A1Q-885", marca: "Mitsubishi", modelo: "L200", anioFabricacion: 2022, color: "Blanco polar", vinChasis: "MCMBB3CD4NH991122", kilometrajeActual: 67000 },
      ],
    },
    {
      tipoDocumento: "DNI" as const,
      numeroDocumento: "40981237",
      nombreRazonSocial: "Carlos Alberto Villanueva Ríos",
      telefono: "+51 987 654 800",
      email: "carlos.villanueva@correo.pe",
      direccion: "Calle Cantuarias 180, Miraflores",
      aseguradoraConvenio: "Particular",
      vehiculos: [
        { placa: "BCD-890", marca: "Hyundai", modelo: "Accent", anioFabricacion: 2018, color: "Plata", kilometrajeActual: 118000 },
      ],
    },
  ];

  const clientes: { id: string; nombre: string }[] = [];
  for (const cliente of clientesData) {
    const { vehiculos, ...data } = cliente;
    const created = await prisma.cliente.create({ data });
    for (const vehiculo of vehiculos) {
      await prisma.vehiculo.create({ data: { ...vehiculo, clienteId: created.id } });
    }
    clientes.push({ id: created.id, nombre: created.nombreRazonSocial });
  }

  const vehicles = await prisma.vehiculo.findMany({ orderBy: { placa: "asc" } });
  const vehicleByPlate = new Map(vehicles.map((vehicle) => [vehicle.placa, vehicle]));

  console.log("→ Proveedores y almacén…");
  const proveedores = await Promise.all([
    prisma.proveedor.create({
      data: {
        ruc: "20551234891",
        razonSocial: "Importadora y Distribuidora Repuestos Perú S.A.C.",
        contactoNombre: "Marco Salazar",
        telefono: "+51 987 555 101",
        email: "ventas@repuestosperu.pe",
        categoriaSuministro: "Autopartes",
        diasCredito: 30,
      },
    }),
    prisma.proveedor.create({
      data: {
        ruc: "20604512984",
        razonSocial: "Lubricantes & Filtros Industriales del Sur E.I.R.L.",
        contactoNombre: "Elena Paredes",
        telefono: "+51 987 555 102",
        email: "pedidos@lubrisur.pe",
        categoriaSuministro: "Lubricantes",
        diasCredito: 15,
      },
    }),
    prisma.proveedor.create({
      data: {
        ruc: "20491823712",
        razonSocial: "Corporación Autopartes & Frenos Genuinos S.A.",
        contactoNombre: "Jorge Salinas",
        telefono: "+51 987 555 103",
        email: "contacto@autopartesgenuinos.pe",
        categoriaSuministro: "Frenos",
        diasCredito: 30,
      },
    }),
    prisma.proveedor.create({
      data: {
        ruc: "20519842103",
        razonSocial: "Pinturas & Abrasivos del Pacífico S.A.C.",
        contactoNombre: "Sandra Rojas",
        telefono: "+51 987 555 104",
        email: "ventas@pinturasdelpacifico.pe",
        categoriaSuministro: "Pinturas",
        diasCredito: 0,
      },
    }),
    prisma.proveedor.create({
      data: {
        ruc: "20487563219",
        razonSocial: "Parabrisas y Cristales Automotrices CarGlass S.A.C.",
        contactoNombre: "Miguel Ángel Ruiz",
        telefono: "+51 987 555 105",
        email: "operaciones@carglass.pe",
        categoriaSuministro: "Cristales",
        diasCredito: 15,
      },
    }),
  ]);

  const itemsData = [
    { codigoSku: "MAT-001", descripcion: "Pintura automotriz uretano azul", marca: "Sherwin-Williams", tipo: "MATERIAL" as const, clasificacion: "ORIGINAL" as const, abastecimiento: "EN_STOCK" as const, proveedorId: proveedores[3].id, unidadMedida: "GALON", stockActual: 25, stockMinimo: 6, stockReservado: 5, precioCosto: 148, margenGananciaPorc: 35 },
    { codigoSku: "MAT-002", descripcion: "Masilla poliéster ultraligera", marca: "3M", tipo: "MATERIAL" as const, clasificacion: "ALTERNATIVO" as const, abastecimiento: "EN_STOCK" as const, proveedorId: proveedores[3].id, unidadMedida: "KILOGRAMO", stockActual: 14, stockMinimo: 10, stockReservado: 2, precioCosto: 38, margenGananciaPorc: 40 },
    { codigoSku: "REP-104", descripcion: "Filtro de aceite sintético Hilux", marca: "Bosch", tipo: "REPUESTO" as const, clasificacion: "ORIGINAL" as const, abastecimiento: "AMBOS" as const, proveedorId: proveedores[0].id, unidadMedida: "UNIDAD", stockActual: 8, stockMinimo: 12, stockReservado: 0, precioCosto: 42, margenGananciaPorc: 45 },
    { codigoSku: "REP-210", descripcion: "Pastillas de freno delanteras", marca: "Brembo", tipo: "REPUESTO" as const, clasificacion: "SEGUNDO_USO" as const, abastecimiento: "A_PEDIDO" as const, proveedorId: proveedores[2].id, unidadMedida: "JUEGO", stockActual: 30, stockMinimo: 8, stockReservado: 4, precioCosto: 185, margenGananciaPorc: 30 },
    { codigoSku: "MAT-005", descripcion: "Barniz transparente poliuretano UHS", marca: "3M", tipo: "MATERIAL" as const, clasificacion: "ORIGINAL" as const, abastecimiento: "EN_STOCK" as const, proveedorId: proveedores[3].id, unidadMedida: "LITRO", stockActual: 18, stockMinimo: 6, stockReservado: 3, precioCosto: 96, margenGananciaPorc: 38 },
    { codigoSku: "REP-312", descripcion: "Bujías Iridium", marca: "NGK", tipo: "REPUESTO" as const, clasificacion: "ALTERNATIVO" as const, abastecimiento: "EN_STOCK" as const, proveedorId: proveedores[1].id, unidadMedida: "UNIDAD", stockActual: 40, stockMinimo: 16, stockReservado: 8, precioCosto: 32, margenGananciaPorc: 50 },
    { codigoSku: "MAT-007", descripcion: "Thinner acrílico extra", marca: "PPG", tipo: "MATERIAL" as const, clasificacion: "ORIGINAL" as const, abastecimiento: "AMBOS" as const, proveedorId: proveedores[3].id, unidadMedida: "GALON", stockActual: 16, stockMinimo: 5, stockReservado: 1, precioCosto: 55, margenGananciaPorc: 25 },
    { codigoSku: "HER-001", descripcion: "Kit de extractores de abolladuras", marca: "Bosch", tipo: "HERRAMIENTA" as const, clasificacion: "ORIGINAL" as const, abastecimiento: "A_PEDIDO" as const, proveedorId: proveedores[0].id, unidadMedida: "KIT", stockActual: 3, stockMinimo: 1, stockReservado: 0, precioCosto: 620, margenGananciaPorc: 20 },
    { codigoSku: "REP-410", descripcion: "Parabrisas templado Corolla", marca: "CarGlass", tipo: "REPUESTO" as const, clasificacion: "ORIGINAL" as const, abastecimiento: "A_PEDIDO" as const, proveedorId: proveedores[4].id, unidadMedida: "UNIDAD", stockActual: 2, stockMinimo: 2, stockReservado: 1, precioCosto: 540, margenGananciaPorc: 28 },
    { codigoSku: "MAT-009", descripcion: "Cinta de enmascarar automotriz", marca: "3M", tipo: "MATERIAL" as const, clasificacion: "ALTERNATIVO" as const, abastecimiento: "EN_STOCK" as const, proveedorId: proveedores[3].id, unidadMedida: "UNIDAD", stockActual: 42, stockMinimo: 20, stockReservado: 6, precioCosto: 12, margenGananciaPorc: 60 },
  ];

  const items = await Promise.all(
    itemsData.map((item) =>
      prisma.almacenInventario.create({
        data: {
          ...item,
          precioVenta: r2(item.precioCosto * (1 + item.margenGananciaPorc / 100)),
        },
      }),
    ),
  );

  console.log("→ Catálogo de servicios…");
  const serviciosData = [
    { codigo: "SER-001", nombre: "Planchado de carrocería", especialidad: "Carrocería y Acabados", descripcion: "Corrección de deformaciones y alineado de paneles.", precioBase: 350, tiempoEstimadoHoras: 4, personalId: personal[0].id },
    { codigo: "SER-002", nombre: "Pintura completa", especialidad: "Carrocería y Acabados", descripcion: "Preparación, base color y barniz en cabina de horno.", precioBase: 1800, tiempoEstimadoHoras: 16, personalId: personal[1].id },
    { codigo: "SER-003", nombre: "Pulido de carrocería", especialidad: "Carrocería y Acabados", descripcion: "Pulido técnico y corrección de brillo.", precioBase: 250, tiempoEstimadoHoras: 3, personalId: personal[5].id },
    { codigo: "SER-004", nombre: "Reparación de parachoques", especialidad: "Carrocería y Acabados", descripcion: "Desmontaje, planchado y pintura localizada.", precioBase: 180, tiempoEstimadoHoras: 3, personalId: personal[2].id },
    { codigo: "SER-005", nombre: "Alineación y balanceo computarizado", especialidad: "Mecánica Integral", descripcion: "Alineación 3D y balanceo de las cuatro ruedas.", precioBase: 120, tiempoEstimadoHoras: 1.5, personalId: personal[4].id },
    { codigo: "SER-006", nombre: "Mantenimiento preventivo general", especialidad: "Mecánica Integral", descripcion: "Cambio de aceite, filtros y revisión de 20 puntos.", precioBase: 450, tiempoEstimadoHoras: 2.5, personalId: personal[4].id },
    { codigo: "SER-007", nombre: "Enderezado de chasis", especialidad: "Estructural", descripcion: "Corrección estructural con bancada y medición láser.", precioBase: 950, tiempoEstimadoHoras: 10, personalId: personal[0].id },
    { codigo: "SER-008", nombre: "Detailing interior y exterior", especialidad: "Detailing", descripcion: "Limpieza profunda, descontaminación y tratamiento acrílico.", precioBase: 320, tiempoEstimadoHoras: 4, personalId: personal[5].id },
  ];
  const servicios = await Promise.all(
    serviciosData.map((servicio) =>
      prisma.servicioCatalogo.create({
        data: {
          codigo: servicio.codigo,
          nombre: servicio.nombre,
          especialidad: servicio.especialidad,
          descripcion: servicio.descripcion,
          precioBase: servicio.precioBase,
          tiempoEstimadoHoras: servicio.tiempoEstimadoHoras,
          personalDefaultId: servicio.personalId,
        },
      }),
    ),
  );

  console.log("→ Cotizaciones…");
  const quotePlans = [
    { cliente: 0, placa: "ABC-123", estado: "AUTORIZADA" as const, services: [0, 2], items: [0], dias: 2 },
    { cliente: 3, placa: "C3P-992", estado: "BORRADOR" as const, services: [5], items: [2, 5], dias: 1 },
    { cliente: 6, placa: "A1Q-885", estado: "AUTORIZADA" as const, services: [3, 7], items: [], dias: 4 },
    { cliente: 2, placa: "MQR-275", estado: "RECHAZADA" as const, services: [1], items: [0, 4], dias: 9 },
  ];

  let quoteSeq = 1;
  for (const plan of quotePlans) {
    const vehiculo = vehicleByPlate.get(plan.placa)!;
    const lines = [
      ...plan.services.map((index) => ({
        tipo: "SERVICIO" as const,
        servicioId: servicios[index].id,
        descripcion: servicios[index].nombre,
        cantidad: 1,
        precioUnitario: Number(servicios[index].precioBase),
      })),
      ...plan.items.map((index) => ({
        tipo: "REPUESTO" as const,
        itemId: items[index].id,
        descripcion: items[index].descripcion,
        cantidad: 1,
        precioUnitario: Number(items[index].precioVenta),
      })),
    ];
    const subtotal = r2(lines.reduce((acc, line) => acc + line.cantidad * line.precioUnitario, 0));
    const igv = r2(subtotal * 0.18);
    await prisma.cotizacion.create({
      data: {
        codigo: `COT-${YEAR}-${String(quoteSeq++).padStart(4, "0")}`,
        clienteId: clientes[plan.cliente].id,
        vehiculoId: vehiculo.id,
        fechaEmision: day(-plan.dias),
        fechaVigencia: dateOnly(10),
        subtotal,
        igv,
        total: r2(subtotal + igv),
        estado: plan.estado,
        notas: "Precios sujetos a evaluación final en taller.",
        detalles: {
          create: lines.map((line) => ({ ...line, subtotal: r2(line.cantidad * line.precioUnitario) })),
        },
      },
    });
  }

  console.log("→ Órdenes de trabajo…");
  type OrderPlan = {
    status: EstadoOrden;
    daysAgo: number;
    estimateDays: number;
    clientIndex: number;
    serviceIndexes: number[];
    itemIndexes: number[];
    bayIndex?: number;
    adelantoPct: number;
    liquidated: boolean;
  };

  const plans: OrderPlan[] = [];
  // Historia de los últimos 6 meses.
  const historicalStatuses: EstadoOrden[] = ["FINALIZADA", "ENTREGADA", "FINALIZADA", "ENTREGADA", "FINALIZADA"];
  for (let month = 5; month >= 1; month -= 1) {
    for (let i = 0; i < 5; i += 1) {
      plans.push({
        status: historicalStatuses[(i + month) % historicalStatuses.length],
        daysAgo: month * 30 + (5 - i) * 3,
        estimateDays: 5 + (i % 4),
        clientIndex: (i + month) % clientes.length,
        serviceIndexes: [i % servicios.length, (i + 2) % servicios.length].filter(
          (value, index, array) => array.indexOf(value) === index,
        ),
        itemIndexes: i % 3 === 0 ? [i % items.length] : [],
        adelantoPct: i % 2 === 0 ? 0.4 : 0.2,
        liquidated: true,
      });
    }
  }
  // Mes actual: cerradas recientes con destajo pendiente.
  plans.push(
    { status: "FINALIZADA", daysAgo: 18, estimateDays: 6, clientIndex: 0, serviceIndexes: [0, 2], itemIndexes: [0], adelantoPct: 0.4, liquidated: false },
    { status: "FINALIZADA", daysAgo: 14, estimateDays: 5, clientIndex: 3, serviceIndexes: [5], itemIndexes: [2], adelantoPct: 0.5, liquidated: false },
    { status: "ENTREGADA", daysAgo: 22, estimateDays: 7, clientIndex: 4, serviceIndexes: [3, 7], itemIndexes: [], adelantoPct: 0.5, liquidated: true },
    { status: "ENTREGADA", daysAgo: 10, estimateDays: 4, clientIndex: 5, serviceIndexes: [2], itemIndexes: [9], adelantoPct: 1, liquidated: false },
    // Activas en bahía.
    { status: "EN_PROCESO", daysAgo: 8, estimateDays: 10, clientIndex: 1, serviceIndexes: [1, 0], itemIndexes: [0, 4], bayIndex: 0, adelantoPct: 0.4, liquidated: false },
    { status: "EN_PROCESO", daysAgo: 6, estimateDays: 9, clientIndex: 6, serviceIndexes: [3, 2], itemIndexes: [1], bayIndex: 1, adelantoPct: 0.3, liquidated: false },
    { status: "EN_PROCESO", daysAgo: 5, estimateDays: 8, clientIndex: 2, serviceIndexes: [6], itemIndexes: [], bayIndex: 2, adelantoPct: 0.5, liquidated: false },
    { status: "EN_PROCESO", daysAgo: 4, estimateDays: 7, clientIndex: 7, serviceIndexes: [5, 4], itemIndexes: [2, 5], bayIndex: 3, adelantoPct: 0.25, liquidated: false },
    { status: "EN_PROCESO", daysAgo: 3, estimateDays: 6, clientIndex: 4, serviceIndexes: [0], itemIndexes: [1], adelantoPct: 0.4, liquidated: false },
    { status: "EN_ESPERA", daysAgo: 2, estimateDays: 12, clientIndex: 5, serviceIndexes: [1], itemIndexes: [3], adelantoPct: 0.2, liquidated: false },
    { status: "EN_ESPERA", daysAgo: 1, estimateDays: 14, clientIndex: 2, serviceIndexes: [7, 2], itemIndexes: [], adelantoPct: 0, liquidated: false },
    { status: "EN_ESPERA", daysAgo: 7, estimateDays: 9, clientIndex: 3, serviceIndexes: [8 % servicios.length], itemIndexes: [4], adelantoPct: 0.3, liquidated: false },
  );

  let orderSeq = 1001;
  const createdOrders: {
    numeroOt: string;
    total: number;
    state: EstadoOrden;
    personalDestajo: { personalId: string; monto: number }[];
  }[] = [];

  for (const [index, plan] of plans.entries()) {
    const cliente = clientes[plan.clientIndex];
    const vehiclesOfClient = vehicles.filter((vehicle) => vehicle.clienteId === cliente.id);
    const vehiculo = vehiclesOfClient[index % vehiclesOfClient.length] ?? vehicles[index % vehicles.length];
    const selectedServices = plan.serviceIndexes.map((serviceIndex, lineIndex) => {
      const servicio = servicios[serviceIndex % servicios.length];
      const specialtyPersonal = bySpecialty(servicio.especialidad);
      const persona = specialtyPersonal[lineIndex % specialtyPersonal.length];
      return {
        servicio,
        personal: persona,
        cantidad: 1,
        precioUnitario: Number(servicio.precioBase),
        montoDestajo: r2(Number(servicio.precioBase) * (lineIndex % 2 === 0 ? 0.25 : 0.2)),
      };
    });
    const selectedItems = plan.itemIndexes.map((itemIndex) => {
      const item = items[itemIndex % items.length];
      return {
        item,
        cantidad: 1 + (index % 2),
        precioUnitario: Number(item.precioVenta),
      };
    });

    const subtotal = r2(
      selectedServices.reduce((acc, line) => acc + line.precioUnitario * line.cantidad, 0) +
        selectedItems.reduce((acc, line) => acc + line.precioUnitario * line.cantidad, 0),
    );
    const igv = r2(subtotal * 0.18);
    const total = r2(subtotal + igv);
    const montoAdelanto = r2(total * plan.adelantoPct);
    const numeroOt = `OT-${YEAR}-${String(orderSeq++).padStart(4, "0")}`;
    const fechaIngreso = day(-plan.daysAgo);
    const fechaEntregaEstimada = day(-plan.daysAgo + plan.estimateDays);
    const fechaEntregaReal =
      plan.status === "ENTREGADA" ? day(-plan.daysAgo + plan.estimateDays - 1) : null;

    await prisma.ordenTrabajo.create({
      data: {
        numeroOt,
        clienteId: cliente.id,
        vehiculoId: vehiculo.id,
        bahiaId: plan.bayIndex !== undefined ? bahias[plan.bayIndex].id : null,
        fechaIngreso,
        fechaEntregaEstimada,
        fechaEntregaReal,
        estado: plan.status,
        subtotal,
        igv,
        total,
        montoAdelanto,
        saldoPendiente: r2(total - montoAdelanto),
        observaciones:
          index % 3 === 0
            ? "Inventario inicial: sin pertenencias de valor. Llaves entregadas en recepción."
            : null,
        detallesServicios: {
          create: selectedServices.map((line) => ({
            servicioId: line.servicio.id,
            personalId: line.personal.id,
            cantidad: line.cantidad,
            precioUnitario: line.precioUnitario,
            montoDestajo: line.montoDestajo,
            destajoLiquidado: plan.liquidated,
          })),
        },
        detallesItems: {
          create: selectedItems.map((line) => ({
            itemId: line.item.id,
            cantidad: line.cantidad,
            precioUnitario: line.precioUnitario,
            subtotal: r2(line.precioUnitario * line.cantidad),
          })),
        },
      },
    });

    createdOrders.push({
      numeroOt,
      total,
      state: plan.status,
      personalDestajo: selectedServices.map((line) => ({
        personalId: line.personal.id,
        monto: line.montoDestajo,
      })),
    });

    for (const line of selectedItems) {
      await prisma.movimientoAlmacen.create({
        data: {
          fecha: fechaIngreso,
          itemId: line.item.id,
          tipo: "SALIDA_CONSUMO",
          cantidad: line.cantidad,
          referencia: numeroOt,
          observacion: "Consumo en orden de trabajo",
        },
      });
    }
  }

  console.log("→ Movimientos de almacén adicionales…");
  const movementSamples = [
    { item: 0, tipo: "ENTRADA" as const, cantidad: 10, referencia: "COMP-001", offset: -8 },
    { item: 2, tipo: "SALIDA_CONSUMO" as const, cantidad: 2, referencia: createdOrders[26]?.numeroOt ?? "OT-0001", offset: -6 },
    { item: 1, tipo: "DEVOLUCION" as const, cantidad: 1, referencia: createdOrders[24]?.numeroOt ?? "OT-0002", offset: -5 },
    { item: 4, tipo: "AJUSTE" as const, cantidad: 18, referencia: "AJ-003", offset: -4 },
    { item: 5, tipo: "ENTRADA" as const, cantidad: 20, referencia: "COMP-002", offset: -3 },
    { item: 9, tipo: "SALIDA_CONSUMO" as const, cantidad: 4, referencia: createdOrders[27]?.numeroOt ?? "OT-0003", offset: -2 },
    { item: 6, tipo: "ENTRADA" as const, cantidad: 5, referencia: "COMP-003", offset: -1 },
  ];
  for (const sample of movementSamples) {
    await prisma.movimientoAlmacen.create({
      data: {
        fecha: day(sample.offset),
        itemId: items[sample.item].id,
        tipo: sample.tipo,
        cantidad: sample.cantidad,
        referencia: sample.referencia,
        observacion: "Registro de demostración",
      },
    });
  }

  console.log("→ Gastos y liquidaciones…");
  const baseExpenses = [
    { month: 5, offset: 150, concepto: "Alquiler del local — mes anterior", categoria: "ALQUILER" as const, tipo: "FIJO" as const, monto: 1500 },
    { month: 5, offset: 145, concepto: "Energía eléctrica del taller", categoria: "SERVICIOS_BASICOS" as const, tipo: "FIJO" as const, monto: 320 },
    { month: 4, offset: 120, concepto: "Compra de insumos de pintura", categoria: "COMPRA_REPUESTOS" as const, tipo: "VARIABLE" as const, monto: 780 },
    { month: 4, offset: 115, concepto: "Alquiler del local", categoria: "ALQUILER" as const, tipo: "FIJO" as const, monto: 1500 },
    { month: 4, offset: 110, concepto: "Servicio de agua potable", categoria: "SERVICIOS_BASICOS" as const, tipo: "FIJO" as const, monto: 95 },
    { month: 3, offset: 90, concepto: "Compra de repuestos de frenos", categoria: "COMPRA_REPUESTOS" as const, tipo: "VARIABLE" as const, monto: 980 },
    { month: 3, offset: 85, concepto: "Alquiler del local", categoria: "ALQUILER" as const, tipo: "FIJO" as const, monto: 1500 },
    { month: 3, offset: 80, concepto: "Liquidación de destajos — Manuel Rivas", categoria: "PAGO_PERSONAL_DESTAJO" as const, tipo: "VARIABLE" as const, monto: 860, personal: personal[0].id },
    { month: 2, offset: 60, concepto: "Compra de thinner y barniz", categoria: "COMPRA_REPUESTOS" as const, tipo: "VARIABLE" as const, monto: 640 },
    { month: 2, offset: 55, concepto: "Alquiler del local", categoria: "ALQUILER" as const, tipo: "FIJO" as const, monto: 1500 },
    { month: 2, offset: 50, concepto: "Liquidación de destajos — Jorge Ramos", categoria: "PAGO_PERSONAL_DESTAJO" as const, tipo: "VARIABLE" as const, monto: 1140, personal: personal[1].id },
    { month: 1, offset: 30, concepto: "Mantenimiento de compresor", categoria: "MANTENIMIENTO" as const, tipo: "VARIABLE" as const, monto: 380 },
    { month: 1, offset: 28, concepto: "Alquiler del local", categoria: "ALQUILER" as const, tipo: "FIJO" as const, monto: 1500 },
    { month: 1, offset: 26, concepto: "Energía eléctrica del taller", categoria: "SERVICIOS_BASICOS" as const, tipo: "FIJO" as const, monto: 340 },
    { month: 1, offset: 24, concepto: "Herramientas de planchado", categoria: "HERRAMIENTAS" as const, tipo: "VARIABLE" as const, monto: 520 },
    { month: 0, offset: 14, concepto: "Alquiler del local", categoria: "ALQUILER" as const, tipo: "FIJO" as const, monto: 1500 },
    { month: 0, offset: 12, concepto: "Energía eléctrica del taller", categoria: "SERVICIOS_BASICOS" as const, tipo: "FIJO" as const, monto: 320 },
    { month: 0, offset: 9, concepto: "Transporte de repuestos", categoria: "TRANSPORTE" as const, tipo: "VARIABLE" as const, monto: 80, estado: "PENDIENTE" as const },
    { month: 0, offset: 7, concepto: "Pintura y diluyentes adicionales", categoria: "COMPRA_REPUESTOS" as const, tipo: "VARIABLE" as const, monto: 145 },
    { month: 0, offset: 4, concepto: "Compra de insumos de limpieza y taller", categoria: "COMPRA_REPUESTOS" as const, tipo: "VARIABLE" as const, monto: 110, estado: "PENDIENTE" as const },
    { month: 0, offset: 3, concepto: "Liquidación de destajos — Carlos Mendoza", categoria: "PAGO_PERSONAL_DESTAJO" as const, tipo: "VARIABLE" as const, monto: 430, personal: personal[5].id },
  ];

  let expenseSeq = 1;
  for (const expense of baseExpenses) {
    await prisma.gastoSalida.create({
      data: {
        codigoGasto: `GAS-${YEAR}-${String(expenseSeq++).padStart(4, "0")}`,
        fecha: dateOnly(-expense.offset),
        concepto: expense.concepto,
        categoria: expense.categoria,
        tipo: expense.tipo,
        monto: expense.monto,
        medioPago: expense.offset % 3 === 0 ? "TRANSFERENCIA_BANCARIA" : "EFECTIVO",
        estado: "estado" in expense ? expense.estado : "PAGADO",
        personalId: "personal" in expense ? expense.personal : null,
      },
    });
  }

  const counts = await Promise.all([
    prisma.cliente.count(),
    prisma.vehiculo.count(),
    prisma.ordenTrabajo.count(),
    prisma.personal.count(),
    prisma.almacenInventario.count(),
    prisma.gastoSalida.count(),
  ]);

  console.log("");
  console.log("  ✔ Seed completado");
  console.log(`    ${counts[0]} clientes · ${counts[1]} vehículos · ${counts[2]} órdenes`);
  console.log(`    ${counts[3]} colaboradores · ${counts[4]} materiales · ${counts[5]} gastos`);
  console.log("");
  console.log("  Acceso demo:");
  console.log("    admin@tallerpro.pe / Taller2026!  (Administrador)");
  console.log("    jefe@tallerpro.pe  / Taller2026!  (Jefe de taller)");
  console.log("    asesor@tallerpro.pe / Taller2026! (Asesor)");
  console.log("");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
