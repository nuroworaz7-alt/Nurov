const gBase = "https://www.gstatic." + "com/firebasejs/10.12.2/";
const { initializeApp } = await import(gBase + "firebase-app.js");
const { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged, signOut } = await import(gBase + "firebase-auth.js");
const { getFirestore, collection, addDoc, query, where, orderBy, limit, onSnapshot, doc, setDoc, getDoc, getDocs, updateDoc, deleteDoc, arrayUnion, serverTimestamp } = await import(gBase + "firebase-firestore.js");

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

const app = initializeApp(firebaseConfig), auth = getAuth(app), db = getFirestore(app);
let reg = false, cu = null, up = { name: "Agza", role: "", bio: "", avatar: "", nurovId: "" };
let activeChat = null, unsubMsgs = null, firstLoad = true, usersCache = {};
let cfg = JSON.parse(localStorage.getItem('nurov_cfg') || '{"dark":false,"sound":true,"font":"17px"}');

function nameToEmail(n) { const c = n.toLowerCase().replace(/[^a-z0-9]/g, ''); return (c || "user" + n.length) + "@nurov.app"; }
function genId() { return "NRV-" + Math.floor(1000 + Math.random() * 9000); }
window.stab = (m) => { reg = !!m; tl.classList.toggle('active', !reg); tr.classList.toggle('active', reg); rf.classList.toggle('hidden', !reg); abtn.innerText = reg ? "Hasap döret" : "Içeri gir"; aerr.classList.add('hidden'); };
const serr = (t) => { aerr.innerText = t; aerr.classList.remove('hidden'); };

window.hauth = async () => {
  const n = aname.value.trim(), p = ap.value.trim();
  if (!n || !p) return serr("Adyňyzy we paroly ýazyň!");
  if (p.length < 6) return serr("Parol iň az 6 nyşan bolmaly!");
  const e = nameToEmail(n); abtn.disabled = true;
  try {
    if (reg) {
      const r = rr.value.trim(), nid = genId();
      const cr = await createUserWithEmailAndPassword(auth, e, p);
      await setDoc(doc(db, "users", cr.user.uid), { uid: cr.user.uid, name: n, role: r, bio: "", avatar: "", nurovId: nid });
    } else await signInWithEmailAndPassword(auth, e, p);
  } catch { serr("Ýalňyşlyk: Adyňyzy ýa-da paroly barlaň!"); }
  abtn.disabled = false;
};

onAuthStateChanged(auth, async (u) => {
  document.getElementById('splash')?.classList.add('hidden');
  if (u) {
    cu = u;
    const s = await getDoc(doc(db, "users", u.uid));
    if (s.exists()) {
      up = s.data();
      if (!up.nurovId) { up.nurovId = genId(); await updateDoc(doc(db, "users", u.uid), { nurovId: up.nurovId }); }
      if (!up.uid) { up.uid = u.uid; await updateDoc(doc(db, "users", u.uid), { uid: u.uid }); }
      
    }
    document.getElementById('auth-screen').classList.add('hidden');
    document.getElementById('home-screen').classList.remove('hidden');
    if ("Notification" in window && Notification.permission === "default") Notification.requestPermission();
    loadHome();
  } else {
    cu = null;
    document.getElementById('auth-screen').classList.remove('hidden');
    document.getElementById('home-screen').classList.add('hidden');
    document.getElementById('app-screen').classList.add('hidden');
  }
});

window.lout = () => signOut(auth);
const esc = (s) => (s || "").replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

