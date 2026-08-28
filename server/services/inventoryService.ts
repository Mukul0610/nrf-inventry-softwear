import { prisma } from "@/lib/db";
import { InventoryTxnType } from "@/lib/generated/prisma/client";
import { calculateWeightedAverageCost } from "@/lib/calculations/invoice";
import { toNumber } from "@/lib/format";
import { Prisma } from "@/lib/generated/prisma/client";

/**
 * Increase stock for a product variant (used by purchases, sale returns, opening stock)
 * Must be called within a Prisma transaction
 */
export async function increaseStock(
  tx: Prisma.TransactionClient,
  productVariantId: string,
  quantity: number,
  transactionType: InventoryTxnType,
  purchasePrice: number,
  referenceType?: string,
  referenceId?: string,
  userId?: string
) {
  // Get or create inventory record
  let inventory = await tx.inventory.findUnique({
    where: { productVariantId },
  });

  const previousQuantity = inventory?.currentStock ?? 0;
  const oldAvgCost = inventory ? toNumber(inventory.averageCost) : 0;

  // Calculate new weighted average cost
  const newAvgCost = calculateWeightedAverageCost(
    previousQuantity,
    oldAvgCost,
    quantity,
    purchasePrice
  );

  const newQuantity = previousQuantity + quantity;

  if (inventory) {
    inventory = await tx.inventory.update({
      where: { productVariantId },
      data: {
        currentStock: newQuantity,
        averageCost: newAvgCost,
      },
    });
  } else {
    inventory = await tx.inventory.create({
      data: {
        productVariantId,
        currentStock: newQuantity,
        averageCost: newAvgCost,
      },
    });
  }

  // Create inventory transaction record
  await tx.inventoryTransaction.create({
    data: {
      productVariantId,
      transactionType,
      quantity,
      previousQuantity,
      newQuantity,
      referenceType,
      referenceId,
      userId,
    },
  });

  return inventory;
}

/**
 * Decrease stock for a product variant (used by sales, purchase returns)
 * Must be called within a Prisma transaction
 */
export async function decreaseStock(
  tx: Prisma.TransactionClient,
  productVariantId: string,
  quantity: number,
  transactionType: InventoryTxnType,
  allowNegative: boolean = false,
  referenceType?: string,
  referenceId?: string,
  userId?: string
) {
  const inventory = await tx.inventory.findUnique({
    where: { productVariantId },
  });

  const previousQuantity = inventory?.currentStock ?? 0;

  if (!allowNegative && previousQuantity < quantity) {
    throw new Error(
      `Insufficient stock. Only ${previousQuantity} units available, but ${quantity} requested.`
    );
  }

  const newQuantity = previousQuantity - quantity;

  const updated = inventory
    ? await tx.inventory.update({
        where: { productVariantId },
        data: { currentStock: newQuantity },
      })
    : await tx.inventory.create({
        data: {
          productVariantId,
          currentStock: newQuantity,
          averageCost: 0,
        },
      });

  // Create inventory transaction record
  await tx.inventoryTransaction.create({
    data: {
      productVariantId,
      transactionType,
      quantity: -quantity,
      previousQuantity,
      newQuantity,
      referenceType,
      referenceId,
      userId,
    },
  });

  return updated;
}

/**
 * Get stock level for a product variant
 */
export async function getStockLevel(productVariantId: string) {
  const inventory = await prisma.inventory.findUnique({
    where: { productVariantId },
  });

  return {
    currentStock: inventory?.currentStock ?? 0,
    reservedStock: inventory?.reservedStock ?? 0,
    availableStock: (inventory?.currentStock ?? 0) - (inventory?.reservedStock ?? 0),
    averageCost: toNumber(inventory?.averageCost),
  };
}
