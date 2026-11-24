"use server";

import { prisma } from "@/lib/prisma";
import { actionError, actionOk, type ActionResult } from "@/lib/action-result";
import { idSchema, itemSchema, movimientoSchema, zodErrors } from "@/lib/validation";
import { round2 } from "@/lib/format";
import { prismaMessage, refreshAll, requireSession } from "./helpers";

function itemData(formData: FormData) {
  return Object.fromEntries(formData);
}

export async function createItem(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await requireSession();
  const parsed = itemSchema.safeParse(itemData(formData));
  if (!parsed.success) {
    return actionError("Revisa los datos del material.", zodErrors(parsed.error));
  }

  const data = parsed.data;
  const precioVenta = data.precioVenta ?? round2(data.precioCosto * (1 + data.margenGananciaPorc / 100));

  try {
    const item = await prisma.$transaction(async (tx) => {
      const created = await tx.almacenInventario.create({
        data: {
          codigoSku: data.codigoSku,
          descripcion: data.descripcion,
          marca: data.marca,
          tipo: data.tipo,
          clasificacion: data.clasificacion,
          abastecimiento: data.abastecimiento,
          proveedorId: data.proveedorId,
          unidadMedida: data.unidadMedida,
          stockActual: data.stockActual,
          stockMinimo: data.stockMinimo,
          precioCosto: data.precioCosto,
          margenGananciaPorc: data.margenGananciaPorc,
          precioVenta,
        },
      });

      if (data.stockActual > 0) {
        await tx.movimientoAlmacen.create({
          data: {
            itemId: created.id,
            tipo: "ENTRADA",
            cantidad: data.stockActual,
            referencia: "STOCK-INICIAL",
            responsableId: user.id,
            observacion: "Carga inicial de inventario",
          },
        });
      }

      return created;
    });

    refreshAll();
    return actionOk(`Material ${item.codigoSku} registrado correctamente.`, { id: item.id });
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo registrar el material."));
  }
}

export async function updateItem(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  await requireSession();
  const idParsed = idSchema.safeParse(formData.get("id"));
  if (!idParsed.success) return actionError("Material inválido.");

  const parsed = itemSchema.safeParse(itemData(formData));
  if (!parsed.success) {
    return actionError("Revisa los datos del material.", zodErrors(parsed.error));
  }

  const data = parsed.data;
  const precioVenta = data.precioVenta ?? round2(data.precioCosto * (1 + data.margenGananciaPorc / 100));

  try {
    await prisma.almacenInventario.update({
      where: { id: idParsed.data },
      data: {
        codigoSku: data.codigoSku,
        descripcion: data.descripcion,
        marca: data.marca,
        tipo: data.tipo,
        clasificacion: data.clasificacion,
        abastecimiento: data.abastecimiento,
        proveedorId: data.proveedorId,
        unidadMedida: data.unidadMedida,
        stockMinimo: data.stockMinimo,
        precioCosto: data.precioCosto,
        margenGananciaPorc: data.margenGananciaPorc,
        precioVenta,
      },
    });
    refreshAll();
    return actionOk("Material actualizado correctamente.");
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo actualizar el material."));
  }
}

export async function deleteItem(id: string): Promise<ActionResult> {
  await requireSession();
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return actionError("Material inválido.");

  try {
    const usado = await prisma.ordenDetalleItem.count({ where: { itemId: parsed.data } });
    if (usado > 0) {
      return actionError("No se puede eliminar: el material ya fue usado en órdenes de trabajo.");
    }
    await prisma.almacenInventario.delete({ where: { id: parsed.data } });
    refreshAll();
    return actionOk("Material eliminado correctamente.");
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo eliminar el material."));
  }
}

export async function registrarMovimiento(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const user = await requireSession();
  const parsed = movimientoSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return actionError("Revisa los datos del movimiento.", zodErrors(parsed.error));
  }

  const { itemId, tipo, cantidad, referencia, observacion } = parsed.data;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const item = await tx.almacenInventario.findUnique({ where: { id: itemId } });
      if (!item) throw new Error("El material ya no existe.");

      let nuevoStock = item.stockActual;
      if (tipo === "ENTRADA" || tipo === "DEVOLUCION") nuevoStock += cantidad;
      if (tipo === "SALIDA_CONSUMO") {
        if (cantidad > item.stockActual) {
          throw new Error(`Stock insuficiente. Disponible: ${item.stockActual} ${item.unidadMedida}.`);
        }
        nuevoStock -= cantidad;
      }
      if (tipo === "AJUSTE") nuevoStock = cantidad;

      await tx.almacenInventario.update({
        where: { id: itemId },
        data: { stockActual: nuevoStock },
      });

      await tx.movimientoAlmacen.create({
        data: {
          itemId,
          tipo,
          cantidad,
          referencia,
          observacion,
          responsableId: user.id,
        },
      });

      return { codigo: item.codigoSku, nuevoStock, unidad: item.unidadMedida };
    });

    refreshAll();
    return actionOk(
      `Movimiento registrado. ${result.codigo} ahora tiene ${result.nuevoStock} ${result.unidad}.`,
    );
  } catch (error) {
    return actionError(prismaMessage(error, "No se pudo registrar el movimiento."));
  }
}
