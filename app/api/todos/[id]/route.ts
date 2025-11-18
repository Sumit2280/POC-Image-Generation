import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// PUT (toggle completed)
export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  const numericId = Number(params.id);
  const todo = await prisma.todo.findUnique({ where: { id: numericId } });
  if (!todo) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const updated = await prisma.todo.update({
    where: { id: numericId },
    data: { completed: !todo.completed },
  });
  return NextResponse.json(updated);
}

// DELETE
export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  await prisma.todo.delete({ where: { id: Number(params.id) } });
  return NextResponse.json({ message: "Deleted" });
}
