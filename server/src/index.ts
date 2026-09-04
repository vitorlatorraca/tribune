import "./lib/env.js";
import { createApp } from "./app.js";

const port = Number(process.env.PORT ?? 3010);
const app = createApp();

app.listen(port, () => {
  console.log(`Tribune API listening on http://localhost:${port}`);
});
