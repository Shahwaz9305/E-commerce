import { z } from "zod";
import { Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";

const MAX_PER_ITEM = 99;

const addItemSchema = z.object({
  productId: z.number().int().positive(),
  quantity: z.number().int().min(1).max(MAX_PER_ITEM).default(1),
});

const updateItemSchema = z.object({
  quantity: z.number().int().min(1).max(MAX_PER_ITEM),
});

function parseId(raw: string | string[] | undefined): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// Builds the cart response. Every handler below reuses it.
async function buildCart(userId: number) {
  const rows = await prisma.cartItem.findMany({
    where: { userId },
    include: {
      product: { select: { id: true, name: true, price: true, stock: true, imageUrl: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  const items = rows.map((row) => ({
    productId: row.productId,
    name: row.product.name,
    imageUrl: row.product.imageUrl,
    price: row.product.price,
    quantity: row.quantity,
    lineTotal: row.product.price * row.quantity,
    inStock: row.product.stock >= row.quantity,
  }));

  return {
    items,
    itemCount: items.reduce((sum, i) => sum + i.quantity, 0),
    subtotal: items.reduce((sum, i) => sum + i.lineTotal, 0),
  };
}

function stockMessage(stock: number) {
  return stock === 0 ? "Out of stock" : `Only ${stock} in stock`;
}

export async function getCart(req: Request, res: Response) {
  try {
    const userId = req.user!.userId;
    return res.status(200).json(await buildCart(userId));
  } catch (error) {
    console.error("Get cart error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
}

export async function addItem(req: Request, res: Response) {
  try {
    const userId = req.user!.userId;

    // 1. Validate
    const result = addItemSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({
        message: "Validation failed",
        errors: z.flattenError(result.error).fieldErrors,
      });
    }
    const { productId, quantity } = result.data;

    // 2. Product must exist
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { stock: true },
    });
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    // 3. Existing quantity in this user's cart (0 if none)
    const existing = await prisma.cartItem.findUnique({
      where: { userId_productId: { userId, productId } },
    });
    const newQuantity = (existing?.quantity ?? 0) + quantity;

    // 4. Stock and per-item limit apply to the TOTAL, not just this request
    if (newQuantity > product.stock) {
      return res.status(409).json({ message: stockMessage(product.stock) });
    }
    if (newQuantity > MAX_PER_ITEM) {
      return res.status(409).json({ message: `Maximum ${MAX_PER_ITEM} per item` });
    }

    // 5. Add, or increase the quantity if the row already exists
    await prisma.cartItem.upsert({
      where: { userId_productId: { userId, productId } },
      update: { quantity: { increment: quantity } },
      create: { userId, productId, quantity },
    });

    // 6. Return the full updated cart
    return res.status(201).json(await buildCart(userId));
  } catch (error) {
    console.error("Add item error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
}

export async function updateItem(req: Request, res: Response) {
  try {
    const userId = req.user!.userId;

    const productId = parseId(req.params.productId);
    if (productId === null) {
      return res.status(400).json({ message: "Invalid product id" });
    }

    const result = updateItemSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({
        message: "Validation failed",
        errors: z.flattenError(result.error).fieldErrors,
      });
    }
    const { quantity } = result.data;

    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { stock: true },
    });
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }
    if (quantity > product.stock) {
      return res.status(409).json({ message: stockMessage(product.stock) });
    }

    await prisma.cartItem.update({
      where: { userId_productId: { userId, productId } },
      data: { quantity },
    });

    return res.status(200).json(await buildCart(userId));
  } catch (error) {
    // P2025 = no cart row for this user and product
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return res.status(404).json({ message: "Item not in cart" });
    }
    console.error("Update item error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
}

export async function removeItem(req: Request, res: Response) {
  try {
    const userId = req.user!.userId;

    const productId = parseId(req.params.productId);
    if (productId === null) {
      return res.status(400).json({ message: "Invalid product id" });
    }

    // deleteMany doesn't throw when nothing matches, it returns a count
    const { count } = await prisma.cartItem.deleteMany({
      where: { userId, productId },
    });
    if (count === 0) {
      return res.status(404).json({ message: "Item not in cart" });
    }

    return res.status(200).json(await buildCart(userId));
  } catch (error) {
    console.error("Remove item error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
}

export async function clearCart(req: Request, res: Response) {
  try {
    const userId = req.user!.userId;
    await prisma.cartItem.deleteMany({ where: { userId } });
    return res.status(200).json(await buildCart(userId));
  } catch (error) {
    console.error("Clear cart error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
}