import { FFmpeg } from "https://unpkg.com/@ffmpeg/ffmpeg@0.12.10/dist/esm/index.js";
import { toBlobURL } from "https://unpkg.com/@ffmpeg/util@0.12.2/dist/esm/index.js";

const $ = id => document.getElementById(id);
const app = { category:"image", files:[], outputs:[], ffmpeg:null, ffmpegPromise:null, busy:false };
const OUTPUT_DB = "convertly-ultra-files-v1";
// Cloudflare Worker used as a CORS-assisted fetch for approved public media hosts.
const CLOUDFLARE_WORKER_URL = "https://convertly-media.ksbharath858.workers.dev/";
const definitions = {
 image:{eyebrow:"IMAGE LAB",title:"Image converter",description:"Convert images while preserving as much visual quality as the output format allows.",accept:"JPG, JPEG, PNG, WEBP, BMP, GIF",input:"image/*",formats:[["png","PNG — lossless"],["webp","WebP — efficient"],["jpg","JPEG — compatible"],["avif","AVIF — modern, browser-dependent"]],hint:"PNG is lossless and preserves transparency. WebP or AVIF can reduce file size, but lossy settings may change image detail."},
 document:{eyebrow:"DOCUMENT DESK",title:"Document converter",description:"Convert text-based PDF and Office documents. Complex layouts may need specialist desktop software.",accept:"PDF, DOCX, TXT, CSV, XLSX",input:".pdf,.docx,.txt,.csv,.xlsx",formats:[["pdf","PDF"],["docx","Word DOCX"],["txt","Plain text"],["csv","CSV spreadsheet"],["xlsx","Excel XLSX"]],hint:"Text extraction and document generation are supported. Original page layout, embedded media and advanced formatting may not be preserved."},
 audio:{eyebrow:"AUDIO STUDIO",title:"Audio converter",description:"Convert audio between common formats with high-quality encoding options.",accept:"MP3, WAV, M4A, AAC, OGG, FLAC",input:"audio/*",formats:[["wav","WAV — uncompressed PCM"],["flac","FLAC — lossless"],["mp3","MP3 — widely compatible"],["aac","AAC"],["ogg","OGG Vorbis"],["m4a","M4A audio"]],hint:"WAV and FLAC preserve audio quality when the source permits. Converting lossy audio to lossless does not restore lost detail."},
 video:{eyebrow:"VIDEO WORKSHOP",title:"Video converter & audio extractor",description:"Convert video containers or extract the audio track from a supported video.",accept:"MP4, WEBM, MOV, MKV, AVI and audio files",input:"video/*,audio/*",formats:[["mp4","MP4 — H.264/AAC where available"],["webm","WebM — VP8/VP9 and Opus/Vorbis where available"],["mp3","Extract MP3 audio"],["wav","Extract WAV audio"],["aac","Extract AAC audio"],["ogg","Extract OGG audio"]],hint:"Audio extraction skips video decoding and uses faster audio-only encoding. Speed depends on video size, audio codec and your device."}
};
const FORMAT_LABELS = {
  png:"PNG — lossless", webp:"WebP — efficient", jpg:"JPEG — compatible", avif:"AVIF — browser-dependent",
  pdf:"PDF", docx:"Word DOCX", txt:"Plain text", csv:"CSV spreadsheet", xlsx:"Excel XLSX",
  wav:"WAV — uncompressed PCM", flac:"FLAC — lossless", mp3:"MP3 — widely compatible", aac:"AAC", ogg:"OGG Vorbis", m4a:"M4A audio",
  mp4:"MP4 video", webm:"WebM video"
};
const IMAGE_OUTPUTS = ["png","jpg","webp","avif"];
const DOCUMENT_OUTPUTS = {
  txt:["txt","pdf","docx"],
  docx:["docx","txt","pdf"],
  pdf:["pdf","txt","docx"],
  csv:["csv","txt","xlsx"],
  xlsx:["xlsx","csv","txt"]
};
const AUDIO_EXTS = ["mp3","wav","m4a","aac","ogg","flac"];
const VIDEO_EXTS = ["mp4","mov","webm","mkv","avi"];
function supportsAvifEncoding(){
  try { const c=document.createElement("canvas"); return c.toDataURL("image/avif").startsWith("data:image/avif"); }
  catch { return false; }
}
function supportedOutputs(file){
  const ext=extension(file.name);
  if(app.category==="image") return IMAGE_OUTPUTS.filter(x=>x!=="avif"||supportsAvifEncoding());
  if(app.category==="document") return DOCUMENT_OUTPUTS[ext]||[];
  if(app.category==="audio") return AUDIO_EXTS;
  if(app.category==="video") return VIDEO_EXTS.includes(ext)?[...VIDEO_EXTS,"mp3","wav","aac","ogg"]:AUDIO_EXTS;
  return [];
}
function refreshOutputFormats(){
  const select=$("outputFormat"), prior=select.value;
  let available=app.files.length?null:[...definitions[app.category].formats.map(x=>x[0])];
  if(app.files.length){
    for(const file of app.files){
      const supported=supportedOutputs(file);
      available=available===null?supported:available.filter(x=>supported.includes(x));
    }
  }
  select.innerHTML="";
  (available||[]).forEach(value=>select.add(new Option(FORMAT_LABELS[value]||value.toUpperCase(),value)));
  if(available&&available.includes(prior))select.value=prior;
  if(!select.options.length){select.add(new Option("No supported output for selected files", ""));select.disabled=true;}
  else select.disabled=false;
  $("convertButton").disabled=!app.files.length||app.busy||!select.value;
}
function extension(name){return (name.split(".").pop()||"").toLowerCase()}
function baseName(name){return name.replace(/\.[^.]+$/,"").replace(/[^\w.-]+/g,"_")||"converted"}
function formatSize(n){if(n<1024)return `${n} B`;if(n<1048576)return `${(n/1024).toFixed(1)} KB`;return `${(n/1048576).toFixed(2)} MB`}
function escapeHTML(s){return s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function status(message){$("status").textContent=message}
function progress(percent,message){$("progressPanel").classList.remove("hidden");$("progressBar").style.width=`${Math.max(0,Math.min(100,percent))}%`;$("progressPercent").textContent=`${Math.round(percent)}%`;$("progressMessage").textContent=message}
function setCategory(category){app.category=category;app.files=[];app.outputs=[];$("fileInput").value="";$("resultsPanel").classList.add("hidden");$("progressPanel").classList.add("hidden");status("");document.querySelectorAll(".category").forEach(b=>b.classList.toggle("active",b.dataset.category===category));const d=definitions[category];$("categoryEyebrow").textContent=d.eyebrow;$("categoryTitle").textContent=d.title;$("categoryDescription").textContent=d.description;$("acceptedFormats").textContent=d.accept;$("fileInput").accept=d.input;$("outputFormat").innerHTML="";d.formats.forEach(([v,label])=>$("outputFormat").add(new Option(label,v)));$("recommendationText").textContent=d.hint;$("qualityField").classList.toggle("hidden",category==="document");$("resizeToggle").parentElement.classList.toggle("hidden",category!=="image");renderQueue();refreshOutputFormats()}
document.querySelectorAll(".category").forEach(b=>b.addEventListener("click",()=>setCategory(b.dataset.category)));
document.querySelectorAll(".side-link").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".side-link").forEach(x=>x.classList.toggle("active",x===b));$("converterPage").classList.toggle("hidden",b.dataset.page!=="convert");$("historyPage").classList.toggle("hidden",b.dataset.page!=="history");if(b.dataset.page==="history")renderHistory()}));
$("themeBtn").onclick=()=>{document.body.classList.toggle("light");localStorage.setItem("convertly-ultra-theme",document.body.classList.contains("light")?"light":"dark")};
if(localStorage.getItem("convertly-ultra-theme")==="light")document.body.classList.add("light");
$("qualitySlider").oninput=()=> $("qualityLabel").textContent=$("qualitySlider").value+"%";
$("outputFormat").onchange=()=>{ $("convertButton").disabled=!app.files.length||app.busy||!$("outputFormat").value; };
$("resizeToggle").onchange=()=> $("resizeControls").classList.toggle("hidden",!$("resizeToggle").checked);
$("fileInput").onchange=e=>addFiles([...e.target.files]);
const dropzone=$("dropzone");
["dragenter","dragover"].forEach(ev=>dropzone.addEventListener(ev,e=>{e.preventDefault();dropzone.classList.add("drag")}));
["dragleave","drop"].forEach(ev=>dropzone.addEventListener(ev,e=>{e.preventDefault();dropzone.classList.remove("drag")}));
dropzone.addEventListener("drop",e=>addFiles([...e.dataTransfer.files]));
function validForCategory(file){const e=extension(file.name);if(app.category==="image")return file.type.startsWith("image/")||["jpg","jpeg","png","webp","bmp","gif","avif"].includes(e);if(app.category==="document")return ["pdf","docx","txt","csv","xlsx"].includes(e);if(app.category==="audio")return file.type.startsWith("audio/")||AUDIO_EXTS.includes(e);if(app.category==="video")return file.type.startsWith("video/")||VIDEO_EXTS.includes(e)||AUDIO_EXTS.includes(e);return false}
function addFiles(files){if(app.busy)return;const accepted=files.filter(validForCategory);app.files.push(...accepted);renderQueue();status(accepted.length===files.length?"":`${files.length-accepted.length} file(s) skipped: unsupported for this category.`)}

