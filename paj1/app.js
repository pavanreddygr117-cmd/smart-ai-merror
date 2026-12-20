const MODELS = "https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.12/model/";
const KEY = "halden-data-v2";
const PAL = ["#ff4d8d","#ffb02e","#22c997","#38bdf8","#7c3aed","#ff7a45"];
const SAMPLE = () => ({
  shared: [
    { s:"09:00", e:"09:30", t:"Studio stand-up", n:"Whole team · Studio floor" },
    { s:"12:30", e:"13:30", t:"Lunch", n:"Away from screens" },
    { s:"15:30", e:"16:30", t:"Portfolio critique", n:"Everyone · Studio floor" }
  ],
  people: [
    { id:"p1", name:"Ines", color:"#e0457b", desc:null, schedule:[
      { s:"09:30", e:"11:30", t:"Brand system for Marlow Tea", n:"Review wall" },
      { s:"16:30", e:"17:30", t:"Type specimen: final export", n:"Desk 4" } ] },
    { id:"p2", name:"Tomas", color:"#12936b", desc:null, schedule:[
      { s:"09:30", e:"11:30", t:"Packaging dielines, round 3", n:"Print bench" },
      { s:"13:30", e:"15:30", t:"Client call: Northgate Bank", n:"Room 2" } ] }
  ]
});
const THOUGHTS = [
 "Begin with what is simple. Add only what earns its place.",
 "A good day is built from small things done with care.",
 "Make it clear first, then make it beautiful.",
 "Space around a thing is part of the thing.",
 "Done gently is still done.",
 "Notice one detail others would miss.",
 "Ask the better question before drawing the answer.",
 "Rough drafts are how good ideas learn to walk.",
 "Rest is part of the work, not a break from it.",
 "Choose one thing to make a little better today.",
 "Listen first. The brief is usually hiding in the conversation.",
 "Constraints are a gift. They tell you where to begin.",
 "Be generous with feedback and curious about it.",
 "Say less, mean more.",
 "Courage is shipping the quiet idea.",
 "Every line you remove makes the rest louder.",
 "Look away from the screen. The answer often waits outside it.",
 "Consistency is the most underrated kind of talent.",
 "Today’s small step is tomorrow’s finished work.",
 "Kindness to your team is a design decision.",
 "Let the work breathe before you judge it.",
 "A clear no protects a better yes.",
 "Curiosity keeps a craft young.",
 "Make something useful. Beauty will find it.",
 "Perfect is a moving target. Good is a place you can stand.",
 "Share the credit, keep the standards.",
 "Start before you feel ready. Clarity arrives mid-motion.",
 "Learn the rules well enough to break them gracefully.",
 "Notice what you are drawn to. It is your taste teaching you.",
 "Slow down at the edges, where the details live.",
 "Ask for help early. It costs less than asking late.",
 "A calm desk makes room for a clear idea.",
 "Care is visible, even in the smallest corner.",
 "Finish what matters. Let the rest go.",
 "Trust the process, and check it often."
];
function thoughtHTML() {
  const d = new Date();
  const day = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  return `<div class="thought"><small>Thought for the day</small><p>${esc(THOUGHTS[day % THOUGHTS.length])}</p></div>`;
}
let lastDay = new Date().toDateString();
const $ = id => document.getElementById(id);
const mins = s => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[c]));
const sortBy = a => a.sort((x, y) => mins(x.s) - mins(y.s));

let data = null, useServer = false;
async function loadData() {
  try { const r = await fetch("api/data"); if (r.ok) { data = await r.json(); useServer = true; } } catch (e) {}
  if (!data) { try { data = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} }
  if (!data || !Array.isArray(data.people) || !Array.isArray(data.shared)) data = SAMPLE();
}
function save() {
  sortBy(data.shared); data.people.forEach(p => sortBy(p.schedule));
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {}
  if (useServer) fetch("api/data", { method:"POST", headers:{ "Content-Type":"application/json" }, body:JSON.stringify(data) }).catch(() => {});
}

