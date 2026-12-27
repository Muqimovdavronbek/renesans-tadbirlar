"use strict";

/**
 * Lightweight, safe multipart/form-data and JSON body parser with magic-byte
 * validation and strict size ceilings (zero external dependencies).
 */

function readBodyBuffer(req, maxBytes = 20 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", chunk => {
      total += chunk.length;
      if (total > maxBytes) {
        req.destroy();
        reject(Object.assign(new Error("Yuklangan ma'lumot hajmi ruxsat etilgan chegaradan oshdi."), { status: 413 }));
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function parseMultipart(buffer, contentType) {
  const match = /boundary=(?:"([^"]+)"|([^;\s]+))/i.exec(contentType || "");
  if (!match) {
    throw Object.assign(new Error("Noto'g'ri multipart formati."), { status: 400 });
  }
  const boundary = "--" + (match[1] || match[2]);
  const boundaryBuf = Buffer.from(boundary);
  const fields = {};
  const files = {};

  let pos = buffer.indexOf(boundaryBuf);
  while (pos !== -1) {
    pos += boundaryBuf.length;
    if (buffer[pos] === 45 && buffer[pos + 1] === 45) break; // -- closing
    if (buffer[pos] === 13 && buffer[pos + 1] === 10) pos += 2;
    const headerEnd = buffer.indexOf(Buffer.from("\r\n\r\n"), pos);
    if (headerEnd === -1) break;
    const headerText = buffer.subarray(pos, headerEnd).toString("utf8");
    const bodyStart = headerEnd + 4;
    const nextBoundary = buffer.indexOf(boundaryBuf, bodyStart);
    if (nextBoundary === -1) break;
    let bodyEnd = nextBoundary;
    if (buffer[bodyEnd - 2] === 13 && buffer[bodyEnd - 1] === 10) bodyEnd -= 2;
    const partBody = buffer.subarray(bodyStart, bodyEnd);

    const nameMatch = /name="([^"]+)"/i.exec(headerText);
    const filenameMatch = /filename="([^"]*)"/i.exec(headerText);
    const typeMatch = /content-type:\s*([^\r\n;]+)/i.exec(headerText);

    if (nameMatch) {
      const fieldName = nameMatch[1];
      if (filenameMatch && filenameMatch[1] !== "") {
        files[fieldName] = {
          filename: filenameMatch[1].replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120),
          mimeType: (typeMatch ? typeMatch[1].trim().toLowerCase() : "application/octet-stream"),
          buffer: partBody,
          size: partBody.length
        };
      } else if (!filenameMatch) {
        fields[fieldName] = partBody.toString("utf8");
      }
    }
    pos = nextBoundary;
  }
  return { fields, files };
}

function detectFileSignature(buf) {
  if (!buf || buf.length < 4) return null;
  if (buf.subarray(0, 5).toString("ascii") === "%PDF-") return { mime: "application/pdf", ext: ".pdf" };
  if (buf[0] === 0xFF && buf[1] === 0xD8 && buf[2] === 0xFF) return { mime: "image/jpeg", ext: ".jpg" };
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4E && buf[3] === 0x47) return { mime: "image/png", ext: ".png" };
  if (buf.length >= 12 && buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") {
    return { mime: "image/webp", ext: ".webp" };
  }
  if (buf.length >= 12 && buf.subarray(4, 8).toString("ascii") === "ftyp") return { mime: "video/mp4", ext: ".mp4" };
  if (buf[0] === 0x1A && buf[1] === 0x45 && buf[2] === 0xDF && buf[3] === 0xA3) return { mime: "video/webm", ext: ".webm" };
  return null;
}

async function parseRequestBody(req, maxBytes = 20 * 1024 * 1024) {
  const ct = String(req.headers["content-type"] || "");
  const buf = await readBodyBuffer(req, maxBytes);
  if (ct.includes("multipart/form-data")) {
    return parseMultipart(buf, ct);
  }
  if (!buf.length) return { fields: {}, files: {} };
  try {
    const parsed = JSON.parse(buf.toString("utf8"));
    return { fields: typeof parsed === "object" && parsed !== null ? parsed : {}, files: {} };
  } catch {
    throw Object.assign(new Error("JSON ma'lumoti noto'g'ri formatda."), { status: 400 });
  }
}

module.exports = { parseRequestBody, detectFileSignature };
