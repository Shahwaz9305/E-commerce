import bcrypt from "bcrypt";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const categoryNames = ["T-Shirts", "Shoes", "Accessories"];

async function main() {
  // Admin user
  const email = "admin@example.com";
  const passwordHash = await bcrypt.hash("Admin@12345", 10);
  await prisma.user.upsert({
    where: { email },
    update: { role: "ADMIN" },
    create: { name: "Admin", email, passwordHash, role: "ADMIN" },
  });

  // Categories
  const categories = [];
  for (const name of categoryNames) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    categories.push(
      await prisma.category.upsert({
        where: { slug },
        update: {},
        create: { name, slug },
      })
    );
  }

  // Products (only if the table is empty, so reruns don't duplicate)
const TARGET = 60;
const existing = await prisma.product.count();

if (existing < TARGET) {
  const products = Array.from({ length: TARGET - existing }, (_, i) => {
    const n = existing + i + 1;
    const category = categories[n % categories.length];
    return {
      name: `${category.name.replace(/s$/, "")} Model ${n}`,
      description: `Sample ${category.name.toLowerCase()} product number ${n} for testing.`,
      price: (499 + n * 150) * 100, // paise
      stock: 5 + n,
      categoryId: category.id,
    };
  });
  await prisma.product.createMany({ data: products });
}

  console.log("Seed complete");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());