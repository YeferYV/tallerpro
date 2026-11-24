import { Prisma } from "@prisma/client";
import { BadgeCheck, Cake, SearchX, UserCheck, Users, Wallet } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterForm, SearchField } from "@/components/ui/filter-form";
import { PersonalFormModal } from "@/components/forms/personal-form";
import { AsistenciaButtons } from "@/components/forms/asistencia-buttons";
import { DeleteButton } from "@/components/ui/delete-button";
import { deletePersonal } from "@/lib/actions/personal";
import { ESTADO_ASISTENCIA, formatDateLong, money, num, toDateInput } from "@/lib/format";

export const metadata = { title: "Personal" };

type SearchParams = Promise<{ q?: string; cargo?: string; activo?: string }>;

export default async function PersonalPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const where: Prisma.PersonalWhereInput = {};
  if (params.q) {
    where.OR = [
      { nombres: { contains: params.q, mode: "insensitive" } },
      { apellidos: { contains: params.q, mode: "insensitive" } },
      { numeroDocumento: { contains: params.q } },
      { cargo: { contains: params.q, mode: "insensitive" } },
    ];
  }
  if (params.cargo) where.cargo = params.cargo;
  if (params.activo === "1") where.activo = true;
  if (params.activo === "0") where.activo = false;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [personal, cargos, total, activos, asistenciasHoy, pendientes] = await Promise.all([
    prisma.personal.findMany({ where, orderBy: [{ activo: "desc" }, { apellidos: "asc" }] }),
    prisma.personal.findMany({ distinct: ["cargo"], select: { cargo: true } }),
    prisma.personal.count(),
    prisma.personal.count({ where: { activo: true } }),
    prisma.asistenciaPersonal.findMany({ where: { fecha: today } }),
    prisma.ordenDetalleServicio.groupBy({
      by: ["personalId"],
      where: {
        destajoLiquidado: false,
        orden: { estado: { in: ["FINALIZADA", "ENTREGADA"] } },
      },
      _sum: { montoDestajo: true },
      _count: { _all: true },
    }),
  ]);

  const asistenciaMap = new Map(asistenciasHoy.map((item) => [item.personalId, item]));
  const pendienteMap = new Map(
    pendientes.map((item) => [item.personalId, { total: num(item._sum.montoDestajo), cantidad: item._count._all }]),
  );
  const totalPendiente = pendientes.reduce((acc, item) => acc + num(item._sum.montoDestajo), 0);
  const presentes = asistenciasHoy.filter((item) => item.estado === "PRESENTE").length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Personal"
        subtitle="Administra colaboradores, especialidades, asistencia y destajos del taller."
        actions={<PersonalFormModal />}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Colaboradores", value: total, icon: Users, accent: "bg-blue-50 text-blue-600" },
          { label: "Activos", value: activos, icon: BadgeCheck, accent: "bg-emerald-50 text-emerald-600" },
          { label: "Presentes hoy", value: `${presentes}/${activos}`, icon: UserCheck, accent: "bg-sky-50 text-sky-600" },
          { label: "Destajos por pagar", value: money(totalPendiente), icon: Wallet, accent: "bg-amber-50 text-amber-600" },
        ].map((stat) => (
          <div key={stat.label} className="card flex items-center gap-3 p-4">
            <span className={`flex size-9 items-center justify-center rounded-lg ${stat.accent}`}>
              <stat.icon className="size-4.5" />
            </span>
            <div>
              <p className="text-[11px] text-on-surface-variant">{stat.label}</p>
              <p className="text-lg font-semibold leading-tight">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      <section className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-outline-variant px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2">
            <h2 className="card-title">Lista de personal</h2>
            <span className="rounded-full bg-surface-container-low px-2 py-0.5 text-[11px] font-medium text-on-surface-variant">
              {personal.length} registros
            </span>
          </div>
          <FilterForm className="lg:justify-end">
            <SearchField placeholder="Buscar por nombre, documento o cargo…" />
            <select name="cargo" defaultValue={params.cargo ?? ""} className="select h-9 w-40 text-sm">
              <option value="">Todos los cargos</option>
              {cargos.map((item) => (
                <option key={item.cargo} value={item.cargo}>
                  {item.cargo}
                </option>
              ))}
            </select>
            <select name="activo" defaultValue={params.activo ?? ""} className="select h-9 w-32 text-sm">
              <option value="">Todos</option>
              <option value="1">Activos</option>
              <option value="0">Inactivos</option>
            </select>
          </FilterForm>
        </div>

        {personal.length === 0 ? (
          <EmptyState
            icon={<SearchX className="size-5" />}
            title="Sin colaboradores"
            description="Registra al primer colaborador del taller."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Documento</th>
                  <th>Nombre y apellidos</th>
                  <th>Cargo / Especialidad</th>
                  <th>Teléfono</th>
                  <th>Cumpleaños</th>
                  <th>Asistencia hoy</th>
                  <th>Modalidad</th>
                  <th className="text-right">Destajo pendiente</th>
                  <th className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {personal.map((persona) => {
                  const asistencia = asistenciaMap.get(persona.id);
                  const estado = asistencia?.estado ?? "SIN_REGISTRAR";
                  const pendiente = pendienteMap.get(persona.id);
                  const cumple = new Date(persona.fechaNacimiento);
                  const cumpleHoy = cumple.getDate() === new Date().getDate() && cumple.getMonth() === new Date().getMonth();
                  return (
                    <tr key={persona.id}>
                      <td className="font-mono text-xs">{persona.numeroDocumento}</td>
                      <td>
                        <p className="font-medium">
                          {persona.nombres} {persona.apellidos}
                        </p>
                        <div className="mt-0.5 flex items-center gap-1.5">
                          <span className="text-xs text-on-surface-variant">{persona.tipoDocumento}</span>
                          {persona.activo ? (
                            <Badge tone="success">Activo</Badge>
                          ) : (
                            <Badge tone="neutral">Inactivo</Badge>
                          )}
                        </div>
                      </td>
                      <td>
                        <Badge tone="info">{persona.cargo}</Badge>
                      </td>
                      <td className="whitespace-nowrap text-sm">{persona.telefono}</td>
                      <td className="whitespace-nowrap text-xs">
                        <span className={cumpleHoy ? "font-semibold text-primary" : ""}>
                          {formatDateLong(persona.fechaNacimiento)}
                        </span>
                        {cumpleHoy ? <Cake className="ml-1 inline size-3.5 text-primary" /> : null}
                      </td>
                      <td>
                        <div className="flex flex-col gap-1">
                          <AsistenciaButtons personalId={persona.id} estado={estado} />
                          <span className="text-[10px] text-on-surface-variant">
                            {ESTADO_ASISTENCIA[estado as keyof typeof ESTADO_ASISTENCIA]?.label ?? estado}
                          </span>
                        </div>
                      </td>
                      <td className="text-xs text-on-surface-variant">
                        {persona.modalidadPago === "PLANILLA"
                          ? "Planilla"
                          : persona.modalidadPago === "DESTAJO"
                            ? "Destajo"
                            : "Mixto"}
                      </td>
                      <td className="text-right">
                        {pendiente ? (
                          <div>
                            <p className="font-semibold tabular-nums">{money(pendiente.total)}</p>
                            <p className="text-[10px] text-on-surface-variant">{pendiente.cantidad} servicios</p>
                          </div>
                        ) : (
                          <span className="text-xs text-on-surface-variant">—</span>
                        )}
                      </td>
                      <td>
                        <div className="flex items-center justify-end gap-1">
                          <PersonalFormModal
                            personal={{
                              id: persona.id,
                              tipoDocumento: persona.tipoDocumento,
                              numeroDocumento: persona.numeroDocumento,
                              nombres: persona.nombres,
                              apellidos: persona.apellidos,
                              cargo: persona.cargo,
                              telefono: persona.telefono,
                              fechaNacimiento: toDateInput(persona.fechaNacimiento),
                              direccion: persona.direccion,
                              modalidadPago: persona.modalidadPago,
                              activo: persona.activo,
                            }}
                          />
                          <DeleteButton
                            action={deletePersonal.bind(null, persona.id)}
                            entity={`a ${persona.nombres} ${persona.apellidos}`}
                            iconOnly
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
