import sharp from "sharp";

function decodePayload(value) {
  const base64 = String(value || "").replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  return JSON.parse(Buffer.from(padded, "base64").toString("utf8"));
}

export default async function handler(req, res) {
  if (req.method !== "POST" && req.method !== "GET") {
    res.status(405).json({ error: "POST or GET required" });
    return;
  }

  try {
    let body = {};

    if (req.method === "POST") {
      body = req.body || {};
      if (typeof body === "string") body = JSON.parse(body);
    } else {
      body = decodePayload(req.query.k || "");
    }

    const images = Array.isArray(body.images) ? body.images : (Array.isArray(body.u) ? body.u : []);
    const frameId = String(body.frame || body.f || "");

    if (!images.length) {
      res.status(400).json({ error: "Missing images" });
      return;
    }

    const slots = /khung4_|my_4o_01|my_campha_02|my_hk_02/.test(frameId) ? 4
      : /^pb_khung3_/.test(frameId) ? 3 : 1;

    const downloaded = [];
    for (let i = 0; i < Math.min(images.length, slots); i++) {
      const response = await fetch(String(images[i]), { redirect: "follow" });
      if (!response.ok) throw new Error(`Image ${i + 1} fetch failed: ${response.status}`);
      downloaded.push(await response.arrayBuffer());
    }

    const width = 1080;
    const height = slots === 3 ? 720 : 1080;
    const composites = [];

    for (let i = 0; i < downloaded.length; i++) {
      let left = 0;
      let top = 0;
      let cellWidth = width;
      let cellHeight = height;

      if (slots === 3) {
        cellWidth = Math.floor(width / 3);
        left = i * cellWidth;
      } else if (slots === 4) {
        cellWidth = Math.floor(width / 2);
        cellHeight = Math.floor(height / 2);
        left = (i % 2) * cellWidth;
        top = Math.floor(i / 2) * cellHeight;
      }

      const resized = await sharp(downloaded[i])
        .rotate()
        .resize(cellWidth, cellHeight, { fit: "cover", position: "attention" })
        .jpeg({ quality: 92 })
        .toBuffer();

      composites.push({ input: resized, left, top });
    }

    const canvas = sharp({
      create: { width, height, channels: 3, background: "#ffffff" }
    });

    const output = await canvas.composite(composites).jpeg({ quality: 92 }).toBuffer();

    res.setHeader("Content-Type", "image/jpeg");
    res.setHeader("Cache-Control", "public, max-age=60");
    res.status(200).send(output);
  } catch (error) {
    res.status(500).json({ error: String(error.message || error) });
  }
}