function loadHome() {
  onSnapshot(query(collection(db, "chats"), where("members", "array-contains", cu.uid)), async (sn) => {
    const list = document.getElementById('home-list');
    list.innerHTML = "";
    if (sn.empty) {
      list.innerHTML = `<div style="padding:30px;text-align:center;color:#666">Entek söhbet ýok.<br><br>🆔 Siziň ID-ňiz: <b style="color:#075e54">${up.nurovId}</b><br><br>Ýokardan <b>🔍 ID Gözle</b> ýa-da <b>➕ Topar</b> basyň!</div>`;
      return;
    }
    for (const d of sn.docs) {
      const c = { id: d.id, ...d.data() };
      let title = c.name || "Topar", sub = `${c.members.length} agza`, avHtml = "♛", peer = null;
      if (c.type === "dm") {
        const pid = c.members.find(x => x !== cu.uid) || cu.uid;
        if (!usersCache[pid]) { const ps = await getDoc(doc(db, "users", pid)); if (ps.exists()) usersCache[pid] = ps.data(); }
        peer = usersCache[pid];
        if (peer) {
          title = peer.name; sub = peer.role || peer.nurovId;
          avHtml = peer.avatar ? `<img src="${peer.avatar}" style="width:100%;height:100%;border-radius:50%;object-fit:cover">` : peer.name.toUpperCase();
        }
      }
      const item = document.createElement('div');
      item.className = "citem";
      item.innerHTML = `<div class="cav">${avHtml}</div><div class="cinfo"><div class="cname">${esc(title)}</div><div class="csub">${esc(sub)}</div></div>`;
      item.onclick = () => openChat(c, title, sub, peer);
      list.appendChild(item);
    }
  });
}

window.openNewGrp = async () => {
  const gname = prompt("Täze toparyň ady (mysal: NUROV Maşgala):");
  if (!gname || !gname.trim()) return;
  await addDoc(collection(db, "chats"), { type: "group", name: gname.trim(), owner: cu.uid, members: new Array(cu.uid), createdAt: serverTimestamp() });
};

window.searchById = async () => {
  const qid = prompt("Gözleýän adamyň ID-sini ýazyň (mysal: NRV-1234):");
  if (!qid || !qid.trim()) return;
  const sn = await getDocs(query(collection(db, "users"), where("nurovId", "==", qid.trim().toUpperCase())));
  if (sn.empty) return alert("Bu ID bilen ulanyjy tapylmady!");
  const target = sn.docs.at(0).data();
  
  if (target.uid === cu.uid) return alert("Bu siziň öz ID-ňiz!");
  showUserProfile(target);
};

window.showUserProfile = (u) => {
  document.getElementById('up-av').innerHTML = u.avatar ? `<img src="${u.avatar}" style="width:100%;height:100%;border-radius:50%;object-fit:cover">` : u.name.toUpperCase();
  document.getElementById('up-name').innerText = u.name;
  document.getElementById('up-id').innerText = "🆔 " + (u.nurovId || "");
  document.getElementById('up-role').innerText = u.role || "";
  document.getElementById('up-bio').innerText = u.bio || "Maglumat ýok";
  document.getElementById('up-msgbtn').onclick = () => startDM(u);
  umod.classList.remove('hidden');
};

window.startDM = async (target) => {
  umod.classList.add('hidden');
  gmod.classList.add('hidden');
  const dmId = [cu.uid, target.uid].sort().join("_");
  const ref = doc(db, "chats", dmId);
  const snap = await getDoc(ref);
  if (!snap.exists()) await setDoc(ref, { type: "dm", members: new Array(cu.uid, target.uid), createdAt: serverTimestamp() });
  openChat({ id: dmId, type: "dm", members: new Array(cu.uid, target.uid) }, target.name, target.role || target.nurovId, target);
};

window.openChat = (c, title, sub, peer) => {
  activeChat = { ...c, peer };
  firstLoad = true;
  document.getElementById('chat-htitle').innerText = title;
  document.getElementById('chat-hsub').innerText = sub;
  document.getElementById('chat-hav').innerHTML = (peer && peer.avatar) ? `<img src="${peer.avatar}" style="width:100%;height:100%;border-radius:50%;object-fit:cover">` : title.toUpperCase();
  document.getElementById('home-screen').classList.add('hidden');
  document.getElementById('app-screen').classList.remove('hidden');
  lmsg();
};