// Import a direct downloadable URL. Try normal browser fetch first, then the
// configured Cloudflare Worker for public hosts explicitly allowed by its code.
async function fetchRemoteFile(url){
  try {
    const direct = await fetch(url.href,{mode:"cors",credentials:"omit",redirect:"follow",cache:"no-store"});
    if(!direct.ok) throw Error(`The file host returned HTTP ${direct.status} ${direct.statusText||""}.`);
    if(direct.type==="opaque") throw Error("The host did not expose the file to this website (CORS restriction).");
    return direct;
  } catch(directError) {
    if(!CLOUDFLARE_WORKER_URL) throw directError;
    const worker = new URL(CLOUDFLARE_WORKER_URL);
    worker.searchParams.set("url",url.href);
    let proxied;
    try {
      proxied = await fetch(worker.href,{mode:"cors",credentials:"omit",cache:"no-store"});
    } catch {
      throw Error("Direct access was blocked by CORS, and the Cloudflare Worker could not be reached.");
    }
    if(!proxied.ok){
      const detail=(await proxied.text()).slice(0,180);
      if(proxied.status===403) throw Error("Cloudflare Worker rejected this host. Add the media file's exact hostname to the Worker's allowedHosts list, then deploy again.");
      throw Error(`Cloudflare Worker returned HTTP ${proxied.status}${detail?`: ${detail}`:""}.`);
    }
    return proxied;
  }
}

