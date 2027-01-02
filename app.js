const gBase = "https://www.gstatic." + "com/firebasejs/10.12.2/";
const { initializeApp } = await import(gBase + "firebase-app.js");
const { getAuth, signInAnonymously, onAuthStateChanged } = await import(gBase + "firebase-auth.js");
const { getFirestore, collection, addDoc, query, orderBy, limit, onSnapshot, doc, setDoc, getDoc, updateDoc, deleteDoc, arrayUnion, serverTimestamp } = await import(gBase + "firebase-firestore.js");

const firebaseConfig = {
  apiKey: "AIzaSyCwhonvHn-u8RrhtRJSsVOIscQDym9uo7Y",
  authDomain: "nurov-ce2a2." + "firebaseapp.com",
  projectId: "nurov-ce2a2",
  storageBucket: "nurov-ce2a2.firebasestorage.app",
  messagingSenderId: "200587120412",
  appId: "1:200587120412:web:15e6fb762914a18881b4d9"
};
const SURL = "https://ftbavtbcgygmsibsdhvx." + "supabase.co";
const SKEY = "sb_publishable_UJadiDYTOTdh3o9k6R8Hqw_JONuNF9Q";

const LANGS = {
  tk: { sub:"Maşgala söhbeti", gcall:"📹 Topar Jaň", msgPh:"Habar...", setTitle:"⚙️ Sazlamalar", saveProf:"💾 Profili ýatda sakla", dark:"🌙 Garaňky tema", sound:"🔔 Ses we duýduryş", font:"🔠 Harp ululygy", pcall:"📞 Şahsy Wideo / Sesli Jaň", readBy:"✓✓ Okady:", delAsk:"Bu habary pozmak isleýärsiňizmi?", gcallMsg:"📹 Toparlaýyn wideo/sesli jaň başlady! Goşulmak üçin 'Topar Jaň' düwmesine basyň.", pcallMsg:"📞 Şahsy jaň çakylygy iberildi! Goşulmak üçin basyň:" },
  tr: { sub:"Aile sohbeti", gcall:"📹 Grup Ara", msgPh:"Mesaj...", setTitle:"⚙️ Ayarlar", saveProf:"💾 Profili Kaydet", dark:"🌙 Karanlık Tema", sound:"🔔 Ses ve Bildirim", font:"🔠 Yazı Boyutu", pcall:"📞 Özel Görüntülü / Sesli Ara", readBy:"✓✓ Okudu:", delAsk:"Bu mesajı silmek istiyor musunuz?", gcallMsg:"📹 Grup görüntülü/sesli arama başladı! Katılmak için 'Grup Ara' butonuna basın.", pcallMsg:"📞 Özel arama daveti gönderildi! Katılmak için dokunun:" },
  ru: { sub:"Семейный чат", gcall:"📹 Групповой звонок", msgPh:"Сообщение...", setTitle:"⚙️ Настройки", saveProf:"💾 Сохранить профиль", dark:"🌙 Тёмная тема", sound:"🔔 Звук и уведомления", font:"🔠 Размер шрифта", pcall:"📞 Личный видео / аудио звонок", readBy:"✓✓ Прочитали:", delAsk:"Удалить это сообщение?", gcallMsg:"📹 Начался групповой видео/аудио звонок! Нажмите 'Групповой звонок'.", pcallMsg:"📞 Приглашение на личный звонок! Нажмите чтобы войти:" },
  en: { sub:"Family chat", gcall:"📹 Group Call", msgPh:"Message...", setTitle:"⚙️ Settings", saveProf:"💾 Save Profile", dark:"🌙 Dark Mode", sound:"🔔 Sound & Alerts", font:"🔠 Font Size", pcall:"📞 Private Video / Audio Call", readBy:"✓✓ Seen by:", delAsk:"Delete this message?", gcallMsg:"📹 Group video/audio call started! Tap 'Group Call' to join.", pcallMsg:"📞 Private call invite sent! Tap to join:" }
};

const app = initializeApp(firebaseConfig), auth = getAuth(app), db = getFirestore(app);
let isAdmin = localStorage.getItem('nurov_master') === '1';

let cu = null, up = null, regBlob = null, firstLoad = true, usersCache = {};
let cfg = JSON.parse(localStorage.getItem('nurov_cfg') || '{"dark":false,"sound":true,"font":"17px","lang":"tk"}');
const L = () => LANGS[cfg.lang] || LANGS.tk;
const esc = (s) => (s || "").replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

window.previewRegAv = (ev) => {
  const f = ev.target.files.item(0); if (!f) return;
  regBlob = f;
  const r = new FileReader();
  r.onload = e => { document.getElementById('reg-av-box').innerHTML = `<img src="${e.target.result}" style="width:100%;height:100%;border-radius:50%;object-fit:cover">`; };
  r.readAsDataURL(f);
};