window.goHome = () => {
  if (unsubMsgs) unsubMsgs();
  activeChat = null;
  document.getElementById('app-screen').classList.add('hidden');
  document.getElementById('home-screen').classList.remove('hidden');
};

window.openChatInfo = async () => {
  if (!activeChat) return;
  if (activeChat.type === "dm" && activeChat.peer) return showUserProfile(activeChat.peer);
  document.getElementById('gmod-title').innerText = activeChat.name + " (Agzalar)";
  const box = document.getElementById('g-members'); box.innerHTML = "Ýüklenýär...";
  gmod.classList.remove('hidden');
  const snap = await getDoc(doc(db, "chats", activeChat.id));
  const mems = snap.exists() ? snap.data().members : activeChat.members;
  box.innerHTML = "";
  for (const uid of mems) {
    if (!usersCache[uid]) { const ps = await getDoc(doc(db, "users", uid)); if (ps.exists()) usersCache[uid] = ps.data(); }
    const u = usersCache[uid]; if (!u) continue;
    const row = document.createElement('div');
    row.style.cssText = "display:flex;align-items:center;justify-content:space-between;padding:8px;background:#f4f6f5;border-radius:8px;cursor:pointer";
    row.innerHTML = `<div><b>${esc(u.name)}</b> <span style="font-size:12px;color:#666">(${u.nurovId || ""})</span></div><span style="color:#075e54;font-size:13px">Profil →</span>`;
    row.onclick = () => showUserProfile(u);
    box.appendChild(row);
  }
};

