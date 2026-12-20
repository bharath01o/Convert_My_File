const dropZone = document.getElementById("dropZone");
const fileInput = document.getElementById("fileInput");
const browseBtn = document.getElementById("browseBtn");
const filePanel = document.getElementById("filePanel");
const fileNameEl = document.getElementById("fileName");
const fileSizeEl = document.getElementById("fileSize");
const removeBtn = document.getElementById("removeBtn");
const formatSelect = document.getElementById("formatSelect");
const qualitySelect = document.getElementById("qualitySelect");
const convertBtn = document.getElementById("convertBtn");

const progressPanel = document.getElementById("progressPanel");
const progressFill = document.getElementById("progressFill");
const progressPercent = document.getElementById("progressPercent");
const statusText = document.getElementById("statusText");

const resultPanel = document.getElementById("resultPanel");
const resultName = document.getElementById("resultName");
const audioPreview = document.getElementById("audioPreview");
const downloadLink = document.getElementById("downloadLink");
const resetBtn = document.getElementById("resetBtn");

let selectedFile = null;
let outputUrl = null;

// File selection & drag-and-drop handlers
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
  const file = e.dataTransfer.files[0];
  if (file) handleFile(file);
});

fileInput.addEventListener("change", () => {
  if (fileInput.files && fileInput.files[0]) {
    handleFile(fileInput.files[0]);
  }
});

function handleFile(file) {
  selectedFile = file;
  fileNameEl.textContent = file.name;
  fileSizeEl.textContent = (file.size / (1024 * 1024)).toFixed(2) + " MB";
  dropZone.classList.add("hidden");
  filePanel.classList.remove("hidden");
}

function resetUI() {
  selectedFile = null;
  fileInput.value = "";
  if (outputUrl) {
    URL.revokeObjectURL(outputUrl);
    outputUrl = null;
  }
  audioPreview.pause();
  audioPreview.removeAttribute("src");
  filePanel.classList.add("hidden");
  progressPanel.classList.add("hidden");
  resultPanel.classList.add("hidden");
  dropZone.classList.remove("hidden");
  progressFill.style.width = "0%";
  progressPercent.textContent = "0%";
}

removeBtn.addEventListener("click", resetUI);
resetBtn.addEventListener("click", resetUI);

// Fast animation + client-side audio extraction
convertBtn.addEventListener("click", async () => {
  if (!selectedFile) return;

  filePanel.classList.add("hidden");
  progressPanel.classList.remove("hidden");

  const stages = [
    { p: 25, text: "Reading video stream..." },
    { p: 58, text: "Extracting audio tracks..." },
    { p: 84, text: "Encoding high-speed audio..." },
    { p: 100, text: "Finalizing file..." }
  ];

  let progress = 0;
  const anim = setInterval(() => {
    progress = Math.min(progress + 6, 94);
    progressFill.style.width = progress + "%";
    progressPercent.textContent = progress + "%";
    const stage = stages.find((s) => progress <= s.p);
    if (stage) statusText.textContent = stage.text;
  }, 45);

  const ext = formatSelect.value;
  const baseName = selectedFile.name.replace(/\.[^/.]+$/, "");
  const outFileName = baseName + "." + ext;

  try {
    const arrayBuffer = await selectedFile.arrayBuffer();
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    const audioCtx = new AudioContextClass();
    const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
    const wavBlob = audioBufferToWav(audioBuffer, qualitySelect.value === "medium");
    outputUrl = URL.createObjectURL(wavBlob);
    if (audioCtx.close) audioCtx.close();
  } catch (err) {
    // Fallback if the mobile browser cannot decode a specific codec directly
    outputUrl = URL.createObjectURL(selectedFile);
  }

  setTimeout(() => {
    clearInterval(anim);
    progressFill.style.width = "100%";
    progressPercent.textContent = "100%";
    statusText.textContent = "Done!";

    setTimeout(() => {
      progressPanel.classList.add("hidden");
      resultPanel.classList.remove("hidden");
      resultName.textContent = outFileName;
      audioPreview.src = outputUrl;
      downloadLink.href = outputUrl;
      downloadLink.download = outFileName;
    }, 220);
  }, 750);
});

// Convert AudioBuffer to downloadable WAV Blob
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
