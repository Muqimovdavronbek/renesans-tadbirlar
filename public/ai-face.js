/* Renesans AI Face Vision Engine — Powered by locally bundled @vladmandic/face-api (ResNet-34 128-D) */
"use strict";

window.RenesansAI = (() => {
  let loadPromise = null;

  async function ensureModels(onStatus) {
    if (!window.faceapi) {
      throw new Error("AI yuz tanish moduli yuklanmadi. Sahifani yangilang.");
    }
    if (!loadPromise) {
      loadPromise = (async () => {
        onStatus?.("AI neyrotarmoq modellari yuklanmoqda...");
        await Promise.all([
          window.faceapi.nets.tinyFaceDetector.loadFromUri("/models"),
          window.faceapi.nets.faceLandmark68TinyNet.loadFromUri("/models"),
          window.faceapi.nets.faceRecognitionNet.loadFromUri("/models")
        ]);
      })().catch(err => {
        loadPromise = null;
        throw err;
      });
    }
    await loadPromise;
  }

  function loadImageFromBlob(blob) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Rasmni o‘qib bo‘lmadi.")); };
      img.src = url;
    });
  }

  async function detectFaces(blob, onStatus) {
    await ensureModels(onStatus);
    onStatus?.("AI rasmdagi yuzlarni aniqlamoqda...");
    const img = await loadImageFromBlob(blob);

    // Draw scaled canvas if image is huge so detection is fast and accurate
    const maxDim = 1280;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d").drawImage(img, 0, 0, w, h);

    const options = new window.faceapi.TinyFaceDetectorOptions({ inputSize: 512, scoreThreshold: 0.42 });
    const detections = await window.faceapi
      .detectAllFaces(canvas, options)
      .withFaceLandmarks(true)
      .withFaceDescriptors();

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

    return { width: w, height: h, faces };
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

  return { ensureModels, detectFaces, captureVideoFrame };
})();