window.quickJoin = async () => {
  const n = document.getElementById('rname').value.trim();
  const r = document.getElementById('rrole').value.trim();
  if (!n) return alert("Adyňyzy ýazyň!");
  const btn = document.getElementById('abtn');
  btn.disabled = true; btn.innerText = "...";
  try {
    if (!cu) { const cred = await signInAnonymously(auth); cu = cred.user; }
    let avUrl = "";
    if (regBlob) avUrl = await usup(await cimg(regBlob, 250, 0.7), 'jpg');
    up = { uid: cu.uid, name: n, role: r, bio: "", avatar: avUrl };
    await setDoc(doc(db, "users", cu.uid), up);
    document.getElementById('auth-screen').classList.add('hidden');
    document.getElementById('app-screen').classList.remove('hidden');
    if ("Notification" in window && Notification.permission === "default") Notification.requestPermission();
    lmsg();
  } catch (e) { alert("Ýalňyşlyk: Firebase Anonymous Auth açyk bolmaly!"); }
  btn.disabled = false; btn.innerText = "Içeri gir ➤";
};

onAuthStateChanged(auth, async (u) => {
  document.getElementById('splash')?.classList.add('hidden');
  if (u) {
    cu = u;
    const snap = await getDoc(doc(db, "users", u.uid));
    if (snap.exists() && snap.data().name) {
            if (snap.data().banned) { alert("Siz topardan çykaryldyňyz!"); return; }
      if (snap.data().isMaster) { isAdmin = true; localStorage.setItem('nurov_master', '1'); }
      
      up = snap.data();
      document.getElementById('auth-screen').classList.add('hidden');
      document.getElementById('app-screen').classList.remove('hidden');
      if ("Notification" in window && Notification.permission === "default") Notification.requestPermission();
      lmsg();
      return;
    }
  }
  document.getElementById('auth-screen').classList.remove('hidden');
});
function playTone(isCall) {
  if (!cfg.sound) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const notes = isCall ? new Array(523, 659, 784, 1046, 784, 1046) : new Array(880, 1108);
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = isCall ? "triangle" : "sine"; osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.25, ctx.currentTime + i * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (i + 1) * 0.16);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.16); osc.stop(ctx.currentTime + (i + 1) * 0.16);
    });
  } catch {}
}

function lmsg() {
  onSnapshot(query(collection(db, "messages"), orderBy("createdAt", "asc"), limit(120)), (sn) => {
    if (!firstLoad) {
      sn.docChanges().forEach((chg) => {
        if (chg.type === "added") {
          const nm = chg.doc.data();
          if (nm.uid !== cu.uid) {
            const isCall = (nm.text || "").includes("📞") || (nm.text || "").includes("📹");
            playTone(isCall);
            if (navigator.vibrate) navigator.vibrate(isCall ? new Array(400, 200, 400) : new Array(200));
            if ("Notification" in window && Notification.permission === "granted") {
              new Notification(`♛ NUROV — ${nm.sender}`, { body: nm.text || "Media", icon: "./icon.png" });
            }
          }
        }
      });
    }
    firstLoad = false; chat.innerHTML = "";
    sn.forEach((d) => {
      const m = d.data(), me = m.uid === cu.uid, dv = document.createElement('div');
      dv.className = "msg " + (me ? "me" : "other");
      const seen = m.seenBy || [];
      if (!me && up && !seen.includes(up.name)) updateDoc(doc(db, "messages", d.id), { seenBy: arrayUnion(up.name) }).catch(() => {});
      const tm = (m.createdAt && m.createdAt.toDate) ? m.createdAt.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "";
      const av = m.avatar ? `<img src="${m.avatar}" style="width:100%;height:100%;object-fit:cover">` : (m.sender || "N")[0].toUpperCase();
      let bd = "";
      if (m.type === "image") bd = `<img src="${m.mediaUrl}" class="med" loading="lazy" onclick="window.open('${m.mediaUrl}','_blank')">`;
      else if (m.type === "video") bd = `<video src="${m.mediaUrl}" class="med" controls preload="metadata"></video>`;
      else if (m.type === "audio") bd = `<audio src="${m.mediaUrl}" controls style="max-width:220px;height:38px;margin-top:4px"></audio>`;
      else if (m.type === "call") bd = `<div>${esc(m.text)}</div><button onclick="window.open('${m.callUrl}','_blank')" style="margin-top:6px;background:linear-gradient(135deg,#d4af37,#f5d76e);color:#022419;border:none;padding:8px 14px;border-radius:10px;font-weight:bold;cursor:pointer">📞 Jaňa Goşul / Katıl</button>`;
      else bd = `<div>${esc(m.text)}</div>`;

      const readers = seen.filter(n => n !== m.sender);
      const seenHtml = me && readers.length > 0 ? `<span style="color:#075e54;font-weight:bold;margin-right:6px">${L().readBy} ${esc(readers.join(", "))}</span>` : (me ? `<span style="margin-right:4px">✓</span>` : "");
      const delBtn = me ? `<span onclick="delMsg('${d.id}')" style="cursor:pointer;margin-left:6px;opacity:.7">🗑️</span>` : "";
      dv.innerHTML = `${!me ? `<div class="mh" onclick="openUserProf('${m.uid}')"><div class="av">${av}</div><span class="snd">${esc(m.sender)}</span>${m.role ? `<span class="rl">(${esc(m.role)})</span>` : ''}</div>` : ''}${bd}<div class="tm">${seenHtml}${tm}${delBtn}</div>`;
      chat.appendChild(dv);
    });
    chat.scrollTop = chat.scrollHeight;
  });
}

