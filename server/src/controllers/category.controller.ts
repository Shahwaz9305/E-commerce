import { z } from "zod";
import { Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";

const categorySchema = z.object({
  name: z.string().trim().min(2, "Category name must be at least 2 characters"),
});

export async function createCategory(req: Request, res: Response) {
  try {
    // 1. Validate
    const result = categorySchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({
        message: "Validation failed",
        errors: z.flattenError(result.error).fieldErrors,
      });
    }
    const { name } = result.data;

    // 2. Build the slug
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    if (!slug) {
      return res
        .status(400)
        .json({ message: "Category name must contain letters or numbers" });
    }

    // 3 & 4. Create it, then respond
    const category = await prisma.category.create({ data: { name, slug } });
    return res.status(201).json(category);
  } catch (error) {
    // P2002 = unique constraint violation (name or slug already exists)
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return res.status(409).json({ message: "Category already exists" });
    }
    console.error("Create category error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
}

export async function listCategories(_req: Request, res: Response) {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true },
    });
    return res.status(200).json(categories);
  } catch (error) {
    console.error("List categories error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
}