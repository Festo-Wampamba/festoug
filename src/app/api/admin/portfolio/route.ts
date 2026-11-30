import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { projects } from "@/lib/db/schema";
import { projectSchema } from "@/lib/validations";
import { asc } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { revalidateContent } from "@/lib/content";

export async function GET() {
  const session = await requireAdmin();
  if (session instanceof NextResponse) return session;

  const allProjects = await db.query.projects.findMany({
    orderBy: [asc(projects.sortOrder)],
  });

  return NextResponse.json(allProjects);
}

export async function POST(req: NextRequest) {
  const session = await requireAdmin();
  if (session instanceof NextResponse) return session;

  const body = await req.json();
  const result = projectSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json(
      { error: "Validation failed", details: result.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const [project] = await db.insert(projects).values(result.data).returning();
  revalidateContent("projects");
  return NextResponse.json(project, { status: 201 });
}
