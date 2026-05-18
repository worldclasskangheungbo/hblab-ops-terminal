import app from "./app";
import { ensureMediaRoot } from "./lib/paths";

const rawPort = process.env["SHORTS_PORT"] || process.env["PORT"] || "8091";
const port = Number(rawPort);
if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid SHORTS_PORT value: "${rawPort}"`);
}

ensureMediaRoot();

app.listen(port, () => {
  console.log(`shorts-studio server listening on port ${port}`);
});
