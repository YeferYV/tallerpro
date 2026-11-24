import { Prisma } from "@prisma/client";
import { Building2, CarFront, SearchX, UserRound, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterForm, SearchField } from "@/components/ui/filter-form";
import { ClienteFormModal } from "@/components/forms/cliente-form";
import { DeleteButton } from "@/components/ui/delete-button";
import { deleteCliente } from "@/lib/actions/clientes";
import { formatDate } from "@/lib/format";

export const metadata = { title: "Clientes" };

type SearchParams = Promise<{ q?: string; tipo?: string }>;

export default async function ClientesPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const q = params.q?.trim();

  const where: Prisma.ClienteWhereInput = {};
  if (q) {
    where.OR = [
      { nombreRazonSocial: { contains: q, mode: "insensitive" } },
      { numeroDocumento: { contains: q } },
      { telefono: { contains: q } },
      { email: { contains: q, mode: "insensitive" } },
    ];
  }
  if (params.tipo && ["DNI", "RUC", "CE", "PASAPORTE"].includes(params.tipo)) {
    where.tipoDocumento = params.tipo as Prisma.ClienteWhereInput["tipoDocumento"];
  }

  const [clientes, total, empresas, conVehiculos] = await Promise.all([
    prisma.cliente.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        vehiculos: { orderBy: { createdAt: "asc" } },
        _count: { select: { ordenes: true } },
      },
    }),
    prisma.cliente.count(),
    prisma.cliente.count({ where: { tipoDocumento: "RUC" } }),
    prisma.cliente.count({ where: { vehiculos: { some: {} } } }),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Clientes"
        subtitle="Administra los clientes registrados en el taller y su parque automotor."
        actions={<ClienteFormModal />}
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Clientes totales", value: total, icon: Users },
          { label: "Empresas (RUC)", value: empresas, icon: Building2 },
          { label: "Personas naturales", value: total - empresas, icon: UserRound },
          { label: "Con vehículos", value: conVehiculos, icon: CarFront },
        ].map((stat) => (
          <div key={stat.label} className="card flex items-center gap-3 p-4">
            <span className="flex size-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <stat.icon className="size-4.5" />
            </span>
            <div>
              <p className="text-[11px] text-on-surface-variant">{stat.label}</p>
              <p className="text-lg font-semibold leading-tight text-on-surface">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      <section className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-outline-variant px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2">
            <h2 className="card-title">Lista de clientes</h2>
            <span className="rounded-full bg-surface-container-low px-2 py-0.5 text-[11px] font-medium text-on-surface-variant">
              {clientes.length} {q || params.tipo ? "resultados" : "registros"}
            </span>
          </div>
          <FilterForm className="lg:justify-end">
            <SearchField placeholder="Buscar por nombre, documento o teléfono…" />
            <select
              name="tipo"
              defaultValue={params.tipo ?? ""}
              className="select h-9 w-36 text-sm"
              aria-label="Filtrar por tipo de documento"
            >
              <option value="">Todos los tipos</option>
              <option value="DNI">DNI</option>
              <option value="RUC">RUC</option>
              <option value="CE">CE</option>
              <option value="PASAPORTE">Pasaporte</option>
            </select>
          </FilterForm>
        </div>

        {clientes.length === 0 ? (
          <EmptyState
            icon={<SearchX className="size-5" />}
            title="No encontramos clientes"
            description="Prueba con otro término de búsqueda o registra un nuevo cliente."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Tipo doc.</th>
                  <th>Número de documento</th>
                  <th>Nombre y apellidos / Razón social</th>
                  <th>Teléfono</th>
                  <th>Vehículos</th>
                  <th>Órdenes</th>
                  <th>Registro</th>
                  <th className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {clientes.map((cliente) => (
                  <tr key={cliente.id}>
                    <td>
                      <Badge tone={cliente.tipoDocumento === "RUC" ? "info" : "neutral"}>
                        {cliente.tipoDocumento}
                      </Badge>
                    </td>
                    <td className="font-mono text-xs font-medium">{cliente.numeroDocumento}</td>
                    <td>
                      <p className="font-medium text-on-surface">{cliente.nombreRazonSocial}</p>
                      <p className="mt-0.5 max-w-[240px] truncate text-xs text-on-surface-variant">
                        {cliente.email ?? cliente.direccion ?? "Sin datos adicionales"}
                      </p>
                    </td>
                    <td className="whitespace-nowrap text-sm">{cliente.telefono}</td>
                    <td>
                      {cliente.vehiculos.length === 0 ? (
                        <span className="text-xs text-on-surface-variant">—</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {cliente.vehiculos.map((vehiculo) => (
                            <span
                              key={vehiculo.id}
                              className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600"
                              title={`${vehiculo.marca} ${vehiculo.modelo} ${vehiculo.anioFabricacion}`}
                            >
                              {vehiculo.placa}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="tabular-nums">{cliente._count.ordenes}</td>
                    <td className="whitespace-nowrap text-xs text-on-surface-variant">
                      {formatDate(cliente.createdAt)}
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-1">
                        <ClienteFormModal
                          variant="edit"
                          cliente={{
                            id: cliente.id,
                            tipoDocumento: cliente.tipoDocumento,
                            numeroDocumento: cliente.numeroDocumento,
                            nombreRazonSocial: cliente.nombreRazonSocial,
                            telefono: cliente.telefono,
                            email: cliente.email,
                            direccion: cliente.direccion,
                            aseguradoraConvenio: cliente.aseguradoraConvenio,
                          }}
                        />
                        <DeleteButton
                          action={deleteCliente.bind(null, cliente.id)}
                          entity={`el cliente ${cliente.nombreRazonSocial}`}
                          iconOnly
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
