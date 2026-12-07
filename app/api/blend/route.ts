import { NextResponse } from "next/server";
import { blendTaste } from "@/lib/affinity";
import type { BlendInput } from "@/lib/affinity";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Partial<BlendInput>;
    const result = await blendTaste({
      nameA: body.nameA,
      nameB: body.nameB,
      genresA: Array.isArray(body.genresA) ? body.genresA.slice(0, 8) : [],
      genresB: Array.isArray(body.genresB) ? body.genresB.slice(0, 8) : [],
      lovedA: Array.isArray(body.lovedA) ? body.lovedA.slice(0, 3) : [],
      lovedB: Array.isArray(body.lovedB) ? body.lovedB.slice(0, 3) : [],
    });
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: "Blend failed.", detail: String(error) }, { status: 500 });
  }
}
