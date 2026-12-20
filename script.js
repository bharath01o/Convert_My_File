if (window.pdfjsLib) {
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
}

// Powered by Bharath click reaction + Male Voice Speech
const poweredBadge = document.getElementById("poweredBadge");
const helloBubble = document.getElementById("helloBubble");
let bubbleTimer = null;

function getMaleVoice() {
  const voices = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
  if (!voices.length) return null;

  const maleKeywords = [
    "male",
    "david",
    "mark",
    "george",
    "daniel",
    "alex",
    "guy",
    "ravi",
    "rishi",
    "prabhat",
    "google uk english male",
    "microsoft david",
    "microsoft mark",
    "microsoft george"
  ];

  const englishVoices = voices.filter((v) => v.lang.toLowerCase().startsWith("en"));
  const pool = englishVoices.length ? englishVoices : voices;

  return (
    pool.find((v) => maleKeywords.some((k) => v.name.toLowerCase().includes(k))) ||
    pool[0]
  );
}

function speakGreeting() {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();

  const message = new SpeechSynthesisUtterance("Hello, you can convert your files here");
  message.lang = "en-US";
  const selectedVoice = getMaleVoice();
  if (selectedVoice) {
    message.voice = selectedVoice;
  }
  // Slightly deeper pitch for a clearer male tone
  message.pitch = 0.85;
  message.rate = 0.98;
  window.speechSynthesis.speak(message);
}

if ("speechSynthesis" in window) {
  window.speechSynthesis.getVoices();
  window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
}

if (poweredBadge && helloBubble) {
  poweredBadge.addEventListener("click", () => {
    poweredBadge.classList.remove("react");
    void poweredBadge.offsetWidth;
    poweredBadge.classList.add("react");

    helloBubble.classList.remove("hidden");
    speakGreeting();

    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => {
      helloBubble.classList.add("hidden");
    }, 3500);
  });
}

const tabAudio = document.getElementById("tabAudio");
const tabPdf = document.getElementById("tabPdf");
const tabDoc = document.getElementById("tabDoc");

const dropZone = document.getElementById("dropZone");
const dropIcon = document.getElementById("dropIcon");
const dropTitle = document.getElementById("dropTitle");
const dropDesc = document.getElementById("dropDesc");
const fileInput = document.getElementById("fileInput");
const browseBtn = document.getElementById("browseBtn");

const textPdfBox = document.getElementById("textPdfBox");
const pdfTextInput = document.getElementById("pdfTextInput");
const textToPdfBtn = document.getElementById("textToPdfBtn");

const filePanel = document.getElementById("filePanel");
const fileNameEl = document.getElementById("fileName");
const fileSizeEl = document.getElementById("fileSize");
const removeBtn = document.getElementById("removeBtn");

const audioOptions = document.getElementById("audioOptions");
const pdfOptions = document.getElementById("pdfOptions");
const docOptions = document.getElementById("docOptions");

const formatSelect = document.getElementById("formatSelect");
const qualitySelect = document.getElementById("qualitySelect");
const pdfPageSize = document.getElementById("pdfPageSize");
const pdfOrientation = document.getElementById("pdfOrientation");
const docFormat = document.getElementById("docFormat");
const docPageBreaks = document.getElementById("docPageBreaks");
const convertBtn = document.getElementById("convertBtn");

const progressPanel = document.getElementById("progressPanel");
const progressFill = document.getElementById("progressFill");
const progressPercent = document.getElementById("progressPercent");
const statusText = document.getElementById("statusText");

const resultPanel = document.getElementById("resultPanel");
const resultName = document.getElementById("resultName");
const audioPreview = document.getElementById("audioPreview");
const docPreview = document.getElementById("docPreview");
const downloadLink = document.getElementById("downloadLink");
const resetBtn = document.getElementById("resetBtn");

let currentMode = "audio";
let selectedFiles = [];
let outputUrl = null;

// Mode switching
tabAudio.addEventListener("click", () => switchMode("audio"));
tabPdf.addEventListener("click", () => switchMode("pdf"));
tabDoc.addEventListener("click", () => switchMode("doc"));

