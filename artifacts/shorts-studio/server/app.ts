import express, { type Express } from "express";
import cors from "cors";
import shortsRouter from "./routes/shorts";

const app: Express = express();

app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

app.get("/api/healthz", (_req, res) => {
  res.json({ ok: true, service: "shorts-studio" });
});

app.use("/api", shortsRouter);
app.use(shortsRouter); // also exposes /media/shorts/*

export default app;
