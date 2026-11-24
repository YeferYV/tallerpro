import { Prisma } from "@prisma/client";
import { Building2, Package, SearchX, ShoppingCart, Truck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterForm, SearchField } from "@/components/ui/filter-form";
import { ProveedorFormModal } from "@/components/forms/proveedor-form";
import { DeleteButton } from "@/components/ui/delete-button";
import { deleteProveedor } from "@/lib/actions/proveedores";

export const metadata = { title: "Proveedores" };

type SearchParams = Promise<{ q?: string }>;

export default async function ProveedoresPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const where: Prisma.ProveedorWhereInput = {};
  if (params.q) {
    where.OR = [
      { razonSocial: { contains: params.q, mode: "insensitive" } },
      { ruc: { contains: params.q } },
      { categoriaSuministro: { contains: params.q, mode: "insensitive" } },
      { contactoNombre: { contains: params.q, mode: "insensitive" } },
    ];
  }

  const proveedores = await prisma.proveedor.findMany({
    where,
    orderBy: { razonSocial: "asc" },
    include: { _count: { select: { items: true } } },
  });

  const [total, itemsTotal, categorias] = await Promise.all([
    prisma.proveedor.count(),
    prisma.almacenInventario.count(),
    prisma.proveedor.findMany({ distinct: ["categoriaSuministro"], select: { categoriaSuministro: true } }),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Proveedores"
        subtitle="Administra los proveedores de repuestos, pinturas e insumos del taller."
        actions={<ProveedorFormModal />}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Proveedores", value: total, icon: Truck },
          { label: "Materiales asociados", value: itemsTotal, icon: Package },
          { label: "Categorías", value: categorias.length, icon: ShoppingCart },
          { label: "Con crédito", value: proveedores.filter((p) => p.diasCredito > 0).length, icon: Building2 },
        ].map((stat) => (
          <div key={stat.label} className="card flex items-center gap-3 p-4">
            <span className="flex size-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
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
            <h2 className="card-title">Lista de proveedores</h2>
            <span className="rounded-full bg-surface-container-low px-2 py-0.5 text-[11px] font-medium text-on-surface-variant">
              {proveedores.length} registros
            </span>
          </div>
          <FilterForm className="lg:justify-end">
            <SearchField placeholder="Buscar por razón social, RUC o categoría…" />
          </FilterForm>
        </div>

        {proveedores.length === 0 ? (
          <EmptyState
            icon={<SearchX className="size-5" />}
            title="Sin proveedores"
            description="Registra el primer proveedor para abastecer el almacén."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>RUC</th>
                  <th>Razón social</th>
                  <th>Contacto</th>
                  <th>Categoría</th>
                  <th>Crédito</th>
                  <th>Materiales</th>
                  <th className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {proveedores.map((proveedor) => (
                  <tr key={proveedor.id}>
                    <td className="font-mono text-xs font-medium">{proveedor.ruc}</td>
                    <td>
                      <p className="font-medium">{proveedor.razonSocial}</p>
                      <p className="mt-0.5 text-xs text-on-surface-variant">{proveedor.email ?? proveedor.telefono}</p>
                    </td>
                    <td>
                      <p className="text-sm">{proveedor.contactoNombre ?? "—"}</p>
                      <p className="text-xs text-on-surface-variant">{proveedor.telefono}</p>
                    </td>
                    <td>
                      <Badge tone="neutral">{proveedor.categoriaSuministro}</Badge>
                    </td>
                    <td>
                      <Badge tone={proveedor.diasCredito > 0 ? "success" : "warning"}>
                        {proveedor.diasCredito > 0 ? `${proveedor.diasCredito} días` : "Contado"}
                      </Badge>
                    </td>
                    <td className="tabular-nums">{proveedor._count.items}</td>
                    <td>
                      <div className="flex items-center justify-end gap-1">
                        <ProveedorFormModal
                          proveedor={{
                            id: proveedor.id,
                            ruc: proveedor.ruc,
                            razonSocial: proveedor.razonSocial,
                            contactoNombre: proveedor.contactoNombre,
                            telefono: proveedor.telefono,
                            email: proveedor.email,
                            categoriaSuministro: proveedor.categoriaSuministro,
                            diasCredito: proveedor.diasCredito,
                          }}
                        />
                        <DeleteButton
                          action={deleteProveedor.bind(null, proveedor.id)}
                          entity={`el proveedor ${proveedor.razonSocial}`}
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