/* ---------- Mirror ---------- */
const lens = $("lens"), vid = $("vid"), panel = $("panel"), status = $("status");
let shown = false, preview = false, lastSeen = 0, stream = null, loop = null, ready = null, hits = 0, busy = false;
let current = null, enrol = null, samples = [];

const greeting = () => { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"; };
function accent(c) { document.documentElement.style.setProperty("--pop", c || ""); if (!c) document.documentElement.style.removeProperty("--pop"); }
function waiting() {
  accent(null); $("hello").innerHTML = "Look up.<br>See your day.";
  panel.innerHTML = '<div class="wait"><b>No one here yet.</b>Step in front of the camera and your day appears.</div>' + thoughtHTML();
}
function listFor(p) {
  const all = data.shared.map(x => ({ ...x, shared:true }));
  if (p) all.push(...p.schedule);
  return sortBy(all);
}
function nowCard(list, now) {
  const cur = list.find(x => now >= mins(x.s) && now < mins(x.e));
  const nxt = list.find(x => mins(x.s) > now);
  if (cur) {
    const pct = Math.round((now - mins(cur.s)) / (mins(cur.e) - mins(cur.s)) * 100);
    return `<div class="card"><small>Now</small><div class="what">${esc(cur.t)}</div><div class="bar"><i style="width:${pct}%"></i></div><small>${mins(cur.e) - now} min left</small></div>`;
  }
  if (nxt) return `<div class="card"><small>Up next in ${mins(nxt.s) - now} min</small><div class="what">${esc(nxt.t)}</div></div>`;
  return '<div class="card"><small>Day complete</small><div class="what">Nothing left today. Nice work.</div></div>';
}
function render(anim) {
  const d = new Date(), now = d.getHours() * 60 + d.getMinutes();
  const date = d.toLocaleDateString(undefined, { weekday:"long", month:"long", day:"numeric" });
  const list = listFor(current);
  const name = current ? current.name : "";
  $("hello").textContent = `${greeting()}${name ? ", " + name : ""}.`;
  const items = list.map((x, k) => {
    const cls = now >= mins(x.e) ? "done" : now >= mins(x.s) ? "now" : "";
    return `<li class="slot ${cls}" style="--c:${PAL[k % PAL.length]}"><span class="t">${x.s}–${x.e}</span><span><span class="what">${esc(x.t)}</span>${x.shared ? '<span class="tag">Studio</span>' : ""}<br><span class="who">${esc(x.n || "")}</span></span></li>`;
  }).join("");
  panel.innerHTML = `<div class="${anim ? "in" : ""}"><p>${date}. ${current ? "Your" : "Today’s"} schedule has ${list.length} blocks.</p>${thoughtHTML()}${nowCard(list, now)}${list.length ? `<ol>${items}</ol>` : ""}</div>`;
}
function show() { shown = true; lens.classList.add("seen"); accent(current && current.color); render(true); }
function hide() { shown = false; current = null; lens.classList.remove("seen"); waiting(); }

function match(desc) {
  let best = null, bd = 0.5;
  for (const p of data.people) {
    if (!p.desc) continue;
    const d = faceapi.euclideanDistance(desc, new Float32Array(p.desc));
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}
function loadModels() {
  if (!ready) ready = Promise.all([
    faceapi.nets.tinyFaceDetector.loadFromUri(MODELS),
    faceapi.nets.faceLandmark68TinyNet.loadFromUri(MODELS),
    faceapi.nets.faceRecognitionNet.loadFromUri(MODELS)
  ]);
  return ready;
}
async function startCamera() {
  if (stream) return;
  if (!window.faceapi) { status.textContent = "Face detection could not load. Check your internet connection and reload."; return; }
  status.textContent = "Starting camera…";
  try { stream = await navigator.mediaDevices.getUserMedia({ video:{ facingMode:"user" } }); }
  catch (e) {
    $("start").textContent = "Allow camera";
    status.textContent = e.name === "NotAllowedError" ? "Camera is blocked. Click the camera icon in the address bar and choose Allow, then reload." : "No camera found or it is busy. Retrying…";
    if (e.name !== "NotAllowedError") setTimeout(startCamera, 8000);
    return;
  }
  vid.srcObject = stream; await vid.play();
  stream.getVideoTracks()[0].onended = () => { stopCamera(); setTimeout(startCamera, 3000); };
  lens.classList.add("live"); $("start").hidden = true; $("stop").hidden = false;
  status.textContent = "Loading face recognition…";
  try { await loadModels(); } catch (e) { status.textContent = "Face models failed to load. Check your connection and try again."; stopCamera(); return; }
  status.textContent = enrol ? "Look at the camera to enrol." : "Looking for a face.";
  const opts = new faceapi.TinyFaceDetectorOptions({ inputSize:224, scoreThreshold:0.5 });
  loop = setInterval(async () => {
    if (busy || vid.readyState < 2) return;
    busy = true;
    try {
      const r = await faceapi.detectSingleFace(vid, opts).withFaceLandmarks(true).withFaceDescriptor();
      if (r) {
        hits++; lastSeen = Date.now();
        if (enrol) {
          samples.push(Array.from(r.descriptor));
          status.textContent = `Enrolling ${enrol.name}… ${samples.length}/5`;
          if (samples.length >= 5) {
            enrol.desc = samples[0].map((_, i) => samples.reduce((a, s) => a + s[i], 0) / samples.length);
            status.textContent = `${enrol.name} is enrolled.`; enrol = null; samples = []; save(); renderPeople();
          }
        } else if (hits >= 2) {
          const who = match(r.descriptor);
          if (!shown || (who && who.id) !== (current && current.id)) {
            current = who; show();
            status.textContent = who ? `Recognised ${who.name}.` : "Hello, guest. Showing the studio schedule.";
          }
        }
      } else {
        hits = 0;
        if (shown && !preview && Date.now() - lastSeen > 3000) { hide(); status.textContent = "Looking for a face."; }
      }
    } catch (e) {} finally { busy = false; }
  }, 350);
}
function stopCamera() {
  clearInterval(loop); loop = null; hits = 0; busy = false;
  if (stream) stream.getTracks().forEach(t => t.stop());
  stream = null; vid.srcObject = null;
  lens.classList.remove("live"); $("start").hidden = false; $("stop").hidden = true;
  if (shown && !preview) hide();
  status.textContent = "Camera is off.";
}
$("start").onclick = startCamera;
$("stop").onclick = stopCamera;
$("demo").onclick = () => {
  preview = !preview;
  if (preview) { current = null; show(); status.textContent = "Preview mode. Select Preview schedule again to exit."; }
  else { hide(); status.textContent = stream ? "Looking for a face." : "Waiting to start."; }
};
setInterval(() => {
  $("clock").textContent = new Date().toLocaleTimeString([], { hour:"2-digit", minute:"2-digit", second:"2-digit" });
  if (shown && new Date().getSeconds() === 0) render(false);
  const dk = new Date().toDateString();
  if (dk !== lastDay) { lastDay = dk; if (shown) render(false); else waiting(); }
}, 1000);
$("clock").textContent = new Date().toLocaleTimeString([], { hour:"2-digit", minute:"2-digit", second:"2-digit" });

/* ---------- Kiosk ---------- */
function setKiosk(on) { document.body.classList.toggle("kiosk", on); }
$("kiosk").onclick = async () => {
  setKiosk(true);
  try { await document.documentElement.requestFullscreen(); } catch (e) {}
  showView("mirror"); startCamera();
};
document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement) setKiosk(false); });
document.addEventListener("keydown", e => { if (e.key === "Escape") setKiosk(false); });

