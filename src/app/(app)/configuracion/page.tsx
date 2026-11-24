import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Building2,
  CreditCard,
  Landmark,
  Mail,
  Phone,
  ShieldCheck,
  Users,
} from "lucide-react";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { DeleteButton } from "@/components/ui/delete-button";
import {
  CuentaFormModal,
  EmpresaForm,
  UsuarioFormModal,
  UsuarioToggleButton,
} from "@/components/forms/configuracion-forms";
import { deleteCuenta, deleteUsuario } from "@/lib/actions/configuracion";
import { ROL_LABEL, num } from "@/lib/format";
import { cn } from "@/lib/cn";

export const metadata = { title: "Configuración" };

type SearchParams = Promise<{ tab?: string }>;

export default async function ConfiguracionPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const session = await auth();
  if (!session?.user) redirect("/login");
  const isAdmin = session.user.rol === "ADMINISTRADOR";
  const canManage = isAdmin || session.user.rol === "JEFE_TALLER";
  if (!canManage) redirect("/");

  const tab = params.tab === "usuarios" && isAdmin ? "usuarios" : "empresa";

  const [config, usuarios] = await Promise.all([
    prisma.configuracionEmpresa.findUnique({ where: { id: 1 }, include: { cuentas: true } }),
    isAdmin ? prisma.usuario.findMany({ orderBy: [{ activo: "desc" }, { nombreCompleto: "asc" }] }) : [],
  ]);

  const tabs = [
    { value: "empresa", label: "Información de la empresa", icon: Building2 },
    ...(isAdmin ? [{ value: "usuarios", label: "Gestión de usuarios", icon: Users }] : []),
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Configuración"
        subtitle="Administra los datos comerciales, cuentas bancarias y usuarios que tienen acceso al sistema."
        actions={
          <Badge tone={isAdmin ? "success" : "info"} dot>
            {isAdmin ? "Modo administrador" : "Modo jefe de taller"}
          </Badge>
        }
      />

      <div className="flex flex-wrap items-center gap-1 border-b border-outline-variant">
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.value;
          return (
            <Link
              key={item.value}
              href={`/configuracion?tab=${item.value}`}
              className={cn(
                "-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "border-primary text-primary"
                  : "border-transparent text-on-surface-variant hover:border-outline hover:text-on-surface",
              )}
            >
              <Icon className="size-4" /> {item.label}
            </Link>
          );
        })}
      </div>

      {tab === "empresa" ? (
        <div className="space-y-6">
          <section className="card overflow-hidden">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-outline-variant px-5 py-4 sm:px-6">
              <div>
                <h2 className="card-title">Información de la empresa</h2>
                <p className="mt-0.5 text-xs text-on-surface-variant">
                  Administra los datos comerciales y de contacto del taller.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-2.5 py-1.5 text-[11px] font-medium text-primary">
                <ShieldCheck className="size-3.5" /> Permiso de edición habilitado
              </span>
            </div>
            <div className="p-5 sm:p-6">
              <EmpresaForm
                empresa={
                  config
                    ? {
                        razonSocial: config.razonSocial,
                        ruc: config.ruc,
                        telefono: config.telefono,
                        email: config.email,
                        direccion: config.direccion,
                        logoUrl: config.logoUrl,
                        igvPorcentaje: num(config.igvPorcentaje),
                        moneda: config.moneda,
                      }
                    : null
                }
              />
            </div>
          </section>

          <section className="card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant px-5 py-4 sm:px-6">
              <div>
                <h2 className="card-title">Cuentas bancarias</h2>
                <p className="mt-0.5 text-xs text-on-surface-variant">
                  Cuentas registradas para cobros de facturas y transferencias de clientes.
                </p>
              </div>
              <CuentaFormModal />
            </div>

            {config?.cuentas.length ? (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Banco</th>
                      <th>Titular</th>
                      <th>Número de cuenta</th>
                      <th>Moneda</th>
                      <th className="text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {config.cuentas.map((cuenta) => (
                      <tr key={cuenta.id}>
                        <td>
                          <div className="flex items-center gap-2">
                            <span className="flex size-8 items-center justify-center rounded-lg bg-surface-container-low text-on-surface-variant">
                              <Landmark className="size-4" />
                            </span>
                            <span className="font-medium">{cuenta.banco}</span>
                          </div>
                        </td>
                        <td className="text-sm">{cuenta.titular}</td>
                        <td>
                          <p className="font-mono text-xs">{cuenta.numeroCuenta}</p>
                          {cuenta.cci ? (
                            <p className="mt-0.5 text-[10px] text-on-surface-variant">CCI: {cuenta.cci}</p>
                          ) : null}
                        </td>
                        <td>
                          <Badge tone={cuenta.moneda === "USD" ? "info" : "success"}>
                            {cuenta.moneda === "USD" ? "Dólares (US$)" : "Soles (S/)"}
                          </Badge>
                        </td>
                        <td>
                          <div className="flex justify-end">
                            <DeleteButton
                              action={deleteCuenta.bind(null, cuenta.id)}
                              entity={`la cuenta ${cuenta.banco}`}
                              iconOnly
                            />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="px-5 py-10 text-center text-sm text-on-surface-variant">
                Aún no hay cuentas bancarias registradas.
              </p>
            )}

            <div className="flex items-center gap-2 border-t border-outline-variant bg-surface/60 px-5 py-3 text-[11px] text-on-surface-variant">
              <CreditCard className="size-3.5" /> Los datos bancarios se muestran en las cotizaciones y
              documentos de cobro.
            </div>
          </section>
        </div>
      ) : null}

      {tab === "usuarios" ? (
        <div className="space-y-6">
          <section className="card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant px-5 py-4 sm:px-6">
              <div>
                <h2 className="card-title">Usuarios del sistema</h2>
                <p className="mt-0.5 text-xs text-on-surface-variant">
                  {usuarios.length} cuentas registradas · {usuarios.filter((u) => u.activo).length} activas
                </p>
              </div>
              <UsuarioFormModal trigger="primary" />
            </div>

            {usuarios.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-on-surface-variant">
                No hay usuarios registrados.
              </p>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Usuario</th>
                      <th>Contacto</th>
                      <th>Rol</th>
                      <th>Estado</th>
                      <th className="text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usuarios.map((usuario) => {
                      const isSelf = usuario.id === session.user.id;
                      return (
                        <tr key={usuario.id}>
                          <td>
                            <div className="flex items-center gap-3">
                              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-[11px] font-bold text-blue-700">
                                {usuario.nombreCompleto
                                  .split(" ")
                                  .filter(Boolean)
                                  .slice(0, 2)
                                  .map((part) => part[0]?.toUpperCase())
                                  .join("")}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate font-medium">
                                  {usuario.nombreCompleto}
                                  {isSelf ? (
                                    <span className="ml-1.5 rounded bg-blue-50 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-primary">
                                      Tú
                                    </span>
                                  ) : null}
                                </p>
                                <p className="truncate text-[11px] text-on-surface-variant">{usuario.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="text-xs text-on-surface-variant">
                            <p className="flex items-center gap-1.5">
                              <Mail className="size-3.5" /> {usuario.email}
                            </p>
                            {usuario.telefono ? (
                              <p className="mt-1 flex items-center gap-1.5">
                                <Phone className="size-3.5" /> {usuario.telefono}
                              </p>
                            ) : null}
                          </td>
                          <td>
                            <Badge tone={usuario.rol === "ADMINISTRADOR" ? "info" : "neutral"}>
                              {ROL_LABEL[usuario.rol] ?? usuario.rol}
                            </Badge>
                          </td>
                          <td>
                            <Badge tone={usuario.activo ? "success" : "neutral"} dot>
                              {usuario.activo ? "Activo" : "Inactivo"}
                            </Badge>
                          </td>
                          <td>
                            <div className="flex items-center justify-end gap-1">
                              <UsuarioFormModal
                                usuario={{
                                  id: usuario.id,
                                  nombreCompleto: usuario.nombreCompleto,
                                  email: usuario.email,
                                  rol: usuario.rol,
                                  telefono: usuario.telefono,
                                  activo: usuario.activo,
                                }}
                              />
                              <UsuarioToggleButton
                                usuarioId={usuario.id}
                                activo={usuario.activo}
                                isSelf={isSelf}
                              />
                              {isSelf ? null : (
                                <DeleteButton
                                  action={deleteUsuario.bind(null, usuario.id)}
                                  entity={`el usuario ${usuario.nombreCompleto}`}
                                  iconOnly
                                />
                              )}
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

          <section className="card p-5">
            <h2 className="card-title">Roles y permisos</h2>
            <p className="mt-1 text-xs text-on-surface-variant">
              El sistema aplica control de acceso según el rol. Solo los administradores pueden gestionar
              usuarios y cuentas bancarias.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {Object.entries(ROL_LABEL).map(([rol, label]) => (
                <div key={rol} className="rounded-lg border border-outline-variant/70 p-3">
                  <p className="text-sm font-semibold text-on-surface">{label}</p>
                  <p className="mt-0.5 text-[11px] text-on-surface-variant">
                    {rol === "ADMINISTRADOR"
                      ? "Acceso completo, gestión de usuarios y configuración."
                      : rol === "JEFE_TALLER"
                        ? "Operación, reportes y edición de la empresa."
                        : rol === "ASESOR"
                          ? "Clientes, cotizaciones y órdenes de trabajo."
                          : rol === "ALMACENERO"
                            ? "Inventario, proveedores y movimientos de almacén."
                            : "Órdenes asignadas, asistencia y destajos."}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}