window.openUserProf = async (uid) => {
  if (!usersCache[uid]) { const ps = await getDoc(doc(db, "users", uid)); if (ps.exists()) usersCache[uid] = ps.data(); }
  const u = usersCache[uid]; if (!u) return;
  document.getElementById('up-av').innerHTML = u.avatar ? `<img src="${u.avatar}" style="width:100%;height:100%;object-fit:cover">` : u.name[0].toUpperCase();
  document.getElementById('up-name').innerText = u.name;
  document.getElementById('up-role').innerText = u.role || "";
  document.getElementById('up-bio').innerText = u.bio || "...";
  document.getElementById('up-callbtn').innerText = L().pcall;
  document.getElementById('up-callbtn').onclick = () => startPrivateCall(u);
  const kbtn = document.getElementById('up-kickbtn');
  kbtn.classList.toggle('hidden', !isAdmin || u.uid === cu.uid);
  kbtn.onclick = () => kickUser(u);
  
  umod.classList.remove('hidden');
};

window.delMsg = async (id) => { if (confirm(L().delAsk)) await deleteDoc(doc(db, "messages", id)); };
window.togBtn = () => { const h = minp.value.trim().length > 0; sbtn.classList.toggle('hidden', !h); rbtn.classList.toggle('hidden', h); };
window.stxt = async () => { const t = minp.value.trim(); if (!t) return; minp.value = ""; togBtn(); await addDoc(collection(db, "messages"), { uid: cu.uid, sender: up.name, role: up.role || "", avatar: up.avatar || "", type: "text", text: t, createdAt: serverTimestamp() }); };
function cimg(f, mw = 800, q = 0.65) { return new Promise(res => { const r = new FileReader(); r.readAsDataURL(f); r.onload = e => { const i = new Image(); i.src = e.target.result; i.onload = () => { const c = document.createElement('canvas'); let w = i.width, h = i.height; if (w > mw) { h = Math.round(h * mw / w); w = mw; } c.width = w; c.height = h; c.getContext('2d').drawImage(i, 0, 0, w, h); c.toBlob(b => res(b), 'image/jpeg', q); }; }; }); }
async function usup(b, ext) { const fn = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${ext}`; const r = await fetch(`${SURL}/storage/v1/object/Medya/${fn}`, { method: "POST", headers: { "apikey": SKEY, "Authorization": `Bearer ${SKEY}`, "Content-Type": b.type || "application/octet-stream" }, body: b }); if (!r.ok) throw 0; return `${SURL}/storage/v1/object/public/Medya/${fn}`; }
window.umedia = async (ev, tp) => { const f = ev.target.files.item(0); if (!f) return; st.innerText = "..."; st.classList.remove('hidden'); try { let b = f, ext = f.name.split('.').pop(); if (tp === 'image') { b = await cimg(f); ext = 'jpg'; } const url = await usup(b, ext); await addDoc(collection(db, "messages"), { uid: cu.uid, sender: up.name, role: up.role || "", avatar: up.avatar || "", type: tp, mediaUrl: url, createdAt: serverTimestamp() }); } catch {} st.classList.add('hidden'); ev.target.value = ""; };

let mr = null, chunks = [];
window.trec = async () => {
  if (!mr || mr.state === "inactive") {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mr = new MediaRecorder(stream); chunks = [];
      mr.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };
      mr.onstop = async () => { stream.getTracks().forEach(t => t.stop()); const blob = new Blob(chunks, { type: "audio/webm" }); st.innerText = "..."; st.classList.remove('hidden'); try { const url = await usup(blob, "webm"); await addDoc(collection(db, "messages"), { uid: cu.uid, sender: up.name, role: up.role || "", avatar: up.avatar || "", type: "audio", mediaUrl: url, createdAt: serverTimestamp() }); } catch {} st.classList.add('hidden'); };
      mr.start(); rbtn.innerText = "⏹"; rbtn.style.background = "#d32f2f"; st.innerText = "🔴 REC..."; st.classList.remove('hidden');
    } catch { alert("Mic!"); }
  } else { mr.stop(); rbtn.innerText = "🎙️"; rbtn.style.background = "linear-gradient(135deg,#075e54,#128c7e)"; }
};

window.startGroupCall = () => {
  const vBase = "https://vdo." + "ninja/";
  const url = `${vBase}?room=NurovMasgalaGrup2026&label=${encodeURIComponent(up.name)}&webcam&autostart`;
  window.open(url, "_blank");
  addDoc(collection(db, "messages"), { uid: cu.uid, sender: up.name, role: up.role || "", avatar: up.avatar || "", type: "call", text: L().gcallMsg, callUrl: url, createdAt: serverTimestamp() });
};

window.startPrivateCall = (target) => {
  umod.classList.add('hidden');
  const vBase = "https://vdo." + "ninja/";
  const room = "NurovDM_" + [cu.uid, target.uid].sort().join("_").slice(0, 16);
  const url = `${vBase}?room=${room}&label=${encodeURIComponent(up.name)}&webcam&autostart`;
  window.open(url, "_blank");
  addDoc(collection(db, "messages"), { uid: cu.uid, sender: up.name, role: up.role || "", avatar: up.avatar || "", type: "call", text: `${L().pcallMsg} (${up.name} ↔ ${target.name})`, callUrl: url, createdAt: serverTimestamp() });
};

function translateUI() {
  const t = L();
  document.getElementById('chat-sub').innerText = t.sub;
  document.getElementById('btn-gcall').innerText = t.gcall;
  minp.placeholder = t.msgPh;
  document.getElementById('set-title').innerText = t.setTitle;
  document.getElementById('btn-sprof').innerText = t.saveProf;
  document.getElementById('lbl-dark').innerText = t.dark;
  document.getElementById('lbl-sound').innerText = t.sound;
  document.getElementById('lbl-font').innerText = t.font;
}

window.applySet = () => {
  cfg.dark = document.getElementById('set-dark').checked;
  cfg.sound = document.getElementById('set-sound').checked;
  cfg.font = document.getElementById('set-font').value;
  if (document.getElementById('set-lang')) cfg.lang = document.getElementById('set-lang').value;
  localStorage.setItem('nurov_cfg', JSON.stringify(cfg));
  document.body.style.background = cfg.dark ? "#121b22" : "#e5ddd5";
  let stTag = document.getElementById('dyn-style');
  if (!stTag) { stTag = document.createElement('style'); stTag.id = 'dyn-style'; document.head.appendChild(stTag); }
  stTag.innerHTML = `.msg{font-size:${cfg.font}!important} ${cfg.dark ? '.other{background:#1f2c34!important;color:#fff!important} .me{background:#005c4b!important;color:#fff!important} .bar{background:#1f2c34!important;border-color:#2a3942!important} #minp{background:#2a3942!important;color:#fff!important;border-color:#3b4a54!important}' : ''}`;
  translateUI();
};

window.openSet = () => { pname.value = up.name || ""; prole.value = up.role || ""; pbio.value = up.bio || ""; document.getElementById('set-dark').checked = cfg.dark; document.getElementById('set-sound').checked = cfg.sound; document.getElementById('set-font').value = cfg.font; if (document.getElementById('set-lang')) document.getElementById('set-lang').value = cfg.lang || "tk"; uavp(); smod.classList.remove('hidden'); };
window.closeSet = () => smod.classList.add('hidden');
function uavp() { pavb.innerHTML = up.avatar ? `<img src="${up.avatar}" style="width:100%;height:100%;object-fit:cover">` : (up.name || "N")[0].toUpperCase(); }
window.uav = async (ev) => { const f = ev.target.files.item(0); if (!f) return; up.avatar = await usup(await cimg(f, 250, 0.7), 'jpg'); uavp(); };
window.sprof = async () => { const n = pname.value.trim(); if (!n) return; up.name = n; up.role = prole.value.trim(); up.bio = pbio.value.trim(); await setDoc(doc(db, "users", cu.uid), up); alert("OK!"); closeSet(); };
applySet();
window.kickUser = async (target) => {
  if (!isAdmin) return;
  if (!confirm(`${target.name} topardan çykarylsynmy?`)) return;
  await updateDoc(doc(db, "users", target.uid), { banned: true });
  umod.classList.add('hidden');
  alert(`${target.name} topardan çykaryldy!`);
};

window.claimOwner = async () => {
  const code = prompt("Başlyk kody (NUROV2026):");
  if (code === "NUROV2026") {
    isAdmin = true;
    localStorage.setItem('nurov_master', '1');
    await updateDoc(doc(db, "users", cu.uid), { isMaster: true });
    alert("Siz indi toparyň başlygy!");
  }
};