/* ---------- Manage ---------- */
function target() { const v = $("who").value; return v === "shared" ? data.shared : (data.people.find(p => p.id === v) || { schedule:data.shared }).schedule; }
function renderWho() {
  const keep = $("who").value || "shared";
  $("who").innerHTML = '<option value="shared">Everyone (studio schedule)</option>' + data.people.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join("");
  $("who").value = data.people.some(p => p.id === keep) || keep === "shared" ? keep : "shared";
}
function renderList() {
  const t = target();
  $("list").innerHTML = t.length ? t.map((x, i) =>
    `<li><span><span class="what">${esc(x.t)}</span><br><span class="who">${x.s}–${x.e}${x.n ? " · " + esc(x.n) : ""}</span></span><button data-i="${i}">Remove</button></li>`
  ).join("") : '<li><span class="who">No blocks yet.</span></li>';
}
function renderPeople() {
  $("people").innerHTML = data.people.length ? data.people.map(p =>
    `<li><span><span class="dot" style="background:${esc(p.color)}"></span><b>${esc(p.name)}</b> <span class="who">${p.desc ? "Face enrolled" : "No face yet"}</span></span><span class="acts"><button data-enrol="${p.id}">${p.desc ? "Re-enrol" : "Enrol face"}</button><button data-del="${p.id}">Remove</button></span></li>`
  ).join("") : '<li><span class="who">No people yet.</span></li>';
  $("mode").textContent = useServer ? "Saved on the server (shared across devices)." : "Saved in this browser only. Run server.js to share across devices.";
}
const refresh = () => { renderWho(); renderList(); renderPeople(); if (shown) render(false); };
$("who").onchange = renderList;
$("list").onclick = e => { const i = e.target.dataset.i; if (i === undefined) return; target().splice(+i, 1); save(); renderList(); if (shown) render(false); };
$("form").onsubmit = e => {
  e.preventDefault();
  const s = $("fs").value, en = $("fe").value;
  if (mins(en) <= mins(s)) { $("err").textContent = "End time must be after the start time."; return; }
  $("err").textContent = "";
  target().push({ s, e:en, t:$("ft").value.trim(), n:$("fn").value.trim() });
  save(); renderList(); if (shown) render(false);
  $("ft").value = ""; $("fn").value = ""; $("ft").focus();
};
$("pform").onsubmit = e => {
  e.preventDefault();
  data.people.push({ id:"p" + Date.now(), name:$("pn").value.trim(), color:$("pc").value, desc:null, schedule:[] });
  $("pn").value = ""; save(); refresh();
};
$("people").onclick = e => {
  const en = e.target.dataset.enrol, del = e.target.dataset.del;
  if (en) {
    enrol = data.people.find(p => p.id === en); samples = [];
    showView("mirror"); status.textContent = `Enrolling ${enrol.name}. Turn on the camera and look at it.`;
    if (stream) status.textContent = `Look at the camera to enrol ${enrol.name}.`; else startCamera();
  }
  if (del) { data.people = data.people.filter(p => p.id !== del); save(); refresh(); }
};
$("export").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type:"application/json" }));
  a.download = "halden-backup.json"; a.click();
};
$("importBtn").onclick = () => $("importFile").click();
$("importFile").onchange = async e => {
  try {
    const v = JSON.parse(await e.target.files[0].text());
    if (Array.isArray(v.people) && Array.isArray(v.shared)) { data = v; save(); refresh(); }
  } catch (err) {}
  e.target.value = "";
};
$("reset").onclick = () => { data = SAMPLE(); save(); refresh(); };

/* ---------- Tabs ---------- */
function showView(v) {
  document.querySelectorAll(".tab").forEach(x => x.classList.toggle("on", x.dataset.view === v));
  document.querySelectorAll(".view").forEach(x => x.hidden = x.id !== v);
}
document.querySelectorAll(".tab").forEach(b => b.onclick = () => showView(b.dataset.view));

(async () => {
  await loadData(); waiting(); refresh();
  if (new URLSearchParams(location.search).get("kiosk") === "1") setKiosk(true);
  startCamera();
})();