window.addMemberById = async () => {
  const qid = document.getElementById('g-add-id').value.trim().toUpperCase();
  if (!qid) return;
  const sn = await getDocs(query(collection(db, "users"), where("nurovId", "==", qid)));
  if (sn.empty) return alert("Bu ID bilen ulanyjy tapylmady!");
  const target = sn.docs.at(0).data();
  
  await updateDoc(doc(db, "chats", activeChat.id), { members: arrayUnion(target.uid) });
  document.getElementById('g-add-id').value = "";
  alert(target.name + " topara goşuldy!");
  openChatInfo();
};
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
  if (unsubMsgs) unsubMsgs();
  unsubMsgs = onSnapshot(query(collection(db, "chats", activeChat.id, "messages"), orderBy("createdAt", "asc"), limit(100)), (sn) => {
    if (!firstLoad) {
      sn.docChanges().forEach((chg) => {
        if (chg.type === "added") {
          const nm = chg.doc.data();
          if (nm.uid !== cu.uid) {
            const isCall = (nm.text || "").includes("jaň başlady");
            playTone(isCall);
            if (navigator.vibrate) navigator.vibrate(isCall ? new Array(400, 200, 400) : new Array(200));
            if ("Notification" in window && Notification.permission === "granted") {
              new Notification(isCall ? `📞 ${nm.sender} jaň edýär!` : `♛ NUROV — ${nm.sender}`, {
                body: nm.type === "image" ? "📷 Surat" : nm.type === "video" ? "🎥 Wideo" : nm.type === "audio" ? "🎙️ Ses" : nm.text,
                icon: "./icon.png"
              });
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
      if (!me && !seen.includes(up.name)) updateDoc(doc(db, "chats", activeChat.id, "messages", d.id), { seenBy: arrayUnion(up.name) }).catch(() => {});
      const tm = (m.createdAt && m.createdAt.toDate) ? m.createdAt.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "";
      const av = m.avatar ? `<img src="${m.avatar}" class="av">` : `<div class="av">${(m.sender || "N").toUpperCase()}</div>`;
      let bd = m.type === "image" ? `<img src="${m.mediaUrl}" class="med" loading="lazy" onclick="window.open('${m.mediaUrl}','_blank')">` : m.type === "video" ? `<video src="${m.mediaUrl}" class="med" controls preload="metadata"></video>` : m.type === "audio" ? `<audio src="${m.mediaUrl}" controls style="max-width:220px;height:38px;margin-top:4px"></audio>` : `<div>${esc(m.text)}</div>`;
      const readers = seen.filter(n => n !== m.sender);
      const seenHtml = me && readers.length > 0 ? `<span style="color:#075e54;font-weight:bold;margin-right:6px">✓✓ Okady: ${esc(readers.join(", "))}</span>` : (me ? `<span style="margin-right:4px">✓</span>` : "");
      const delBtn = me ? `<span onclick="delMsg('${d.id}')" style="cursor:pointer;margin-left:6px;opacity:.7">🗑️</span>` : "";
      dv.innerHTML = `${!me ? `<div class="mh" onclick="openSenderProf('${m.uid}')">${av}<span class="snd">${esc(m.sender)}</span></div>` : ''}${bd}<div class="tm">${seenHtml}${tm}${delBtn}</div>`;
      chat.appendChild(dv);
    });
    chat.scrollTop = chat.scrollHeight;
  });
}

window.openSenderProf = async (uid) => {
  if (!usersCache[uid]) { const ps = await getDoc(doc(db, "users", uid)); if (ps.exists()) usersCache[uid] = ps.data(); }
  if (usersCache[uid]) showUserProfile(usersCache[uid]);
};
window.delMsg = async (id) => { if (confirm("Bu habary pozmak isleýärsiňizmi?")) await deleteDoc(doc(db, "chats", activeChat.id, "messages", id)); };
window.togBtn = () => { const h = minp.value.trim().length > 0; sbtn.classList.toggle('hidden', !h); rbtn.classList.toggle('hidden', h); };
window.stxt = async () => {
  const t = minp.value.trim(); if (!t || !activeChat) return; minp.value = ""; togBtn();
  await addDoc(collection(db, "chats", activeChat.id, "messages"), { uid: cu.uid, sender: up.name, avatar: up.avatar || "", type: "text", text: t, createdAt: serverTimestamp() });
};

function cimg(f, mw = 800, q = 0.65) {
  return new Promise(res => {
    const r = new FileReader(); r.readAsDataURL(f);
    r.onload = e => { const i = new Image(); i.src = e.target.result; i.onload = () => { const c = document.createElement('canvas'); let w = i.width, h = i.height; if (w > mw) { h = Math.round(h * mw / w); w = mw; } c.width = w; c.height = h; c.getContext('2d').drawImage(i, 0, 0, w, h); c.toBlob(b => res(b), 'image/jpeg', q); }; };
  });
}

async function usup(b, ext) {
  const fn = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${ext}`;
  const r = await fetch(`${SURL}/storage/v1/object/Medya/${fn}`, { method: "POST", headers: { "apikey": SKEY, "Authorization": `Bearer ${SKEY}`, "Content-Type": b.type || "application/octet-stream" }, body: b });
  if (!r.ok) throw 0;
  return `${SURL}/storage/v1/object/public/Medya/${fn}`;
}

window.umedia = async (ev, tp) => {
  const f = ev.target.files.item(0); if (!f || !activeChat) return;
  st.innerText = tp === 'image' ? "Surat kiçeldilýär we iberilýär..." : "Wideo iberilýär, garaşyň..."; st.classList.remove('hidden');
  try {
    let b = f, ext = f.name.split('.').pop();
    if (tp === 'image') { b = await cimg(f); ext = 'jpg'; }
    else if (f.size > 25 * 1024 * 1024) { alert("25 MB-dan kiçi wideo saýlaň."); st.classList.add('hidden'); return; }
    const url = await usup(b, ext);
    await addDoc(collection(db, "chats", activeChat.id, "messages"), { uid: cu.uid, sender: up.name, avatar: up.avatar || "", type: tp, mediaUrl: url, createdAt: serverTimestamp() });
  } catch { alert("Iberilmedi."); }
  st.classList.add('hidden'); ev.target.value = "";
};

let mr = null, chunks = [];
window.trec = async () => {
  if (!mr || mr.state === "inactive") {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mr = new MediaRecorder(stream); chunks = [];
      mr.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };
      mr.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(chunks, { type: "audio/webm" });
        st.innerText = "Ses iberilýär..."; st.classList.remove('hidden');
        try {
          const url = await usup(blob, "webm");
          await addDoc(collection(db, "chats", activeChat.id, "messages"), { uid: cu.uid, sender: up.name, avatar: up.avatar || "", type: "audio", mediaUrl: url, createdAt: serverTimestamp() });
        } catch { alert("Ses iberilmedi."); }
        st.classList.add('hidden');
      };
      mr.start(); rbtn.innerText = "⏹"; rbtn.style.background = "#d32f2f";
      st.innerText = "🔴 Ses ýazylýar... Ibermek üçin ⏹ basyň"; st.classList.remove('hidden');
    } catch { alert("Mikrofona rugsat beriň!"); }
  } else { mr.stop(); rbtn.innerText = "🎙️"; rbtn.style.background = "linear-gradient(135deg,#075e54,#128c7e)"; }
};

window.startCall = () => {
  if (!activeChat) return;
  const vBase = "https://vdo." + "ninja/";
  window.open(`${vBase}?room=Nurov_${activeChat.id}&label=${encodeURIComponent(up.name)}&webcam&autostart`, "_blank");
  addDoc(collection(db, "chats", activeChat.id, "messages"), { uid: cu.uid, sender: up.name, avatar: up.avatar || "", type: "text", text: "📞 Wideo / Sesli jaň başlady! Goşulmak üçin 'Jaň' düwmesine basyň.", createdAt: serverTimestamp() });
};

window.applySet = () => {
  cfg.dark = document.getElementById('set-dark').checked;
  cfg.sound = document.getElementById('set-sound').checked;
  cfg.font = document.getElementById('set-font').value;
  localStorage.setItem('nurov_cfg', JSON.stringify(cfg));
  document.body.style.background = cfg.dark ? "#121b22" : "#e5ddd5";
  let stTag = document.getElementById('dyn-style');
  if (!stTag) { stTag = document.createElement('style'); stTag.id = 'dyn-style'; document.head.appendChild(stTag); }
  stTag.innerHTML = `.msg{font-size:${cfg.font}!important} ${cfg.dark ? '#home-list,.citem{background:#111b21!important;color:#fff!important;border-color:#222d34!important} .cname{color:#fff!important} .other{background:#1f2c34!important;color:#fff!important} .me{background:#005c4b!important;color:#fff!important} .bar{background:#1f2c34!important;border-color:#2a3942!important} #minp{background:#2a3942!important;color:#fff!important;border-color:#3b4a54!important}' : ''}`;
};

window.openSet = () => { pname.value = up.name || ""; prole.value = up.role || ""; pbio.value = up.bio || ""; document.getElementById('my-id-txt').innerText = up.nurovId || ""; document.getElementById('set-dark').checked = cfg.dark; document.getElementById('set-sound').checked = cfg.sound; document.getElementById('set-font').value = cfg.font; uavp(); smod.classList.remove('hidden'); };
window.closeSet = () => smod.classList.add('hidden');
function uavp() { pavb.innerHTML = up.avatar ? `<img src="${up.avatar}" style="width:100%;height:100%;border-radius:50%;object-fit:cover">` : (up.name || "N").toUpperCase(); }
window.uav = async (ev) => { const f = ev.target.files; if (!f) return; up.avatar = await usup(await cimg(f, 250, 0.7), 'jpg'); uavp(); };
window.sprof = async () => { const n = pname.value.trim(); if (!n) return alert("Adyňyz boş bolmaly däl!"); up.name = n; up.role = prole.value.trim(); up.bio = pbio.value.trim(); await setDoc(doc(db, "users", cu.uid), up); alert("Ýatda saklandy!"); closeSet(); };
applySet();