$("loadUrlButton").onclick=async()=>{
  if(app.busy)return;
  const raw=$("fileUrl").value.trim();
  if(!raw){status("Paste a direct downloadable file URL first.");return;}
  let url;
  try{
    url=new URL(raw);
    if(!["http:","https:"].includes(url.protocol))throw Error("Only http:// and https:// links are supported.");
  }catch(error){status(error.message||"Enter a valid http or https file URL.");return;}
  const button=$("loadUrlButton");button.disabled=true;button.textContent="Loading…";
  try{
    const response=await fetchRemoteFile(url);
    const blob=await response.blob();
    if(!blob.size)throw Error("The URL returned an empty file.");
    const disposition=response.headers.get("content-disposition")||"";
    const match=disposition.match(/filename\*=UTF-8''([^;]+)|filename="?([^";]+)"?/i);
    let name=match?(match[1]?decodeURIComponent(match[1]):match[2]):decodeURIComponent(url.pathname.split("/").pop()||"download");
    name=name.replace(/[\\/:*?"<>|]/g,"_").trim()||"download";
    const contentType=(response.headers.get("content-type")||blob.type||"").toLowerCase();
    if(contentType.includes("text/html")||/^<!doctype html|^<html/i.test((await blob.slice(0,100).text()).trim())){
      throw Error("This URL returned a web page, not a media file. Use a direct public file URL, or download it from the original website and select it from your device.");
    }
    const file=new File([blob],name,{type:blob.type||contentType||"application/octet-stream"});
    if(!validForCategory(file))throw Error(`The downloaded file (${extension(name)||"unknown format"}) is not supported in the selected converter. Switch converter category or choose a supported file.`);
    app.files.push(file);renderQueue();status(`Loaded ${name}. Choose an available output format and convert.`);
  }catch(error){
    const message=error.message||String(error);
    status(`Link import failed: ${message} If this is a webpage rather than a direct media file, open the original website and use its official download option.`);
  }finally{button.disabled=false;button.textContent="Load link";}
};

// Warn and block accidental reload/navigation while a conversion is running.
window.addEventListener("beforeunload",event=>{if(app.busy){event.preventDefault();event.returnValue="A conversion is running. Leave this page?";}});
function renderQueue(){$("queuePanel").classList.toggle("hidden",!app.files.length);$("fileCount").textContent=app.files.length;$("fileList").innerHTML=app.files.map((f,i)=>`<div class="file-row"><span class="file-name">${escapeHTML(f.name)}</span><span class="file-meta">${formatSize(f.size)}</span><button class="remove" data-remove="${i}" aria-label="Remove ${escapeHTML(f.name)}">×</button></div>`).join("");$("fileList").querySelectorAll("[data-remove]").forEach(b=>b.onclick=()=>{app.files.splice(Number(b.dataset.remove),1);renderQueue()});refreshOutputFormats()}
$("clearFiles").onclick=()=>{if(!app.busy){app.files=[];renderQueue();status("")}};
$("convertButton").onclick=convertBatch;
$("downloadAll").onclick=()=>app.outputs.forEach(x=>downloadBlob(x.blob,x.name));
function downloadBlob(blob,name){const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.rel="noopener";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
function openOutputDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(OUTPUT_DB,1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains("outputs"))req.result.createObjectStore("outputs",{keyPath:"id"})};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function storeOutput(result){try{const db=await openOutputDB();await new Promise((resolve,reject)=>{const tx=db.transaction("outputs","readwrite");tx.objectStore("outputs").put({id:result.name, name:result.name, blob:result.blob, size:result.size, savedAt:Date.now()});tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});db.close()}catch(error){console.warn("Could not persist converted file",error)}}
async function restoreOutputs(){try{const db=await openOutputDB();const rows=await new Promise((resolve,reject)=>{const req=db.transaction("outputs","readonly").objectStore("outputs").getAll();req.onsuccess=()=>resolve(req.result||[]);req.onerror=()=>reject(req.error)});db.close();const cutoff=Date.now()-7*24*60*60*1000;app.outputs=rows.filter(x=>x.savedAt>cutoff&&x.blob).map(x=>({name:x.name,blob:x.blob,size:x.size}));renderResults()}catch(error){console.warn("Could not restore previous downloads",error)}}
async function convertBatch(){if(!app.files.length||app.busy||!$("outputFormat").value){status("Choose a supported output format for the selected files.");return;}app.busy=true;app.outputs=[];$("resultsPanel").classList.add("hidden");$("convertButton").disabled=true;const files=[...app.files],out=$("outputFormat").value;let completed=0,failed=[];progress(0,"Preparing conversion…");for(const file of files){try{const result=await convertOne(file,out);app.outputs.push({...result,source:file.name});await storeOutput(result);saveHistory(file,result);completed++;}catch(error){failed.push(`${file.name}: ${error.message||error}`)}progress((completed+failed.length)/files.length*100,`Processed ${completed+failed.length} of ${files.length}`);renderResults()}app.busy=false;$("convertButton").disabled=!app.files.length;status(failed.length?`${completed} converted; ${failed.length} failed. ${failed.join(" · ")}`:`Successfully converted ${completed} file(s).`);$("historyBadge").textContent=getHistory().length}
async function convertOne(file,out){if(app.category==="image")return convertImage(file,out);if(app.category==="document")return convertDocument(file,out);return convertMedia(file,out)}
function loadImage(file){return new Promise((resolve,reject)=>{const url=URL.createObjectURL(file),img=new Image();img.onload=()=>{URL.revokeObjectURL(url);resolve(img)};img.onerror=()=>{URL.revokeObjectURL(url);reject(Error("The browser could not decode this image format."))};img.src=url})}
async function convertImage(file,out){if(!file.type.startsWith("image/")&&!["jpg","jpeg","png","webp","bmp","gif","avif"].includes(extension(file.name)))throw Error("Not a supported image.");const img=await loadImage(file);let w=img.naturalWidth,h=img.naturalHeight;if($("resizeToggle").checked){const tw=Number($("resizeWidth").value),th=Number($("resizeHeight").value);if(tw>0&&th>0){if($("keepRatio").checked){const scale=Math.min(tw/w,th/h);w=Math.max(1,Math.round(w*scale));h=Math.max(1,Math.round(h*scale))}else{w=tw;h=th}}else if(tw>0){h=Math.round(h*tw/w);w=tw}else if(th>0){w=Math.round(w*th/h);h=th}}
const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;const ctx=canvas.getContext("2d",{alpha:out!=="jpg"});if(out==="jpg"){ctx.fillStyle="#fff";ctx.fillRect(0,0,w,h)}ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";ctx.drawImage(img,0,0,w,h);const mime={jpg:"image/jpeg",png:"image/png",webp:"image/webp",avif:"image/avif"}[out];const quality=Number($("qualitySlider").value)/100;const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error(`This browser cannot encode ${out.toUpperCase()}. Try PNG, JPG or WebP.`)),mime,quality));return {blob,name:`${baseName(file.name)}.${out}`,size:blob.size}}
async function convertDocument(file,out){const ext=extension(file.name);if(ext==="txt"&&out==="pdf")return textToPDF(await file.text(),file.name);if(ext==="txt"&&out==="docx")return textToDOCX(await file.text(),file.name);if(ext==="csv"&&out==="xlsx")return csvToXLSX(await file.text(),file.name);if(ext==="csv"&&out==="txt")return {blob:new Blob([parseCSV(await file.text()).map(r=>r.join("\t")).join("\n")],{type:"text/plain"}),name:`${baseName(file.name)}.txt`};if(ext==="xlsx"&&out==="csv")return xlsxToCSV(file);if(ext==="xlsx"&&out==="txt")return xlsxToTXT(file);if(ext==="docx"&&["txt","pdf"].includes(out)){const mammoth=await import("https://cdn.jsdelivr.net/npm/mammoth@1.8.0/+esm");const raw=(await mammoth.extractRawText({arrayBuffer:await file.arrayBuffer()})).value;return out==="txt"?{blob:new Blob([raw],{type:"text/plain"}),name:`${baseName(file.name)}.txt`}:textToPDF(raw,file.name)}if(ext==="pdf"&&out==="txt")return pdfToTXT(file);if(ext==="pdf"&&out==="docx"){const raw=await (await pdfToTXT(file)).blob.text();return textToDOCX(raw,file.name)}if(ext===out)return {blob:file.slice(0,file.size,file.type),name:`${baseName(file.name)}.${out}`,size:file.size};throw Error(`This static version does not support ${ext.toUpperCase()} → ${out.toUpperCase()}.`)}
async function loadJSPDF(){const mod=await import("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.2/jspdf.es.min.js");return mod.jsPDF}
async function textToPDF(text,name){const jsPDF=await loadJSPDF(),pdf=new jsPDF({compress:true});const lines=pdf.splitTextToSize(text,180);let y=15;for(const line of lines){if(y>280){pdf.addPage();y=15}pdf.text(line,15,y);y+=6.5}const blob=pdf.output("blob");return {blob,name:`${baseName(name)}.pdf`,size:blob.size}}
async function textToDOCX(text,name){const {Document,Packer,Paragraph}=await import("https://cdn.jsdelivr.net/npm/docx@8.5.0/+esm");const doc=new Document({sections:[{children:text.split(/\r?\n/).map(line=>new Paragraph(line))}]});const blob=await Packer.toBlob(doc);return {blob,name:`${baseName(name)}.docx`,size:blob.size}}
async function csvToXLSX(text,name){const XLSX=await import("https://cdn.sheetjs.com/xlsx-0.20.3/package/xlsx.mjs");const wb=XLSX.utils.book_new(),ws=XLSX.utils.aoa_to_sheet(parseCSV(text));XLSX.utils.book_append_sheet(wb,ws,"Sheet1");const arr=XLSX.write(wb,{bookType:"xlsx",type:"array"}),blob=new Blob([arr],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});return {blob,name:`${baseName(name)}.xlsx`,size:blob.size}}
function parseCSV(text){const rows=[];let row=[],cell="",quoted=false;for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'&&quoted&&text[i+1]==='"'){cell+='"';i++}else if(c==='"')quoted=!quoted;else if(c===","&&!quoted){row.push(cell);cell=""}else if((c==="\n"||c==="\r")&&!quoted){if(c==="\r"&&text[i+1]==="\n")i++;row.push(cell);rows.push(row);row=[];cell=""}else cell+=c}if(cell.length||row.length){row.push(cell);rows.push(row)}return rows}
async function xlsxToCSV(file){const XLSX=await import("https://cdn.sheetjs.com/xlsx-0.20.3/package/xlsx.mjs"),wb=XLSX.read(await file.arrayBuffer()),csv=XLSX.utils.sheet_to_csv(wb.Sheets[wb.SheetNames[0]]),blob=new Blob([csv],{type:"text/csv;charset=utf-8"});return {blob,name:`${baseName(file.name)}.csv`,size:blob.size}}
async function xlsxToTXT(file){const XLSX=await import("https://cdn.sheetjs.com/xlsx-0.20.3/package/xlsx.mjs"),wb=XLSX.read(await file.arrayBuffer()),txt=wb.SheetNames.map(n=>`[${n}]\n${XLSX.utils.sheet_to_csv(wb.Sheets[n],{FS:"\t"})}`).join("\n\n"),blob=new Blob([txt],{type:"text/plain"});return {blob,name:`${baseName(file.name)}.txt`,size:blob.size}}
async function pdfToTXT(file){const pdfjs=await import("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.min.mjs");pdfjs.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs";const pdf=await pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;let text="";for(let p=1;p<=pdf.numPages;p++){const page=await pdf.getPage(p),content=await page.getTextContent();text+=content.items.map(x=>x.str).join(" ")+"\n\n"}const blob=new Blob([text],{type:"text/plain"});return {blob,name:`${baseName(file.name)}.txt`,size:blob.size}}
async function getFFmpeg(){
  if(app.ffmpeg)return app.ffmpeg;
  if(app.ffmpegPromise)return app.ffmpegPromise;

  app.ffmpegPromise=(async()=>{
    const ff=new FFmpeg();
    ff.on("progress",({progress:p})=>progress(Math.min(98,p*100),"Encoding media…"));

    // GitHub Pages is a different origin from unpkg. FFmpeg creates a module
    // Worker, and browsers block loading that Worker directly from the CDN.
    // Fetch the worker and expose it as a same-origin Blob URL instead.
    const ffmpegPackage="https://unpkg.com/@ffmpeg/ffmpeg@0.12.10/dist/esm";
    const corePackage="https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd";
    const [classWorkerURL,coreURL,wasmURL]=await Promise.all([
      toBlobURL(`${ffmpegPackage}/worker.js`,"text/javascript"),
      toBlobURL(`${corePackage}/ffmpeg-core.js`,"text/javascript"),
      toBlobURL(`${corePackage}/ffmpeg-core.wasm`,"application/wasm")
    ]);

    await ff.load({classWorkerURL,coreURL,wasmURL});
    app.ffmpeg=ff;
    return ff;
  })();

  try{return await app.ffmpegPromise}
  catch(error){app.ffmpegPromise=null;throw new Error(`FFmpeg could not start. Check your internet connection and whether the CDN is accessible. ${error.message||error}`)}
}
async function convertMedia(file,out){
  const ff=await getFFmpeg();
  const id=`${Date.now()}_${Math.random().toString(36).slice(2,8)}`;
  const input=`input_${id}.${extension(file.name)||"bin"}`;
  const output=`output_${id}.${out}`;
  const quality=Math.max(1,Math.min(100,Number($("qualitySlider").value)||85));
  const audioOut=["mp3","wav","aac","ogg","m4a","flac"].includes(out);
  try{
    // Load the source once. Mapping only the audio stream below prevents FFmpeg
    // from decoding/re-encoding the video track during audio extraction.
    const sourceBytes=new Uint8Array(await file.arrayBuffer());
    await ff.writeFile(input,sourceBytes);
    const args=["-hide_banner","-i",input];
    if(audioOut){
      args.push("-map","0:a:0","-vn","-sn","-dn","-map_metadata","-1","-threads","1");
      if(out==="mp3"){
        // Constant-bitrate MP3 is quick to encode and broadly compatible.
        args.push("-c:a","libmp3lame","-b:a",quality>=90?"192k":quality>=75?"160k":"128k");
      }else if(out==="wav") args.push("-c:a","pcm_s16le");
      else if(out==="flac") args.push("-c:a","flac","-compression_level","0");
      else if(out==="aac"||out==="m4a") args.push("-c:a","aac","-b:a",quality>=90?"192k":quality>=75?"160k":"128k");
      else if(out==="ogg") args.push("-c:a","libvorbis","-q:a",quality>=90?"5":quality>=75?"4":"3");
    }else if(out==="mp4"){
      args.push("-map","0:v:0","-map","0:a:0?","-c:v","libx264","-preset","ultrafast","-crf",String(Math.round(35-quality*0.2)),"-threads","1","-c:a","aac","-b:a","128k","-movflags","+faststart");
    }else if(out==="webm"){
      args.push("-map","0:v:0","-map","0:a:0?","-c:v","libvpx","-deadline","realtime","-cpu-used","8","-crf",String(Math.round(50-quality*0.3)),"-b:v","0","-threads","1","-c:a","libopus","-b:a","96k");
    }else throw Error(`Output format ${out.toUpperCase()} is not available for media conversion.`);
    args.push("-y",output);
    progress(5,audioOut?"Extracting audio track (video is not re-encoded)…":"Preparing media encoder…");
    const code=await ff.exec(args);
    if(code!==0)throw Error(`Could not create ${out.toUpperCase()}. Check that the source contains an audio track and that this browser build supports the codec.`);
    const data=await ff.readFile(output);
    if(!data||!data.length)throw Error("FFmpeg produced an empty output file.");
    const mime={mp3:"audio/mpeg",wav:"audio/wav",flac:"audio/flac",aac:"audio/aac",m4a:"audio/mp4",ogg:"audio/ogg",mp4:"video/mp4",webm:"video/webm"}[out]||"application/octet-stream";
    const blob=new Blob([data],{type:mime});
    return {blob,name:`${baseName(file.name)}.${out}`,size:blob.size};
  }finally{
    try{await ff.deleteFile(input)}catch{}
    try{await ff.deleteFile(output)}catch{}
  }
}
function renderResults(){$("resultsPanel").classList.toggle("hidden",!app.outputs.length);$("resultsList").innerHTML=app.outputs.map((x,i)=>`<div class="result-row"><span class="file-name">✓ ${escapeHTML(x.name)} <span class="file-meta">· ${formatSize(x.size)}</span></span><a href="#" class="download-link" data-download="${i}">Download ↓</a></div>`).join("");$("resultsList").querySelectorAll("[data-download]").forEach(a=>a.onclick=e=>{e.preventDefault();const x=app.outputs[Number(a.dataset.download)];downloadBlob(x.blob,x.name)})}
function getHistory(){try{return JSON.parse(localStorage.getItem("convertly-ultra-history")||"[]")}catch{return []}}
function saveHistory(input,result){const history=getHistory();history.unshift({input:input.name,output:result.name,format:extension(result.name),inputSize:input.size,outputSize:result.size,date:new Date().toLocaleString()});localStorage.setItem("convertly-ultra-history",JSON.stringify(history.slice(0,60)))}
function renderHistory(){const h=getHistory();$("historyBadge").textContent=h.length;$("historyList").innerHTML=h.length?h.map(x=>`<div class="history-row"><div class="file-name"><b>${escapeHTML(x.output)}</b><div class="file-meta">${escapeHTML(x.input)} → ${escapeHTML(x.format.toUpperCase())} · ${formatSize(x.inputSize)} to ${formatSize(x.outputSize)}</div></div><span class="file-meta">${escapeHTML(x.date)}</span></div>`).join(""):'<div class="history-empty">No conversions yet. Your completed conversions will appear here.</div>'}
$("clearHistory").onclick=()=>{localStorage.removeItem("convertly-ultra-history");renderHistory()};
$("historyBadge").textContent=getHistory().length;
setCategory("image");
restoreOutputs();