function switchMode(mode) {
  currentMode = mode;
  tabAudio.classList.toggle("active", mode === "audio");
  tabPdf.classList.toggle("active", mode === "pdf");
  tabDoc.classList.toggle("active", mode === "doc");
  resetUI();

  audioOptions.classList.add("hidden");
  pdfOptions.classList.add("hidden");
  docOptions.classList.add("hidden");
  textPdfBox.classList.add("hidden");

  if (mode === "audio") {
    fileInput.accept = "video/*,.mp4,.mov,.mkv,.webm,.avi";
    fileInput.multiple = false;
    dropIcon.textContent = "🎬";
    dropTitle.textContent = "Drag & drop your video here";
    dropDesc.textContent = "MP4, MOV, MKV, WebM, AVI • Processed locally";
    audioOptions.classList.remove("hidden");
  } else if (mode === "pdf") {
    fileInput.accept = "image/*,.txt,.md";
    fileInput.multiple = true;
    dropIcon.textContent = "📄";
    dropTitle.textContent = "Drag & drop images or text files";
    dropDesc.textContent = "JPG, PNG, WebP, TXT • Combine into a single PDF";
    pdfOptions.classList.remove("hidden");
    textPdfBox.classList.remove("hidden");
  } else {
    fileInput.accept = "application/pdf,.pdf";
    fileInput.multiple = false;
    dropIcon.textContent = "📝";
    dropTitle.textContent = "Drag & drop your PDF here";
    dropDesc.textContent = "Preserve layout in Word (.doc) or extract rows to Text (.txt)";
    docOptions.classList.remove("hidden");
  }
}

// File selection & drag-and-drop
browseBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  fileInput.click();
});
dropZone.addEventListener("click", () => fileInput.click());

dropZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropZone.classList.add("dragover");
});
dropZone.addEventListener("dragleave", () => {
  dropZone.classList.remove("dragover");
});
dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropZone.classList.remove("dragover");
  if (e.dataTransfer.files.length) {
    handleFiles(Array.from(e.dataTransfer.files));
  }
});

fileInput.addEventListener("change", () => {
  if (fileInput.files && fileInput.files.length) {
    handleFiles(Array.from(fileInput.files));
  }
});

function handleFiles(files) {
  selectedFiles = currentMode === "pdf" ? files : [files[0]];
  const totalBytes = selectedFiles.reduce((sum, f) => sum + f.size, 0);
  fileNameEl.textContent =
    selectedFiles.length === 1
      ? selectedFiles[0].name
      : `${selectedFiles.length} files selected`;
  fileSizeEl.textContent = (totalBytes / (1024 * 1024)).toFixed(2) + " MB";

  dropZone.classList.add("hidden");
  textPdfBox.classList.add("hidden");
  filePanel.classList.remove("hidden");
}

function resetUI() {
  selectedFiles = [];
  fileInput.value = "";
  if (outputUrl) {
    URL.revokeObjectURL(outputUrl);
    outputUrl = null;
  }
  audioPreview.pause();
  audioPreview.removeAttribute("src");
  audioPreview.classList.remove("hidden");
  docPreview.classList.add("hidden");
  docPreview.textContent = "";
  filePanel.classList.add("hidden");
  progressPanel.classList.add("hidden");
  resultPanel.classList.add("hidden");
  dropZone.classList.remove("hidden");
  if (currentMode === "pdf") {
    textPdfBox.classList.remove("hidden");
  }
  progressFill.style.width = "0%";
  progressPercent.textContent = "0%";
}

removeBtn.addEventListener("click", resetUI);
resetBtn.addEventListener("click", resetUI);

function runFastAnimation(stages, onComplete) {
  progressPanel.classList.remove("hidden");
  let progress = 0;
  const anim = setInterval(() => {
    progress = Math.min(progress + 7, 94);
    progressFill.style.width = progress + "%";
    progressPercent.textContent = progress + "%";
    const stage = stages.find((s) => progress <= s.p);
    if (stage) statusText.textContent = stage.text;
  }, 40);

  return () => {
    clearInterval(anim);
    progressFill.style.width = "100%";
    progressPercent.textContent = "100%";
    statusText.textContent = "Done!";
    setTimeout(onComplete, 220);
  };
}

// Convert Button Handler
convertBtn.addEventListener("click", async () => {
  if (!selectedFiles.length) return;
  filePanel.classList.add("hidden");

  if (currentMode === "audio") {
    await convertVideoToAudio(selectedFiles[0]);
  } else if (currentMode === "pdf") {
    await convertFilesToPdf(selectedFiles);
  } else {
    await convertPdfToDocument(selectedFiles[0]);
  }
});

