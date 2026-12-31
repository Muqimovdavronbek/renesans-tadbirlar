/* Renesans AI Face Vision Engine — Powered by locally bundled @vladmandic/face-api (ResNet-34 128-D)
 * Hardened for GitHub Pages subpaths & mobile browsers (automatic WebGL -> CPU fallback + multi-pass detector).
 */
"use strict";

window.RenesansAI = (() => {
  let loadPromise = null;
  let activeBackend = "unknown";

  function getModelsBaseUri() {
    try {
      return new URL("models", document.baseURI).href.replace(/\/+$/, "");
    } catch {
      return "models";
    }
  }

  async function ensureTfBackend(forceCpu = false) {
    const tf = window.faceapi?.tf;
    if (!tf) return;
    try {
      if (forceCpu) {
        await tf.setBackend("cpu");
        await tf.ready();
        activeBackend = "cpu";
        return;
      }
      await tf.ready();
      activeBackend = tf.getBackend?.() || "webgl";
    } catch {
      try {
        await tf.setBackend("cpu");
        await tf.ready();
        activeBackend = "cpu";
      } catch {}
    }
  }

  async function ensureModels(onStatus) {
    if (!window.faceapi) {
      throw new Error("AI yuz tanish moduli yuklanmadi. Sahifani yangilang.");
    }
    if (!loadPromise) {
      loadPromise = (async () => {
        onStatus?.("AI neyrotarmoq modellari yuklanmoqda (birinchi marta ~8 MB)...");
        await ensureTfBackend(false);
        const modelsUri = getModelsBaseUri();
        await Promise.all([
          window.faceapi.nets.tinyFaceDetector.loadFromUri(modelsUri),
          window.faceapi.nets.faceLandmark68TinyNet.loadFromUri(modelsUri),
          window.faceapi.nets.faceRecognitionNet.loadFromUri(modelsUri)
        ]);
      })().catch(err => {
        loadPromise = null;
        throw new Error("AI modellarini yuklab bo‘lmadi (" + (err?.message || "tarmoq xatosi") + "). Internetni tekshirib qayta urining.");
      });
    }
    await loadPromise;
  }

  function loadImageFromBlob(blob) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Rasmni o‘qib bo‘lmadi. JPG, PNG yoki WebP tanlang.")); };
      img.src = url;
    });
  }

  async function runDetection(canvas, inputSize, scoreThreshold) {
    const options = new window.faceapi.TinyFaceDetectorOptions({ inputSize, scoreThreshold });
    return window.faceapi
      .detectAllFaces(canvas, options)
      .withFaceLandmarks(true)
      .withFaceDescriptors();
  }

  async function detectFaces(blob, onStatus) {
    await ensureModels(onStatus);
    onStatus?.("AI rasmdagi yuzlarni aniqlamoqda...");
    const img = await loadImageFromBlob(blob);

    // Keep canvas mobile-safe (max 960px prevents WebGL texture OOM on phones)
    const maxDim = 960;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d").drawImage(img, 0, 0, w, h);

    let detections = [];
    try {
      detections = await runDetection(canvas, 416, 0.38);
      if (detections.length === 0) {
        onStatus?.("Qo‘shimcha aniqlik bilan qayta tekshirilmoqda...");
        detections = await runDetection(canvas, 320, 0.28);
      }
    } catch {
      // Mobile Safari / WebGL failure -> automatic CPU fallback
      onStatus?.("Mobil CPU rejimiga o‘tilmoqda...");
      await ensureTfBackend(true);
      detections = await runDetection(canvas, 320, 0.3);
    }

    const faces = detections.map(d => {
      const b = d.detection.box;
      return {
        box: {
          x: Math.max(0, Math.min(1, b.x / w)),
          y: Math.max(0, Math.min(1, b.y / h)),
          w: Math.max(0.02, Math.min(1, b.width / w)),
          h: Math.max(0.02, Math.min(1, b.height / h))
        },
        score: Number(d.detection.score.toFixed(3)),
        descriptor: Array.from(d.descriptor).map(v => Number(v.toFixed(6)))
      };
    });

    return { width: w, height: h, faces, backend: activeBackend };
  }

  async function fileToResizedBase64(file, maxDim = 800) {
    const img = await loadImageFromBlob(file);
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d").drawImage(img, 0, 0, w, h);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.8);
    return { mimeType: "image/jpeg", base64: dataUrl.split(",")[1] || "" };
  }

  async function captureVideoFrame(videoEl) {
    const canvas = document.createElement("canvas");
    canvas.width = videoEl.videoWidth || 640;
    canvas.height = videoEl.videoHeight || 480;
    canvas.getContext("2d").drawImage(videoEl, 0, 0, canvas.width, canvas.height);
    return new Promise((resolve, reject) => {
      canvas.toBlob(blob => {
        if (!blob) reject(new Error("Kameradan kadr olib bo‘lmadi."));
        else resolve(new File([blob], "face-id.jpg", { type: "image/jpeg" }));
      }, "image/jpeg", 0.92);
    });
  }

  return { ensureModels, detectFaces, captureVideoFrame, fileToResizedBase64 };
})();
