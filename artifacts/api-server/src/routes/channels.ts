import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { channelsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/channels", async (_req, res) => {
  try {
    const channels = await db.select().from(channelsTable).orderBy(channelsTable.id);
    res.json(channels);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/channels/sync", async (req, res) => {
  try {
    const { channels } = req.body;
    if (!Array.isArray(channels)) return res.status(400).json({ error: "channels must be array" });

    for (const ch of channels) {
      await db.insert(channelsTable).values({
        id: ch.id,
        name: ch.name,
        hex: ch.hex,
      }).onConflictDoUpdate({
        target: channelsTable.id,
        set: { name: ch.name, hex: ch.hex },
      });
    }
    res.json({ ok: true, count: channels.length });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

router.patch("/channels/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const patch: Record<string, any> = {};
    if (req.body.name !== undefined) patch.name = req.body.name;
    if (req.body.hex !== undefined) patch.hex = req.body.hex;
    const [updated] = await db.update(channelsTable).set(patch).where(eq(channelsTable.id, id)).returning();
    if (!updated) return res.status(404).json({ error: "not found" });
    res.json(updated);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
