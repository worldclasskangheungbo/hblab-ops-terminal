import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { itemsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/items", async (_req, res) => {
  try {
    const items = await db.select().from(itemsTable).orderBy(itemsTable.date);
    const mapped = items.map(i => ({
      id: i.id,
      title: i.title,
      channel: i.channel,
      date: i.date,
      time: i.time,
      status: i.status,
      osmu: i.osmu,
      memo: i.memo,
      ytId: i.ytId || undefined,
      ytUrl: i.ytUrl || undefined,
      osmuGenerated: i.osmuGenerated,
      generatedMeta: i.generatedMeta || undefined,
      generatedScript: i.generatedScript || undefined,
      thumbnailUrl: i.thumbnailUrl || undefined,
      checklist: i.checklist || undefined,
    }));
    res.json(mapped);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/items", async (req, res) => {
  try {
    const body = req.body;
    const [item] = await db.insert(itemsTable).values({
      id: body.id,
      title: body.title,
      channel: body.channel,
      date: body.date,
      time: body.time || "18:00",
      status: body.status || "plan",
      osmu: body.osmu || "longform",
      memo: body.memo || "",
      ytId: body.ytId || null,
      ytUrl: body.ytUrl || null,
      osmuGenerated: body.osmuGenerated || false,
      generatedMeta: body.generatedMeta || null,
      generatedScript: body.generatedScript || null,
      thumbnailUrl: body.thumbnailUrl || null,
      checklist: body.checklist || null,
    }).returning();
    res.status(201).json(item);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.patch("/items/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const patch: Record<string, any> = {};
    const allowed = ["title", "channel", "date", "time", "status", "osmu", "memo", "ytId", "ytUrl", "osmuGenerated", "generatedMeta", "generatedScript", "thumbnailUrl", "checklist"];
    for (const k of allowed) {
      if (req.body[k] !== undefined) {
        const dbKey = k === "ytId" ? "ytId" : k === "ytUrl" ? "ytUrl" : k === "osmuGenerated" ? "osmuGenerated" : k === "generatedMeta" ? "generatedMeta" : k;
        patch[dbKey] = req.body[k];
      }
    }
    patch.updatedAt = new Date();
    const [updated] = await db.update(itemsTable).set(patch).where(eq(itemsTable.id, id)).returning();
    if (!updated) return res.status(404).json({ error: "not found" });
    res.json(updated);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.delete("/items/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const [deleted] = await db.delete(itemsTable).where(eq(itemsTable.id, id)).returning();
    if (!deleted) return res.status(404).json({ error: "not found" });
    res.json({ ok: true });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/items/sync", async (req, res) => {
  try {
    const { items } = req.body;
    if (!Array.isArray(items)) return res.status(400).json({ error: "items must be array" });

    for (const item of items) {
      await db.insert(itemsTable).values({
        id: item.id,
        title: item.title,
        channel: item.channel,
        date: item.date,
        time: item.time || "18:00",
        status: item.status || "plan",
        osmu: item.osmu || "longform",
        memo: item.memo || "",
        ytId: item.ytId || null,
        ytUrl: item.ytUrl || null,
        osmuGenerated: item.osmuGenerated || false,
        generatedMeta: item.generatedMeta || null,
        generatedScript: item.generatedScript || null,
        thumbnailUrl: item.thumbnailUrl || null,
        checklist: item.checklist || null,
      }).onConflictDoUpdate({
        target: itemsTable.id,
        set: {
          title: item.title,
          channel: item.channel,
          date: item.date,
          time: item.time || "18:00",
          status: item.status || "plan",
          osmu: item.osmu || "longform",
          memo: item.memo || "",
          ytId: item.ytId || null,
          ytUrl: item.ytUrl || null,
          osmuGenerated: item.osmuGenerated || false,
          generatedMeta: item.generatedMeta || null,
          generatedScript: item.generatedScript || null,
          thumbnailUrl: item.thumbnailUrl || null,
          checklist: item.checklist || null,
          updatedAt: new Date(),
        },
      });
    }
    res.json({ ok: true, count: items.length });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
