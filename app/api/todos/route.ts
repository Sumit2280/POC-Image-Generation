import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// GET all todos
export async function GET() {
  const todos = await prisma.todo.findMany({ orderBy: { createdAt: 'desc' } })
  return NextResponse.json(todos)
}

// POST new todo
export async function POST(req: Request) {
  const { title } = await req.json()
  if (!title) return NextResponse.json({ error: 'Title required' }, { status: 400 })
  const todo = await prisma.todo.create({ data: { title } })
  return NextResponse.json(todo)
}
