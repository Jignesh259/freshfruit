import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import AuditLog from "@/models/AuditLog";
import { getClientIp } from "@/lib/utils";

export async function logAudit({
  actor,
  actorEmail,
  action,
  entity,
  entityId,
  meta,
  req,
}: {
  actor?: string;
  actorEmail?: string;
  action: string;
  entity?: string;
  entityId?: string;
  meta?: Record<string, unknown>;
  req?: NextRequest;
}) {
  try {
    await dbConnect();
    await AuditLog.create({
      actor: actor || undefined,
      actorEmail,
      action,
      entity,
      entityId,
      meta,
      ip: req ? getClientIp(req.headers) : undefined,
      userAgent: req ? req.headers.get("user-agent") || undefined : undefined,
    });
  } catch (err) {
    console.error("[AuditLog error]", err);
  }
}
