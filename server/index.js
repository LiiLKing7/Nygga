import express from "express";
import { createStats } from "./stats.js";

const app = express();
const port = Number(process.env.PORT || 3000);

app.use("/api/stats", createStats().router);
app.use(express.static("dist"));
app.listen(port, () => console.log(`Invite running on port ${port}`));
