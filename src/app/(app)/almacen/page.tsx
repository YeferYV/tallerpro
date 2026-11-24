import { Prisma } from "@prisma/client";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Boxes, PackageX, SearchX, TrendingUp } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterForm, SearchField } from "@/components/ui/filter-form";
import { ItemFormModal } from "@/components/forms/item-form";
import { MovimientoFormModal } from "@/components/forms/movimiento-form";
import { DeleteButton } from "@/components/ui/delete-button";
import { deleteItem } from "@/lib/actions/almacen";
import { formatDate, money, num, TIPO_MOVIMIENTO_LABEL } from "@/lib/format";
import { cn } from "@/lib/cn";

export const metadata = { title: "Almacén" };

type SearchParams = Promise<{ q?: string; tipo?: string; bajo?: string }>;

export default async function AlmacenPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const where: Prisma.AlmacenInventarioWhereInput = {};
  if (params.q) {
    where.OR = [
      { descripcion: { contains: params.q, mode: "insensitive" } },
      { codigoSku: { contains: params.q, mode: "insensitive" } },
      { marca: { contains: params.q, mode: "insensitive" } },
    ];
  }
  if (params.tipo) where.tipo = params.tipo as Prisma.AlmacenInventarioWhereInput["tipo"];

  const [allItems, proveedores, movimientos, stockValue] = await Promise.all([
    prisma.almacenInventario.findMany({
      where,
      orderBy: { codigoSku: "asc" },
      include: { proveedor: true },
    }),
    prisma.proveedor.findMany({ orderBy: { razonSocial: "asc" } }),
    prisma.movimientoAlmacen.findMany({
      orderBy: { fecha: "desc" },
      take: 12,
      include: {
        item: true,
        responsable: true,
      },
    }),
    prisma.almacenInventario.findMany({ select: { stockActual: true, stockMinimo: true, precioCosto: true } }),
  ]);

  const items = params.bajo === "1" ? allItems.filter((item) => item.stockActual <= item.stockMinimo) : allItems;
  const totalValue = stockValue.reduce((acc, item) => acc + item.stockActual * num(item.precioCosto), 0);
  const lowStockCount = stockValue.filter((item) => item.stockActual <= item.stockMinimo).length;

  const proveedorOptions = proveedores.map((proveedor) => ({
    id: proveedor.id,
    razonSocial: proveedor.razonSocial,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Almacén"
        subtitle="Administra materiales, repuestos, existencias y movimientos del taller."
        actions={<ItemFormModal proveedores={proveedorOptions} />}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "SKUs registrados", value: allItems.length, icon: Boxes, accent: "bg-blue-50 text-blue-600" },
          { label: "Valor del inventario", value: money(totalValue), icon: TrendingUp, accent: "bg-emerald-50 text-emerald-600" },
          { label: "Bajo stock mínimo", value: lowStockCount, icon: PackageX, accent: "bg-amber-50 text-amber-600" },
          { label: "Movimientos recientes", value: movimientos.length, icon: ArrowLeftRight, accent: "bg-slate-100 text-slate-600" },
        ].map((stat) => (
          <div key={stat.label} className="card flex items-center gap-3 p-4">
            <span className={cn("flex size-9 items-center justify-center rounded-lg", stat.accent)}>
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
            <h2 className="card-title">Lista de materiales</h2>
            <span className="rounded-full bg-surface-container-low px-2 py-0.5 text-[11px] font-medium text-on-surface-variant">
              {items.length} registros
            </span>
            {params.bajo === "1" ? <Badge tone="warning">Solo bajo stock</Badge> : null}
          </div>
          <FilterForm className="lg:justify-end">
            <SearchField placeholder="Buscar por código, material o marca…" />
            <select name="tipo" defaultValue={params.tipo ?? ""} className="select h-9 w-36 text-sm">
              <option value="">Todos los tipos</option>
              <option value="MATERIAL">Material</option>
              <option value="REPUESTO">Repuesto</option>
              <option value="HERRAMIENTA">Herramienta</option>
            </select>
            <select name="bajo" defaultValue={params.bajo ?? ""} className="select h-9 w-40 text-sm">
              <option value="">Todo el stock</option>
              <option value="1">Bajo stock mínimo</option>
            </select>
          </FilterForm>
        </div>

        {items.length === 0 ? (
          <EmptyState
            icon={<SearchX className="size-5" />}
            title="Sin materiales"
            description="Ajusta los filtros o registra un nuevo material en el almacén."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Material</th>
                  <th>Clasificación</th>
                  <th>Proveedor</th>
                  <th className="text-right">Físico</th>
                  <th className="text-right">Reservado</th>
                  <th className="text-right">Disponible</th>
                  <th>P. venta</th>
                  <th className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const disponible = item.stockActual - item.stockReservado;
                  const low = item.stockActual <= item.stockMinimo;
                  return (
                    <tr key={item.id}>
                      <td className="font-mono text-xs font-semibold text-on-surface-variant">{item.codigoSku}</td>
                      <td>
                        <p className="font-medium">{item.descripcion}</p>
                        <p className="mt-0.5 text-xs text-on-surface-variant">
                          {item.marca} · {item.unidadMedida}
                        </p>
                      </td>
                      <td>
                        <div className="flex flex-col gap-1">
                          <Badge tone={item.clasificacion === "ORIGINAL" ? "info" : "neutral"}>
                            {item.clasificacion === "SEGUNDO_USO"
                              ? "Segundo uso"
                              : item.clasificacion.charAt(0) + item.clasificacion.slice(1).toLowerCase()}
                          </Badge>
                          <span className="text-[10px] text-on-surface-variant">{item.tipo}</span>
                        </div>
                      </td>
                      <td className="max-w-[180px] truncate text-xs text-on-surface-variant">
                        {item.proveedor.razonSocial}
                      </td>
                      <td className={cn("text-right font-semibold tabular-nums", low && "text-amber-600")}>
                        {item.stockActual}
                        {low ? <span className="ml-1 text-[9px] font-bold uppercase">bajo</span> : null}
                      </td>
                      <td className="text-right tabular-nums text-on-surface-variant">{item.stockReservado}</td>
                      <td className="text-right font-semibold tabular-nums text-emerald-700">{disponible}</td>
                      <td className="whitespace-nowrap font-medium tabular-nums">{money(item.precioVenta)}</td>
                      <td>
                        <div className="flex items-center justify-end gap-1">
                          <MovimientoFormModal
                            item={{
                              id: item.id,
                              codigoSku: item.codigoSku,
                              descripcion: item.descripcion,
                              stockActual: item.stockActual,
                              unidadMedida: item.unidadMedida,
                            }}
                          />
                          <ItemFormModal
                            proveedores={proveedorOptions}
                            item={{
                              id: item.id,
                              codigoSku: item.codigoSku,
                              descripcion: item.descripcion,
                              marca: item.marca,
                              tipo: item.tipo,
                              clasificacion: item.clasificacion,
                              abastecimiento: item.abastecimiento,
                              proveedorId: item.proveedorId,
                              unidadMedida: item.unidadMedida,
                              stockActual: item.stockActual,
                              stockMinimo: item.stockMinimo,
                              precioCosto: num(item.precioCosto),
                              margenGananciaPorc: num(item.margenGananciaPorc),
                            }}
                          />
                          <DeleteButton
                            action={deleteItem.bind(null, item.id)}
                            entity={`el material ${item.codigoSku}`}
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

      <section className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-outline-variant px-5 py-4">
          <h2 className="card-title">Movimientos de almacén</h2>
          <span className="text-xs text-on-surface-variant">Últimos 12 movimientos</span>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Código</th>
                <th>Material</th>
                <th>Tipo de movimiento</th>
                <th className="text-right">Cantidad</th>
                <th>Referencia</th>
                <th>Responsable</th>
              </tr>
            </thead>
            <tbody>
              {movimientos.map((movimiento) => {
                const entrada = movimiento.tipo === "ENTRADA" || movimiento.tipo === "DEVOLUCION";
                return (
                  <tr key={movimiento.id}>
                    <td className="whitespace-nowrap text-xs">{formatDate(movimiento.fecha)}</td>
                    <td className="font-mono text-xs">{movimiento.item.codigoSku}</td>
                    <td className="max-w-[260px] truncate text-sm">{movimiento.item.descripcion}</td>
                    <td>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 text-xs font-medium",
                          entrada ? "text-emerald-700" : "text-slate-600",
                        )}
                      >
                        {entrada ? <ArrowDownLeft className="size-3.5" /> : <ArrowUpRight className="size-3.5" />}
                        {TIPO_MOVIMIENTO_LABEL[movimiento.tipo]}
                      </span>
                    </td>
                    <td className={cn("text-right font-semibold tabular-nums", entrada ? "text-emerald-700" : "text-slate-700")}>
                      {entrada ? "+" : movimiento.tipo === "AJUSTE" ? "" : "−"}
                      {movimiento.cantidad}
                    </td>
                    <td className="font-mono text-xs text-on-surface-variant">{movimiento.referencia ?? "—"}</td>
                    <td className="text-xs text-on-surface-variant">
                      {movimiento.responsable?.nombreCompleto ?? "Sistema"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