// Direct Text -> PDF button
textToPdfBtn.addEventListener("click", async () => {
  const text = pdfTextInput.value.trim();
  if (!text) return;

  dropZone.classList.add("hidden");
  textPdfBox.classList.add("hidden");

  const finish = runFastAnimation(
    [
      { p: 35, text: "Formatting text layout..." },
      { p: 75, text: "Generating PDF pages..." },
      { p: 100, text: "Finalizing PDF..." }
    ],
    () => showResult("notes.pdf", { showAudio: false })
  );

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({
    orientation: pdfOrientation.value,
    format: pdfPageSize.value
  });
  const lines = doc.splitTextToSize(text, doc.internal.pageSize.getWidth() - 28);
  doc.text(lines, 14, 18);
  outputUrl = URL.createObjectURL(doc.output("blob"));

  setTimeout(finish, 600);
});

async function convertVideoToAudio(file) {
  const ext = formatSelect.value;
  const baseName = file.name.replace(/\.[^/.]+$/, "");
  const outFileName = baseName + "." + ext;

  const finish = runFastAnimation(
    [
      { p: 25, text: "Reading video stream..." },
      { p: 58, text: "Extracting audio tracks..." },
      { p: 84, text: "Encoding high-speed audio..." },
      { p: 100, text: "Finalizing file..." }
    ],
    () => showResult(outFileName, { showAudio: true })
  );

  try {
    const arrayBuffer = await file.arrayBuffer();
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    const audioCtx = new AudioContextClass();
    const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
    const wavBlob = audioBufferToWav(audioBuffer, qualitySelect.value === "medium");
    outputUrl = URL.createObjectURL(wavBlob);
    if (audioCtx.close) audioCtx.close();
  } catch (err) {
    outputUrl = URL.createObjectURL(file);
  }

  setTimeout(finish, 700);
}

