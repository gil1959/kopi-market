import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getSystemConfig, saveSystemConfig } from "@/lib/settings";

export async function GET() {
  const config = await getSystemConfig();
  return NextResponse.json({ config });
}

export async function PATCH(req: NextRequest) {
  try {
    await requireAdmin("settings");
    const body = await req.json();
    const updated = await saveSystemConfig(body);
    return NextResponse.json({ config: updated });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal menyimpan pengaturan sistem.";
    return NextResponse.json({ error: msg }, { status: msg.startsWith("FORBIDDEN") ? 403 : 400 });
  }
}
