import { z } from "zod";
import { Request, Response } from "express";
import { prisma } from "../lib/prisma";
import { Prisma } from "@prisma/client";

const productSchema = z.object({
  name: z.string().trim().min(2, "Product name must be at least 2 characters"),
  description: z.string().trim().min(10, "Description must be at least 10 characters"),
  price: z.number().int("Price must be a whole number (in paise)").positive("Price must be positive"),
  stock: z.number().int("Stock must be a whole number").min(0, "Stock cannot be negative"),
  imageUrl: z.url({ protocol: /^https?$/ }).optional(),
  categoryId: z.number().int().positive("Category ID must be a positive integer"),
});

const listQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(12),
    search: z.string().trim().min(1).optional(),
    categoryId: z.coerce.number().int().positive().optional(),
    minPrice: z.coerce.number().int().min(0).optional(),
    maxPrice: z.coerce.number().int().min(0).optional(),
    sort: z.enum(["price_asc", "price_desc", "newest"]).default("newest"),
  })
  .refine(
    (q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice,
    { message: "minPrice cannot be greater than maxPrice", path: ["minPrice"] }
  );


function parseId(raw: string | string[] | undefined): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function createProduct(req: Request, res: Response) {
  try {
    const result = productSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({
        message: "Validation failed",
        errors: z.flattenError(result.error).fieldErrors,
      });
    }
    const { categoryId } = result.data;

    const category = await prisma.category.findUnique({ where: { id: categoryId } });
    if (!category) {
      return res.status(400).json({ message: "Category not found" });
    }

    const product = await prisma.product.create({
      data: result.data,
      include: { category: true },
    });
    return res.status(201).json(product);
  } catch (error) {
    console.error("Create product error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
}

export async function getProduct(req: Request, res: Response) {
  try {
    const id = parseId(req.params.id);
    if (id === null) {
      return res.status(400).json({ message: "Invalid product id" });
    }

    const product = await prisma.product.findUnique({
      where: { id },
      include: { category: true },
    });
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }
    return res.status(200).json(product);
  } catch (error) {
    console.error("Get product error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
}

export async function updateProduct(req: Request, res: Response) {
  try {
    const id = parseId(req.params.id);
    if (id === null) {
      return res.status(400).json({ message: "Invalid product id" });
    }

    const result = productSchema.partial().safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({
        message: "Validation failed",
        errors: z.flattenError(result.error).fieldErrors,
      });
    }
    if (Object.keys(result.data).length === 0) {
      return res.status(400).json({ message: "No fields to update" });
    }

    // Only check the category if the client is actually changing it
    if (result.data.categoryId !== undefined) {
      const category = await prisma.category.findUnique({
        where: { id: result.data.categoryId },
      });
      if (!category) {
        return res.status(400).json({ message: "Category not found" });
      }
    }

    const product = await prisma.product.update({
      where: { id },
      data: result.data,
      include: { category: true },
    });
    return res.status(200).json(product);
  } catch (error) {
    // P2025 = the record to update doesn't exist
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return res.status(404).json({ message: "Product not found" });
    }
    console.error("Update product error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
}

export async function deleteProduct(req: Request, res: Response) {
  try {
    const id = parseId(req.params.id);
    if (id === null) {
      return res.status(400).json({ message: "Invalid product id" });
    }

    await prisma.product.delete({ where: { id } });
    return res.status(204).send();
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return res.status(404).json({ message: "Product not found" });
    }
    console.error("Delete product error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
}


export async function listProducts(req: Request, res: Response) {
  try {
    const result = listQuerySchema.safeParse(req.query);
    if (!result.success) {
      return res.status(400).json({
        message: "Invalid query parameters",
        errors: z.flattenError(result.error).fieldErrors,
      });
    }
    const { page, limit, search, categoryId, minPrice, maxPrice, sort } = result.data;

    // Build the filter only from what the client actually sent
    const where: Prisma.ProductWhereInput = {};
    if (search) where.name = { contains: search, mode: "insensitive" };
    if (categoryId !== undefined) where.categoryId = categoryId;
    if (minPrice !== undefined || maxPrice !== undefined) {
      where.price = { gte: minPrice, lte: maxPrice };
    }

    const orderByMap: Record<typeof sort, Prisma.ProductOrderByWithRelationInput> = {
      price_asc: { price: "asc" },
      price_desc: { price: "desc" },
      newest: { createdAt: "desc" },
    };

    const [items, total] = await Promise.all([
      prisma.product.findMany({
        where,
        orderBy: [orderByMap[sort], { id: "desc" }], // id breaks ties
        skip: (page - 1) * limit,
        take: limit,
        include: { category: true },
      }),
      prisma.product.count({ where }),
    ]);

    return res.status(200).json({
      items,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error("List products error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
}