async function convertFilesToPdf(files) {
  const baseName = files[0].name.replace(/\.[^/.]+$/, "");
  const outFileName = files.length === 1 ? `${baseName}.pdf` : "converted_files.pdf";

  const finish = runFastAnimation(
    [
      { p: 30, text: "Reading files..." },
      { p: 65, text: "Building PDF pages..." },
      { p: 90, text: "Optimizing document..." },
      { p: 100, text: "Finalizing PDF..." }
    ],
    () => showResult(outFileName, { showAudio: false })
  );

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({
    orientation: pdfOrientation.value,
    format: pdfPageSize.value
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 12;

  for (let i = 0; i < files.length; i++) {
    if (i > 0) doc.addPage();
    const file = files[i];

    if (file.type.startsWith("image/")) {
      const dataUrl = await readAsDataURL(file);
      const img = await loadImage(dataUrl);
      const ratio = Math.min(
        (pageWidth - margin * 2) / img.width,
        (pageHeight - margin * 2) / img.height
      );
      const w = img.width * ratio;
      const h = img.height * ratio;
      const x = (pageWidth - w) / 2;
      const y = (pageHeight - h) / 2;
      const imgFormat = file.type.includes("png") ? "PNG" : "JPEG";
      doc.addImage(dataUrl, imgFormat, x, y, w, h);
    } else {
      const text = await file.text();
      const lines = doc.splitTextToSize(text, pageWidth - margin * 2);
      doc.text(lines, margin, 18);
    }
  }

  outputUrl = URL.createObjectURL(doc.output("blob"));
  setTimeout(finish, 750);
}

async function convertPdfToDocument(file) {
  const ext = docFormat.value;
  const includeHeaders = docPageBreaks.value === "yes";
  const baseName = file.name.replace(/\.[^/.]+$/, "");
  const outFileName = `${baseName}.${ext}`;

  let previewText = "";
  const finish = runFastAnimation(
    [
      { p: 25, text: "Reading PDF pages..." },
      { p: 60, text: "Preserving layout, tables & images..." },
      { p: 88, text: "Building Word document..." },
      { p: 100, text: "Finalizing file..." }
    ],
    () => showResult(outFileName, { showAudio: false, previewText })
  );

  try {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

    if (ext === "doc") {
      // Exact visual conversion: renders each page with tables, photos & signatures intact
      const pageImages = [];
      for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
        const page = await pdf.getPage(pageNum);
        const viewport = page.getViewport({ scale: 2.0 });
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        canvas.width = viewport.width;
        canvas.height = viewport.height;

        await page.render({ canvasContext: ctx, viewport }).promise;
        const imgData = canvas.toDataURL("image/jpeg", 0.92);
        const header = includeHeaders
          ? `<p style="color:#666;font-size:10pt;margin:8pt 0 4pt;">Page ${pageNum} of ${pdf.numPages}</p>`
          : "";
        pageImages.push(
          `<div style="page-break-after:always;margin-bottom:12pt;">${header}<img src="${imgData}" style="width:100%;height:auto;display:block;" /></div>`
        );
      }

      const docHtml = `
        <html xmlns:o="urn:schemas-microsoft-com:office:office"
              xmlns:w="urn:schemas-microsoft-com:office:word"
              xmlns="http://www.w3.org/TR/REC-html40">
          <head>
            <meta charset="utf-8">
            <title>${baseName}</title>
            <style>
              body { margin: 0; padding: 12px; font-family: Arial, sans-serif; }
              img { max-width: 100%; height: auto; }
            </style>
          </head>
          <body>${pageImages.join("")}</body>
        </html>`;

      const blob = new Blob(["\ufeff", docHtml], { type: "application/msword" });
      outputUrl = URL.createObjectURL(blob);
      previewText = `Converted ${pdf.numPages} page(s) to Word (.doc) with tables, photos, and signatures preserved.`;
    } else {
      // Plain Text (.txt): groups text by Y-position so table rows stay on separate lines
      const chunks = [];
      for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
        const page = await pdf.getPage(pageNum);
        const content = await page.getTextContent();

        const items = content.items.slice().sort((a, b) => {
          const yDiff = b.transform[5] - a.transform[5];
          if (Math.abs(yDiff) > 4) return yDiff;
          return a.transform[4] - b.transform[4];
        });

        const lines = [];
        let currentLine = [];
        let lastY = null;

        for (const item of items) {
          const y = item.transform[5];
          if (lastY !== null && Math.abs(lastY - y) > 4) {
            lines.push(currentLine.join(" | "));
            currentLine = [];
          }
          if (item.str.trim()) currentLine.push(item.str.trim());
          lastY = y;
        }
        if (currentLine.length) lines.push(currentLine.join(" | "));

        const pageText = lines.join("\n");
        chunks.push(includeHeaders ? `--- Page ${pageNum} ---\n${pageText}` : pageText);
      }

      const extractedText = chunks.join("\n\n").trim() || "No selectable text found in this PDF.";
      const blob = new Blob([extractedText], { type: "text/plain;charset=utf-8" });
      outputUrl = URL.createObjectURL(blob);
      previewText = extractedText;
    }
  } catch (err) {
    previewText = "Could not process this PDF file.";
    outputUrl = URL.createObjectURL(new Blob([previewText], { type: "text/plain" }));
  }

  setTimeout(finish, 600);
}

function showResult(fileName, { showAudio = false, previewText = "" } = {}) {
  progressPanel.classList.add("hidden");
  resultPanel.classList.remove("hidden");
  resultName.textContent = fileName;
  downloadLink.href = outputUrl;
  downloadLink.download = fileName;

  if (showAudio) {
    audioPreview.classList.remove("hidden");
    audioPreview.src = outputUrl;
  } else {
    audioPreview.classList.add("hidden");
  }

  if (previewText) {
    docPreview.textContent =
      previewText.length > 600 ? previewText.slice(0, 600) + "..." : previewText;
    docPreview.classList.remove("hidden");
  } else {
    docPreview.classList.add("hidden");
  }
}

function readAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function audioBufferToWav(buffer, downsample) {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = downsample ? Math.floor(buffer.sampleRate / 2) : buffer.sampleRate;
  const step = downsample ? 2 : 1;
  const length = Math.floor(buffer.length / step);
  const bytesPerSample = 2;
  const dataLength = length * numChannels * bytesPerSample;
  const arrayBuffer = new ArrayBuffer(44 + dataLength);
  const view = new DataView(arrayBuffer);

  writeString(view, 0, "RIFF");
  view.setUint32(4, 36 + dataLength, true);
  writeString(view, 8, "WAVE");
  writeString(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * bytesPerSample, true);
  view.setUint16(32, numChannels * bytesPerSample, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, "data");
  view.setUint32(40, dataLength, true);

  let offset = 44;
  for (let i = 0; i < length; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      let sample = buffer.getChannelData(ch)[i * step] || 0;
      sample = Math.max(-1, Math.min(1, sample));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([view], { type: "audio/wav" });
}

function writeString(view, offset, str) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}
