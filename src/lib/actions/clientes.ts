"use server";

import { prisma } from "@/lib/prisma";
import { actionError, actionOk, type ActionResult } from "@/lib/action-result";
import { clienteConVehiculoSchema, clienteSchema, idSchema, vehiculoSchema, zodErrors } from "@/lib/validation";
import { prismaMessage, refreshAll, requireSession } from "./helpers";

function normalizeCliente(formData: FormData) {
  const data = Object.fromEntries(formData);
  if (typeof data.email === "string") data.email = data.email.trim().toLowerCase();
  return data;
}

export async function createCliente(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requireSession();
  const parsed = clienteConVehiculoSchema.safeParse(normalizeCliente(formData));

  if (!parsed.success) {
    return actionError("Revisa los campos del cliente.", zodErrors(parsed.error));
  }

  const hasVehicle = Boolean(parsed.data.placa?.trim());
  let vehicleData: {
    placa: string;
    marca: string;
    modelo: string;
    anioFabricacion: number;
    color: string;
    vinChasis?: string;
    kilometrajeActual?: number;
  } | null = null;

  if (hasVehicle) {
    const vehicleParsed = vehiculoSchema.omit({ clienteId: true }).safeParse({
      placa: parsed.data.placa,
      marca: parsed.data.marca,
      modelo: parsed.data.modelo,
      anioFabricacion: parsed.data.anioFabricacion,
      color: parsed.data.color,
      kilometrajeActual: parsed.data.kilometrajeActual,
    });
    if (!vehicleParsed.success) {
      return actionError("Revisa los datos del vehículo.", zodErrors(vehicleParsed.error));
    }
    vehicleData = vehicleParsed.data;
  }

  try {
    const cliente = await prisma.$transaction(async (tx) => {
      const created = await tx.cliente.create({
        data: {
          tipoDocumento: parsed.data.tipoDocumento,
          numeroDocumento: parsed.data.numeroDocumento,
          nombreRazonSocial: parsed.data.nombreRazonSocial,
          telefono: parsed.data.telefono,
          email: parsed.data.email,
          direccion: parsed.data.direccion,
          aseguradoraConvenio: parsed.data.aseguradoraConvenio,
        },
      });

      if (vehicleData) {
        await tx.vehiculo.create({
          data: {
            clienteId: created.id,
            ...vehicleData,
          },
        });
      }

      return created;
    });

    refreshAll();
    return actionOk(`Cliente ${cliente.nombreRazonSocial} registrado correctamente.`, { id: cliente.id });
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo registrar el cliente."));
  }
}

export async function updateCliente(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requireSession();
  const idParsed = idSchema.safeParse(formData.get("id"));
  if (!idParsed.success) return actionError("Cliente inválido.");

  const parsed = clienteSchema.safeParse(normalizeCliente(formData));
  if (!parsed.success) {
    return actionError("Revisa los campos del cliente.", zodErrors(parsed.error));
  }

  try {
    await prisma.cliente.update({
      where: { id: idParsed.data },
      data: {
        tipoDocumento: parsed.data.tipoDocumento,
        numeroDocumento: parsed.data.numeroDocumento,
        nombreRazonSocial: parsed.data.nombreRazonSocial,
        telefono: parsed.data.telefono,
        email: parsed.data.email,
        direccion: parsed.data.direccion,
        aseguradoraConvenio: parsed.data.aseguradoraConvenio,
      },
    });
    refreshAll();
    return actionOk("Cliente actualizado correctamente.");
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo actualizar el cliente."));
  }
}

export async function deleteCliente(id: string): Promise<ActionResult> {
  await requireSession();
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return actionError("Cliente inválido.");

  try {
    const [ordenes, cotizaciones] = await Promise.all([
      prisma.ordenTrabajo.count({ where: { clienteId: parsed.data } }),
      prisma.cotizacion.count({ where: { clienteId: parsed.data } }),
    ]);

    if (ordenes > 0 || cotizaciones > 0) {
      return actionError(
        "No se puede eliminar el cliente porque tiene órdenes o cotizaciones registradas.",
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.vehiculo.deleteMany({ where: { clienteId: parsed.data } });
      await tx.cliente.delete({ where: { id: parsed.data } });
    });

    refreshAll();
    return actionOk("Cliente eliminado correctamente.");
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo eliminar el cliente."));
  }
}
