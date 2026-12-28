import { db } from "@/lib/db";
import { products } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { NextResponse } from "next/server";
import { productSchema } from "@/lib/validations";
import { revalidateContent } from "@/lib/content";

// CREATE a new product
export async function POST(req: Request) {
  const session = await requireAdmin();
  if (session instanceof NextResponse) return session;

  const body = await req.json();

  // Validate input
  const result = productSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json(
      { error: "Validation failed", details: result.error.issues },
      { status: 400 }
    );
  }

  const data = result.data;

  // Check slug uniqueness
  const existing = await db.query.products.findFirst({
    where: eq(products.slug, data.slug),
  });
  if (existing) {
    return NextResponse.json(
      { error: "A product with this slug already exists." },
      { status: 409 }
    );
  }

  const [newProduct] = await db
    .insert(products)
    .values({
      name: data.name,
      slug: data.slug,
      description: data.description || null,
      price: data.price,
      category: data.category,
      variantId: data.variantId || null,
      downloadUrl: data.downloadUrl || null,
      previewUrl: data.previewUrl || null,
      thumbnailUrl: data.thumbnailUrl || null,
      screenshots: data.screenshots ?? [],
      availability: data.availability ?? "AVAILABLE",
      isActive: data.isActive ?? true,
    })
    .returning();
  revalidateContent("products");

  return NextResponse.json(newProduct, { status: 201 });
}
