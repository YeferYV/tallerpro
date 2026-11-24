import { Prisma } from "@prisma/client";
import { Hammer, SearchX, Tag, UserRound } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterForm, SearchField } from "@/components/ui/filter-form";
import { ServicioFormModal } from "@/components/forms/servicio-form";
import { DeleteButton } from "@/components/ui/delete-button";
import { deleteServicio } from "@/lib/actions/servicios";
import { money, num } from "@/lib/format";

export const metadata = { title: "Servicios" };

type SearchParams = Promise<{ q?: string; especialidad?: string }>;

export default async function ServiciosPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const where: Prisma.ServicioCatalogoWhereInput = {};
  if (params.q) {
    where.OR = [
      { nombre: { contains: params.q, mode: "insensitive" } },
      { codigo: { contains: params.q, mode: "insensitive" } },
      { descripcion: { contains: params.q, mode: "insensitive" } },
    ];
  }
  if (params.especialidad) where.especialidad = params.especialidad;

  const [servicios, personal, especialidades] = await Promise.all([
    prisma.servicioCatalogo.findMany({
      where,
      orderBy: { codigo: "asc" },
      include: {
        personalDefault: true,
        _count: { select: { detallesOrden: true } },
      },
    }),
    prisma.personal.findMany({ where: { activo: true }, orderBy: { nombres: "asc" } }),
    prisma.servicioCatalogo.findMany({ distinct: ["especialidad"], select: { especialidad: true } }),
  ]);

  const personalOptions = personal.map((persona) => ({
    id: persona.id,
    nombre: `${persona.nombres} ${persona.apellidos}`,
  }));
  const average = servicios.length
    ? servicios.reduce((acc, servicio) => acc + num(servicio.precioBase), 0) / servicios.length
    : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Servicios"
        subtitle="Administra el catálogo de servicios, precios base y técnicos sugeridos."
        actions={<ServicioFormModal personal={personalOptions} />}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="card flex items-center gap-3 p-4">
          <span className="flex size-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <Hammer className="size-4.5" />
          </span>
          <div>
            <p className="text-[11px] text-on-surface-variant">Servicios en catálogo</p>
            <p className="text-lg font-semibold leading-tight">{servicios.length}</p>
          </div>
        </div>
        <div className="card flex items-center gap-3 p-4">
          <span className="flex size-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <Tag className="size-4.5" />
          </span>
          <div>
            <p className="text-[11px] text-on-surface-variant">Precio promedio</p>
            <p className="text-lg font-semibold leading-tight">{money(average)}</p>
          </div>
        </div>
        <div className="card flex items-center gap-3 p-4">
          <span className="flex size-9 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
            <UserRound className="size-4.5" />
          </span>
          <div>
            <p className="text-[11px] text-on-surface-variant">Técnicos activos</p>
            <p className="text-lg font-semibold leading-tight">{personal.length}</p>
          </div>
        </div>
        <div className="card flex items-center gap-3 p-4">
          <span className="flex size-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
            <Hammer className="size-4.5" />
          </span>
          <div>
            <p className="text-[11px] text-on-surface-variant">Especialidades</p>
            <p className="text-lg font-semibold leading-tight">{especialidades.length}</p>
          </div>
        </div>
      </div>

      <section className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-outline-variant px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2">
            <h2 className="card-title">Catálogo de servicios</h2>
            <span className="rounded-full bg-surface-container-low px-2 py-0.5 text-[11px] font-medium text-on-surface-variant">
              {servicios.length} registros
            </span>
          </div>
          <FilterForm className="lg:justify-end">
            <SearchField placeholder="Buscar por código o servicio…" />
            <select name="especialidad" defaultValue={params.especialidad ?? ""} className="select h-9 w-48 text-sm">
              <option value="">Todas las especialidades</option>
              {especialidades.map((item) => (
                <option key={item.especialidad} value={item.especialidad}>
                  {item.especialidad}
                </option>
              ))}
            </select>
          </FilterForm>
        </div>

        {servicios.length === 0 ? (
          <EmptyState
            icon={<SearchX className="size-5" />}
            title="Sin servicios para mostrar"
            description="Ajusta los filtros o registra un nuevo servicio en el catálogo."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Nombre del servicio</th>
                  <th>Especialidad</th>
                  <th>Precio de venta</th>
                  <th>Técnico sugerido</th>
                  <th>Usado en</th>
                  <th className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {servicios.map((servicio) => (
                  <tr key={servicio.id}>
                    <td className="font-mono text-xs font-semibold text-on-surface-variant">{servicio.codigo}</td>
                    <td>
                      <p className="font-medium">{servicio.nombre}</p>
                      <p className="mt-0.5 max-w-[300px] truncate text-xs text-on-surface-variant">
                        {servicio.descripcion ?? "Sin descripción"}
                      </p>
                    </td>
                    <td>
                      <Badge tone="info">{servicio.especialidad}</Badge>
                    </td>
                    <td className="whitespace-nowrap font-medium tabular-nums">{money(servicio.precioBase)}</td>
                    <td className="text-sm text-on-surface-variant">
                      {servicio.personalDefault
                        ? `${servicio.personalDefault.nombres} ${servicio.personalDefault.apellidos}`
                        : "—"}
                    </td>
                    <td>
                      <span className="rounded-full bg-surface-container-low px-2 py-0.5 text-[11px] font-medium text-on-surface-variant">
                        {servicio._count.detallesOrden} OT
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-1">
                        <ServicioFormModal
                          personal={personalOptions}
                          servicio={{
                            id: servicio.id,
                            codigo: servicio.codigo,
                            nombre: servicio.nombre,
                            especialidad: servicio.especialidad,
                            descripcion: servicio.descripcion,
                            precioBase: num(servicio.precioBase),
                            tiempoEstimadoHoras: servicio.tiempoEstimadoHoras
                              ? num(servicio.tiempoEstimadoHoras)
                              : null,
                            personalDefaultId: servicio.personalDefaultId,
                          }}
                        />
                        <DeleteButton
                          action={deleteServicio.bind(null, servicio.id)}
                          entity={`el servicio ${servicio.nombre}`}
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
