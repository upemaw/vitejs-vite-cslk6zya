import { useState, useEffect } from "react";
const firebaseConfig = {
  apiKey: "AIzaSyDktuPk0526ERPC6-McRHKmxV415TFg9rY",
  authDomain: "aplikasi-hris-1e7ab.firebaseapp.com",
  projectId: "aplikasi-hris-1e7ab",
  // ... sisa config lainnya
};

// ─── STORAGE ──────────────────────────────────────────────────────────────────
const SK = "rezeki_berkah_v1";

// ─── DEFAULT DATA ─────────────────────────────────────────────────────────────
const DEF_USERS = [
  { id:"admin", nama:"Administrator", role:"admin", pw:"admin123", jabatan:"Pemilik Toko", gajiPerJam:0, tarifLembur:0, bonus:0, paketInternet:0 },
  { id:1, nama:"Budi Santoso", role:"karyawan", pw:"budi123", jabatan:"Kasir", gajiPerJam:15000, tarifLembur:22500, bonus:0, paketInternet:50000 },
  { id:2, nama:"Sari Dewi", role:"karyawan", pw:"sari123", jabatan:"Stok Barang", gajiPerJam:14000, tarifLembur:21000, bonus:0, paketInternet:50000 },
  { id:3, nama:"Ahmad Rizki", role:"karyawan", pw:"ahmad123", jabatan:"Sales", gajiPerJam:15000, tarifLembur:22500, bonus:0, paketInternet:50000 },
  { id:4, nama:"Rina Marlina", role:"karyawan", pw:"rina123", jabatan:"Admin Toko", gajiPerJam:14500, tarifLembur:21750, bonus:0, paketInternet:50000 },
];

// ─── HELPERS ──────────────────────────────────────────────────────────────────
const rp = n => new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(n);
const fmtD = d => new Date(d).toLocaleDateString("id-ID",{day:"2-digit",month:"short",year:"numeric"});
const fmtT = d => new Date(d).toLocaleTimeString("id-ID",{hour:"2-digit",minute:"2-digit"});
const hrs = (a,b) => Math.max(0,(new Date(b)-new Date(a))/3600000);
const today = () => new Date().toISOString().slice(0,10);
const moLabel = m => { const [y,mo]=m.split("-"); return new Date(y,mo-1).toLocaleDateString("id-ID",{month:"long",year:"numeric"}); };

function calcPay(emp, records, month, bonusOverride) {
  const [yr,mo]=month.split("-").map(Number);
  const recs = records.filter(r=>{const d=new Date(r.tanggal);return r.empId===emp.id&&d.getFullYear()===yr&&d.getMonth()+1===mo;});
  let totalJam=0, totalLembur=0;
  recs.forEach(r=>{ if(r.masuk&&r.keluar) totalJam+=hrs(r.masuk,r.keluar); totalLembur+=(r.lembur||0); });
  // Pengganti: hitung jam pengganti
  const recsPeng = records.filter(r=>r.empId===emp.id&&r.isPengganti&&r.tanggal.startsWith(month));
  let jamPengganti=0;
  recsPeng.forEach(r=>{ if(r.masuk&&r.keluar) jamPengganti+=hrs(r.masuk,r.keluar); });
  const tarif = emp.tarifLembur||emp.gajiPerJam*1.5;
  const gajiPokok = Math.round(totalJam*emp.gajiPerJam);
  const gajiLembur = Math.round(totalLembur*tarif);
  const gajiPengganti = Math.round(jamPengganti*emp.gajiPerJam);
  const bonusVal = bonusOverride!==undefined ? bonusOverride : (emp.bonus||0);
  const internet = emp.paketInternet||0;
  const total = gajiPokok+gajiLembur+gajiPengganti+bonusVal+internet;
  const hadir = recs.filter(r=>r.masuk&&!r.isPengganti).length;
  return { totalJam:Math.round(totalJam*10)/10, totalLembur, gajiPokok, gajiLembur, gajiPengganti, jamPengganti:Math.round(jamPengganti*10)/10, bonus:bonusVal, internet, total, hadir, recs:[...recs,...recsPeng] };
}

function makeSlip(emp, p, month) {
  const now2 = new Date().toLocaleDateString("id-ID",{day:"2-digit",month:"long",year:"numeric"});
  const rows = p.recs.filter(r=>!r.isPengganti).map(r=>{
    const j=r.masuk&&r.keluar?Math.round(hrs(r.masuk,r.keluar)*10)/10:0;
    return `<tr><td>${fmtD(r.tanggal)}</td><td>${r.masuk?fmtT(r.masuk):"-"}</td><td>${r.keluar?fmtT(r.keluar):"-"}</td><td>${j}j</td><td>${r.lembur||0}j</td></tr>`;
  }).join("");
  const rowsPeng = p.recs.filter(r=>r.isPengganti).map(r=>{
    const j=r.masuk&&r.keluar?Math.round(hrs(r.masuk,r.keluar)*10)/10:0;
    return `<tr style="background:#fffbe6"><td>${fmtD(r.tanggal)} <span style="color:#d97706;font-size:10px">[Pengganti]</span></td><td>${r.masuk?fmtT(r.masuk):"-"}</td><td>${r.keluar?fmtT(r.keluar):"-"}</td><td>${j}j</td><td>-</td></tr>`;
  }).join("");
  return `<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><title>Slip Gaji - ${emp.nama}</title>
<style>@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
body{margin:0;padding:32px;background:linear-gradient(135deg,#ecfdf5 0%,#f0fdf4 50%,#fefce8 100%);font-family:'Plus Jakarta Sans',sans-serif;color:#1a1a1a;}
.slip{max-width:700px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 8px 40px rgba(0,0,0,.1);}
.hdr{background:linear-gradient(135deg,#059669,#10b981);color:#fff;padding:28px 32px;display:flex;justify-content:space-between;align-items:center;}
.hdr h1{font-size:22px;font-weight:800;margin:0;}.hdr h1 span{color:#a7f3d0;}
.badge{background:rgba(255,255,255,.2);padding:5px 14px;border-radius:20px;font-size:11px;font-weight:600;}
.body{padding:28px 32px;}
.ig{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:22px;background:#f0fdf4;border-radius:10px;padding:16px;}
.ii label{display:block;font-size:10px;color:#6b7280;margin-bottom:3px;text-transform:uppercase;font-weight:600;}
.ii span{font-size:14px;font-weight:600;}
hr{border:none;border-top:1px solid #e5e7eb;margin:18px 0;}
h3{font-size:12px;font-weight:700;margin-bottom:10px;color:#374151;text-transform:uppercase;letter-spacing:.05em;}
table{width:100%;border-collapse:collapse;font-size:12px;margin-bottom:20px;}
th{background:#f9fafb;padding:8px 12px;text-align:left;font-size:10px;color:#9ca3af;text-transform:uppercase;border-bottom:2px solid #e5e7eb;font-weight:600;}
td{padding:8px 12px;border-bottom:1px solid #f3f4f6;}
.sum{background:linear-gradient(135deg,#f0fdf4,#fefce8);border-radius:10px;padding:18px 22px;border:1px solid #d1fae5;}
.sr{display:flex;justify-content:space-between;padding:5px 0;font-size:13px;}
.sr.tot{border-top:2px solid #059669;margin-top:10px;padding-top:12px;font-weight:800;font-size:17px;color:#059669;}
.ftr{background:#f9fafb;padding:14px 32px;display:flex;justify-content:space-between;font-size:11px;color:#9ca3af;border-top:1px solid #e5e7eb;}
</style></head><body><div class="slip">
<div class="hdr"><div><h1>🏪 <span>Toko Plastik</span> Rezeki Berkah</h1><div style="font-size:12px;opacity:.8;margin-top:3px">Slip Gaji Karyawan</div></div><div class="badge">📅 ${moLabel(month).toUpperCase()}</div></div>
<div class="body">
<div class="ig">
<div class="ii"><label>Nama Karyawan</label><span>${emp.nama}</span></div>
<div class="ii"><label>Jabatan</label><span>${emp.jabatan}</span></div>
<div class="ii"><label>ID Karyawan</label><span>#${String(emp.id).padStart(4,"0")}</span></div>
<div class="ii"><label>Tarif per Jam</label><span>${rp(emp.gajiPerJam)}</span></div>
</div><hr>
<h3>📋 Rincian Kehadiran</h3>
<table><thead><tr><th>Tanggal</th><th>Masuk</th><th>Keluar</th><th>Durasi</th><th>Lembur</th></tr></thead>
<tbody>${rows||'<tr><td colspan="5" style="text-align:center;color:#ccc;padding:16px">Tidak ada data</td></tr>'}${rowsPeng}</tbody></table>
<div class="sum">
<div class="sr"><span>Hari Hadir</span><span>${p.hadir} hari</span></div>
<div class="sr"><span>Total Jam Kerja</span><span>${p.totalJam} jam</span></div>
<div class="sr"><span>Jam Lembur</span><span>${p.totalLembur} jam</span></div>
${p.jamPengganti>0?`<div class="sr"><span>Jam Pengganti</span><span>${p.jamPengganti} jam</span></div>`:""}
<div class="sr"><span>Gaji Pokok (${p.totalJam}j × ${rp(emp.gajiPerJam)})</span><span>${rp(p.gajiPokok)}</span></div>
<div class="sr"><span>Gaji Lembur (${p.totalLembur}j × ${rp(emp.tarifLembur||emp.gajiPerJam*1.5)})</span><span>${rp(p.gajiLembur)}</span></div>
${p.gajiPengganti>0?`<div class="sr"><span>Gaji Pengganti (${p.jamPengganti}j × ${rp(emp.gajiPerJam)})</span><span>${rp(p.gajiPengganti)}</span></div>`:""}
${p.bonus>0?`<div class="sr"><span>🎁 Bonus</span><span>${rp(p.bonus)}</span></div>`:""}
${p.internet>0?`<div class="sr"><span>📱 Paket Internet</span><span>${rp(p.internet)}</span></div>`:""}
<div class="sr tot"><span>💰 TOTAL DITERIMA</span><span>${rp(p.total)}</span></div>
</div></div>
<div class="ftr"><span>Diterbitkan: ${now2}</span><span>Toko Plastik Rezeki Berkah</span></div>
</div><script>window.onload=()=>window.print()</script></body></html>`;
}

// ─── THEME COLORS ─────────────────────────────────────────────────────────────
const C = {
  bg:"#f0faf5", card:"#ffffff", border:"#d1fae5",
  g1:"#059669", g2:"#10b981", g3:"#34d399",
  y1:"#f59e0b", y2:"#fbbf24", y3:"#fde68a",
  b1:"#0ea5e9", b2:"#38bdf8",
  o1:"#f97316", o2:"#fb923c",
  r1:"#ef4444", r2:"#fca5a5",
  p1:"#8b5cf6", p2:"#c4b5fd",
  text:"#1f2937", sub:"#6b7280", muted:"#9ca3af",
};

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400&display=swap');
*{box-sizing:border-box;margin:0;padding:0;}
body{background:${C.bg};font-family:'Plus Jakarta Sans',sans-serif;}
::-webkit-scrollbar{width:5px;}::-webkit-scrollbar-track{background:#e7f7ef;}::-webkit-scrollbar-thumb{background:${C.g1};border-radius:3px;}
.card{background:#fff;border:1.5px solid ${C.border};border-radius:14px;box-shadow:0 2px 12px rgba(5,150,105,.06);}
.card-y{background:linear-gradient(135deg,#fffbeb,#fef9c3);border:1.5px solid #fde68a;border-radius:14px;}
.card-g{background:linear-gradient(135deg,#ecfdf5,#d1fae5);border:1.5px solid #6ee7b7;border-radius:14px;}
.card-b{background:linear-gradient(135deg,#eff6ff,#dbeafe);border:1.5px solid #93c5fd;border-radius:14px;}
.card-o{background:linear-gradient(135deg,#fff7ed,#ffedd5);border:1.5px solid #fdba74;border-radius:14px;}
.card-p{background:linear-gradient(135deg,#faf5ff,#ede9fe);border:1.5px solid #c4b5fd;border-radius:14px;}
.btn-g{background:linear-gradient(135deg,${C.g1},${C.g2});color:#fff;border:none;padding:9px 18px;border-radius:9px;font-family:inherit;font-weight:700;cursor:pointer;transition:all .2s;font-size:12px;box-shadow:0 3px 10px rgba(5,150,105,.3);}
.btn-g:hover{transform:translateY(-2px);box-shadow:0 5px 15px rgba(5,150,105,.4);}
.btn-g:disabled{opacity:.35;cursor:default;transform:none;box-shadow:none;}
.btn-y{background:linear-gradient(135deg,${C.y1},${C.y2});color:#fff;border:none;padding:9px 18px;border-radius:9px;font-family:inherit;font-weight:700;cursor:pointer;transition:all .2s;font-size:12px;box-shadow:0 3px 10px rgba(245,158,11,.3);}
.btn-y:hover{transform:translateY(-2px);}
.btn-b{background:linear-gradient(135deg,${C.b1},${C.b2});color:#fff;border:none;padding:9px 18px;border-radius:9px;font-family:inherit;font-weight:700;cursor:pointer;transition:all .2s;font-size:12px;box-shadow:0 3px 10px rgba(14,165,233,.3);}
.btn-b:hover{transform:translateY(-2px);}
.btn-o{background:linear-gradient(135deg,${C.o1},${C.o2});color:#fff;border:none;padding:7px 14px;border-radius:8px;font-family:inherit;font-weight:700;cursor:pointer;transition:all .2s;font-size:11px;}
.btn-o:hover{transform:translateY(-1px);}
.btn-p{background:linear-gradient(135deg,${C.p1},${C.p2});color:#fff;border:none;padding:7px 14px;border-radius:8px;font-family:inherit;font-weight:700;cursor:pointer;transition:all .2s;font-size:11px;}
.btn-p:hover{transform:translateY(-1px);}
.btn-out{background:#fff;color:${C.g1};border:2px solid ${C.g1};padding:7px 14px;border-radius:8px;font-family:inherit;font-weight:700;cursor:pointer;transition:all .2s;font-size:12px;}
.btn-out:hover{background:#ecfdf5;}
.btn-red{background:#fff;color:${C.r1};border:1.5px solid #fca5a5;padding:6px 11px;border-radius:7px;font-family:inherit;font-weight:600;cursor:pointer;transition:all .2s;font-size:11px;}
.btn-red:hover{background:#fee2e2;}
.btn-sm{background:#f9fafb;color:${C.sub};border:1.5px solid #e5e7eb;padding:5px 9px;border-radius:6px;font-family:inherit;font-weight:600;cursor:pointer;transition:all .2s;font-size:11px;}
.btn-sm:hover{border-color:${C.g1};color:${C.g1};}
.inp{background:#f9fafb;border:1.5px solid #e5e7eb;color:${C.text};padding:9px 12px;border-radius:9px;font-family:inherit;font-size:13px;width:100%;outline:none;transition:all .2s;}
.inp:focus{border-color:${C.g1};background:#fff;box-shadow:0 0 0 3px rgba(5,150,105,.1);}
.badge{display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:20px;font-size:11px;font-weight:700;}
.bg{background:#d1fae5;color:#065f46;}.bb{background:#dbeafe;color:#1e40af;}.by{background:#fef3c7;color:#92400e;}.br{background:#fee2e2;color:#991b1b;}.bo{background:#ffedd5;color:#9a3412;}.bp{background:#ede9fe;color:#5b21b6;}
.ec{background:#fff;border:1.5px solid #e5e7eb;border-radius:12px;padding:13px 15px;transition:all .2s;cursor:default;}
.ec:hover{border-color:#6ee7b7;box-shadow:0 4px 16px rgba(5,150,105,.1);transform:translateY(-1px);}
.mb{position:fixed;inset:0;background:rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center;z-index:100;backdrop-filter:blur(6px);}
.md{background:#fff;border-radius:18px;padding:26px;min-width:320px;max-width:460px;width:92%;box-shadow:0 20px 60px rgba(0,0,0,.15);border:1.5px solid #e5e7eb;}
.nt{position:fixed;top:18px;right:18px;z-index:200;padding:11px 18px;border-radius:12px;font-size:13px;font-weight:700;animation:sli .3s ease;display:flex;align-items:center;gap:8px;}
@keyframes sli{from{transform:translateX(120px);opacity:0;}to{transform:translateX(0);opacity:1;}}
.hd{background:linear-gradient(135deg,${C.g1} 0%,#0d9488 50%,#0ea5e9 100%);padding:14px 20px 0;position:sticky;top:0;z-index:50;box-shadow:0 2px 16px rgba(5,150,105,.2);}
.tab{padding:8px 14px;border-radius:9px 9px 0 0;border:none;font-family:inherit;font-weight:700;cursor:pointer;transition:all .2s;font-size:12px;}
.tab-a{background:#fff;color:${C.g1};}
.tab-i{background:rgba(255,255,255,.15);color:rgba(255,255,255,.8);}
.tab-i:hover{background:rgba(255,255,255,.25);}
table{width:100%;border-collapse:collapse;font-size:12px;}
th{text-align:left;padding:9px 12px;color:${C.muted};font-weight:600;border-bottom:2px solid #e5e7eb;font-size:11px;text-transform:uppercase;letter-spacing:.03em;background:#f9fafb;}
td{padding:9px 12px;border-bottom:1px solid #f3f4f6;vertical-align:middle;}
tr:hover td{background:#f0fdf4;}
.scr{overflow-x:auto;}
.cal{display:grid;grid-template-columns:repeat(7,1fr);gap:3px;}
.cd{aspect-ratio:1;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:600;position:relative;}
.lbg{min-height:100vh;background:linear-gradient(135deg,#ecfdf5 0%,#d1fae5 30%,#fef9c3 70%,#fce7f3 100%);display:flex;align-items:center;justify-content:center;position:relative;overflow:hidden;}
.lbg::before{content:'🛍️';position:absolute;font-size:200px;opacity:.05;top:-40px;right:-40px;line-height:1;}
.lbg::after{content:'🏪';position:absolute;font-size:150px;opacity:.06;bottom:-20px;left:-20px;line-height:1;}
.lc{background:#fff;border:2px solid #6ee7b7;border-radius:22px;padding:36px;width:380px;position:relative;z-index:1;box-shadow:0 20px 60px rgba(5,150,105,.15);}
input[type=month]{color-scheme:light;}
.sec-title{font-size:17px;font-weight:800;color:${C.text};margin-bottom:14px;display:flex;align-items:center;gap:8px;}
.stripe{background:repeating-linear-gradient(45deg,transparent,transparent 4px,rgba(5,150,105,.03) 4px,rgba(5,150,105,.03) 8px);}
@keyframes pop{0%{transform:scale(.95);opacity:0;}100%{transform:scale(1);opacity:1;}}
.pop{animation:pop .2s ease;}
`;

export default function App() {
  const [users,setUsers]=useState(DEF_USERS);
  const [records,setRecords]=useState([]);
  const [session,setSession]=useState(null);
  const [lf,setLf]=useState({id:"",pw:""});
  const [lErr,setLErr]=useState("");
  const [tab,setTab]=useState("absen");
  const [now,setNow]=useState(new Date());
  const [modal,setModal]=useState(null);
  const [payMo,setPayMo]=useState(new Date().toISOString().slice(0,7));
  const [rekMo,setRekMo]=useState(new Date().toISOString().slice(0,7));
  const [notif,setNotif]=useState(null);
  const [nEmp,setNEmp]=useState({nama:"",jabatan:"",gajiPerJam:"",pw:""});
  const [mVal,setMVal]=useState("");
  const [mVal2,setMVal2]=useState("");

  useEffect(()=>{ try{const s=localStorage.getItem(SK);if(s){const d=JSON.parse(s);if(d.records)setRecords(d.records);if(d.users)setUsers(d.users);}}catch(e){} },[]);
  useEffect(()=>{ localStorage.setItem(SK,JSON.stringify({records,users})); },[records,users]);
  useEffect(()=>{ const t=setInterval(()=>setNow(new Date()),1000);return()=>clearInterval(t); },[]);

  const emps=users.filter(u=>u.role==="karyawan");
  const isAdmin=session?.role==="admin";
  const visEmps=isAdmin?emps:emps.filter(e=>e.id===session?.id);

  function sn(msg,type="ok"){setNotif({msg,type});setTimeout(()=>setNotif(null),3000);}

  // LOGIN
  function doLogin(){
    setLErr("");
    const u=users.find(u=>String(u.id)===lf.id.trim()&&u.pw===lf.pw);
    if(!u){setLErr("ID atau password salah!");return;}
    setSession(u);setTab("absen");
  }

  // ABSEN
  const getTR=(empId,isPengganti=false)=>records.find(r=>r.empId===empId&&r.tanggal===today()&&!r.isPengganti===!isPengganti);

  function doAbsen(empId,isPengganti=false){
    const ex=getTR(empId,isPengganti);const ts=new Date().toISOString();
    if(!ex){
      setRecords(p=>[...p,{id:Date.now(),empId,tanggal:today(),masuk:ts,keluar:null,lembur:0,status:"hadir",isPengganti}]);
      sn(isPengganti?"✅ Absen pengganti masuk!":"✅ Absen masuk berhasil!");
    } else if(!ex.keluar){
      setRecords(p=>p.map(r=>r.id===ex.id?{...r,keluar:ts}:r));
      sn(isPengganti?"✅ Absen pengganti keluar!":"✅ Absen keluar berhasil!");
    } else sn("Absen hari ini sudah lengkap.","warn");
  }

  function addLemburToday(empId,jam){
    const ex=getTR(empId);if(!ex){sn("Harus absen masuk dulu!","err");return;}
    setRecords(p=>p.map(r=>r.id===ex.id?{...r,lembur:(r.lembur||0)+jam}:r));
    sn(`✅ Lembur +${jam} jam ditambahkan!`);setModal(null);
  }

  function setLemburRec(recId,jam){setRecords(p=>p.map(r=>r.id===recId?{...r,lembur:Math.max(0,jam)}:r));sn("✅ Jam lembur diperbarui!");setModal(null);}

  // KARYAWAN
  function addEmp(){
    if(!nEmp.nama||!nEmp.jabatan||!nEmp.gajiPerJam||!nEmp.pw){sn("Lengkapi semua field!","err");return;}
    const g=Number(nEmp.gajiPerJam);
    setUsers(p=>[...p,{id:Date.now(),nama:nEmp.nama,role:"karyawan",pw:nEmp.pw,jabatan:nEmp.jabatan,gajiPerJam:g,tarifLembur:Math.round(g*1.5),bonus:0,paketInternet:50000}]);
    setNEmp({nama:"",jabatan:"",gajiPerJam:"",pw:""});sn("✅ Karyawan ditambahkan!");
  }
  function delEmp(id){setUsers(p=>p.filter(e=>e.id!==id));setRecords(p=>p.filter(r=>r.empId!==id));sn("Karyawan dihapus.","warn");}
  function updateEmpField(empId,field,val){setUsers(p=>p.map(u=>u.id===empId?{...u,[field]:Number(val)}:u));}

  // EXPORT SLIP
  function exportSlip(empId,month){
    const emp=users.find(e=>e.id===empId);const p=calcPay(emp,records,month);
    const html=makeSlip(emp,p,month);const w=window.open("","_blank");
    if(w){w.document.write(html);w.document.close();}else sn("Izinkan pop-up browser!","warn");
  }

  // REKAP
  function getRekap(empId,month){
    const [yr,mo]=month.split("-").map(Number);
    const dim=new Date(yr,mo,0).getDate();const fd=new Date(yr,mo-1,1).getDay();
    const map={};
    records.filter(r=>r.empId===empId&&r.tanggal.startsWith(month)&&!r.isPengganti).forEach(r=>{map[r.tanggal]=r;});
    const mapP={};
    records.filter(r=>r.empId===empId&&r.tanggal.startsWith(month)&&r.isPengganti).forEach(r=>{mapP[r.tanggal]=r;});
    return{dim,fd,map,mapP,yr,mo};
  }

  const TABS_ADM=[
    {key:"absen",label:"Absensi",icon:"⏱️"},
    {key:"pengganti",label:"Pengganti",icon:"🔄"},
    {key:"rekap",label:"Rekap",icon:"📅"},
    {key:"riwayat",label:"Riwayat",icon:"📋"},
    {key:"payroll",label:"Payroll",icon:"💰"},
    {key:"karyawan",label:"Karyawan",icon:"👥"},
  ];
  const TABS_EMP=[
    {key:"absen",label:"Absensi",icon:"⏱️"},
    {key:"pengganti",label:"Pengganti",icon:"🔄"},
    {key:"rekap",label:"Rekap Saya",icon:"📅"},
    {key:"riwayat",label:"Riwayat",icon:"📋"},
    {key:"payroll",label:"Slip Gaji",icon:"💰"},
  ];
  const tabs=isAdmin?TABS_ADM:TABS_EMP;

  // ── LOGIN SCREEN ─────────────────────────────────────────────────────────────
  if(!session) return (
    <div className="lbg">
      <style>{CSS}</style>
      <div className="lc pop">
        <div style={{textAlign:"center",marginBottom:26}}>
          <div style={{fontSize:36,marginBottom:8}}>🏪</div>
          <div style={{fontFamily:"inherit",fontSize:20,fontWeight:800,color:C.g1,lineHeight:1.2}}>Toko Plastik</div>
          <div style={{fontFamily:"inherit",fontSize:16,fontWeight:700,color:C.text}}>Rezeki Berkah</div>
          <div style={{fontSize:11,color:C.muted,marginTop:4}}>Sistem Absensi & Penggajian</div>
        </div>
        <div style={{marginBottom:13}}>
          <div style={{fontSize:11,color:C.sub,marginBottom:5,fontWeight:600}}>ID PENGGUNA</div>
          <input className="inp" placeholder="Contoh: admin atau 1" value={lf.id} onChange={e=>setLf(p=>({...p,id:e.target.value}))} onKeyDown={e=>e.key==="Enter"&&doLogin()} />
        </div>
        <div style={{marginBottom:18}}>
          <div style={{fontSize:11,color:C.sub,marginBottom:5,fontWeight:600}}>PASSWORD</div>
          <input className="inp" type="password" placeholder="Password" value={lf.pw} onChange={e=>setLf(p=>({...p,pw:e.target.value}))} onKeyDown={e=>e.key==="Enter"&&doLogin()} />
        </div>
        {lErr&&<div style={{fontSize:12,color:C.r1,marginBottom:12,textAlign:"center",fontWeight:600,background:"#fee2e2",padding:"8px 12px",borderRadius:8}}>{lErr}</div>}
        <button className="btn-g" style={{width:"100%",padding:"13px",fontSize:14}} onClick={doLogin}>Masuk ke Sistem →</button>
        <div style={{marginTop:20,background:"#f0fdf4",borderRadius:10,padding:12,fontSize:11}}>
          <div style={{color:C.g1,marginBottom:6,fontWeight:700}}>🔑 Akun Demo:</div>
          <div style={{color:C.sub}}>Pemilik: <b style={{color:C.g1}}>admin</b> / <b style={{color:C.g1}}>admin123</b></div>
          <div style={{color:C.sub,marginTop:2}}>Karyawan: ID <b style={{color:C.g1}}>1</b> / <b style={{color:C.g1}}>budi123</b></div>
          <div style={{color:C.muted,marginTop:2,fontSize:10}}>ID 2:sari123 · ID 3:ahmad123 · ID 4:rina123</div>
        </div>
      </div>
    </div>
  );

  return (
    <div style={{minHeight:"100vh",background:C.bg,fontFamily:"'Plus Jakarta Sans',sans-serif",color:C.text}}>
      <style>{CSS}</style>

      {/* NOTIF */}
      {notif&&(
        <div className="nt" style={{background:notif.type==="err"?"#fee2e2":notif.type==="warn"?"#fef9c3":"#d1fae5",border:`2px solid ${notif.type==="err"?C.r1:notif.type==="warn"?C.y1:C.g1}`,color:notif.type==="err"?C.r1:notif.type==="warn"?"#92400e":C.g1}}>
          {notif.msg}
        </div>
      )}

      {/* MODAL */}
      {modal&&(
        <div className="mb" onClick={()=>setModal(null)}>
          <div className="md pop" onClick={e=>e.stopPropagation()}>

            {modal.type==="lembur"&&(<>
              <div style={{fontSize:16,fontWeight:800,marginBottom:4,color:C.text}}>⏰ Tambah Lembur Hari Ini</div>
              <div style={{fontSize:12,color:C.sub,marginBottom:18}}>{users.find(e=>e.id===modal.empId)?.nama}</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:14}}>
                {[1,2,3,4].map(j=>(
                  <button key={j} className="btn-y" style={{padding:"13px",fontSize:15}} onClick={()=>addLemburToday(modal.empId,j)}>+{j} Jam</button>
                ))}
              </div>
              <button className="btn-out" style={{width:"100%"}} onClick={()=>setModal(null)}>Batal</button>
            </>)}

            {modal.type==="editLembur"&&(<>
              <div style={{fontSize:16,fontWeight:800,marginBottom:4}}>✏️ Edit Jam Lembur</div>
              <div style={{fontSize:12,color:C.sub,marginBottom:3}}>{users.find(e=>e.id===modal.empId)?.nama}</div>
              <div style={{fontSize:11,color:C.muted,marginBottom:18}}>{fmtD(modal.tanggal)}</div>
              <div style={{fontSize:11,color:C.sub,marginBottom:5,fontWeight:600}}>JAM LEMBUR</div>
              <input className="inp" type="number" min="0" max="24" value={mVal} onChange={e=>setMVal(e.target.value)} placeholder="0" style={{marginBottom:14}} />
              <div style={{display:"flex",gap:8}}>
                <button className="btn-g" style={{flex:1}} onClick={()=>setLemburRec(modal.recordId,Number(mVal))}>Simpan</button>
                <button className="btn-out" onClick={()=>setModal(null)}>Batal</button>
              </div>
            </>)}

            {modal.type==="editTarif"&&(<>
              <div style={{fontSize:16,fontWeight:800,marginBottom:4}}>⚙️ Edit Tarif Lembur</div>
              <div style={{fontSize:12,color:C.sub,marginBottom:18}}>{users.find(e=>e.id===modal.empId)?.nama}</div>
              <div style={{fontSize:11,color:C.sub,marginBottom:5,fontWeight:600}}>TARIF PER JAM LEMBUR (Rp)</div>
              <input className="inp" type="number" value={mVal} onChange={e=>setMVal(e.target.value)} placeholder="22500" style={{marginBottom:14}} />
              <div style={{display:"flex",gap:8}}>
                <button className="btn-g" style={{flex:1}} onClick={()=>{updateEmpField(modal.empId,"tarifLembur",mVal);sn("✅ Tarif lembur diperbarui!");setModal(null);}}>Simpan</button>
                <button className="btn-out" onClick={()=>setModal(null)}>Batal</button>
              </div>
            </>)}

            {modal.type==="editBonus"&&(<>
              <div style={{fontSize:16,fontWeight:800,marginBottom:4}}>🎁 Atur Bonus & Paket Internet</div>
              <div style={{fontSize:12,color:C.sub,marginBottom:18}}>{users.find(e=>e.id===modal.empId)?.nama} — {moLabel(payMo)}</div>
              <div style={{fontSize:11,color:C.sub,marginBottom:5,fontWeight:600}}>BONUS (Rp)</div>
              <input className="inp" type="number" value={mVal} onChange={e=>setMVal(e.target.value)} placeholder="0" style={{marginBottom:12}} />
              <div style={{fontSize:11,color:C.sub,marginBottom:5,fontWeight:600}}>PAKET INTERNET (Rp)</div>
              <input className="inp" type="number" value={mVal2} onChange={e=>setMVal2(e.target.value)} placeholder="50000" style={{marginBottom:14}} />
              <div style={{display:"flex",gap:8}}>
                <button className="btn-g" style={{flex:1}} onClick={()=>{
                  setUsers(p=>p.map(u=>u.id===modal.empId?{...u,bonus:Number(mVal),paketInternet:Number(mVal2)}:u));
                  sn("✅ Bonus & paket internet diperbarui!");setModal(null);
                }}>Simpan</button>
                <button className="btn-out" onClick={()=>setModal(null)}>Batal</button>
              </div>
            </>)}

          </div>
        </div>
      )}

      {/* HEADER */}
      <div className="hd">
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10,flexWrap:"wrap",gap:10}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <div style={{fontSize:28}}>🏪</div>
            <div>
              <div style={{fontSize:16,fontWeight:800,color:"#fff",lineHeight:1.1}}>Toko Plastik <span style={{color:"#a7f3d0"}}>Rezeki Berkah</span></div>
              <div style={{fontSize:10,color:"rgba(255,255,255,.7)",marginTop:1}}>
                Halo, <b style={{color:"#fde68a"}}>{session.nama}</b> ·{" "}
                <span style={{background:"rgba(255,255,255,.2)",padding:"1px 7px",borderRadius:10,fontSize:10,fontWeight:700}}>{isAdmin?"👑 Pemilik":"👤 Karyawan"}</span>
              </div>
            </div>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:12}}>
            <div style={{textAlign:"right"}}>
              <div style={{fontWeight:800,fontSize:22,color:"#fde68a",letterSpacing:-1}}>
                {now.toLocaleTimeString("id-ID",{hour:"2-digit",minute:"2-digit",second:"2-digit"})}
              </div>
              <div style={{fontSize:10,color:"rgba(255,255,255,.6)"}}>
                {now.toLocaleDateString("id-ID",{weekday:"long",day:"2-digit",month:"short",year:"numeric"})}
              </div>
            </div>
            <button className="btn-out" style={{fontSize:11,padding:"6px 12px"}} onClick={()=>{setSession(null);setTab("absen");}}>Keluar ↗</button>
          </div>
        </div>
        <div style={{display:"flex",gap:2,flexWrap:"wrap"}}>
          {tabs.map(t=>(
            <button key={t.key} onClick={()=>setTab(t.key)} className={`tab ${tab===t.key?"tab-a":"tab-i"}`}>
              {t.icon} {t.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{padding:18,maxWidth:1060,margin:"0 auto"}}>

        {/* ══════ ABSENSI ══════ */}
        {tab==="absen"&&(
          <div>
            <div className="sec-title">⏱️ Absensi Hari Ini — {fmtD(today())}</div>
            <div style={{display:"grid",gap:9}}>
              {visEmps.map(emp=>{
                const rec=getTR(emp.id);
                const st=!rec?"belum":rec.keluar?"selesai":"masuk";
                const jam=rec?.masuk&&rec?.keluar?hrs(rec.masuk,rec.keluar):null;
                const colors=[["#ecfdf5","#6ee7b7"],["#fef9c3","#fde68a"],["#dbeafe","#93c5fd"],["#ffedd5","#fdba74"],["#ede9fe","#c4b5fd"]];
                const [bg,bd]=colors[Number(emp.id)%colors.length]||colors[0];
                return (
                  <div key={emp.id} className="ec" style={{background:bg,borderColor:bd}}>
                    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:10}}>
                      <div style={{display:"flex",alignItems:"center",gap:11}}>
                        <div style={{width:42,height:42,borderRadius:"50%",background:bd,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,fontWeight:800,color:"#fff",border:"2px solid rgba(0,0,0,.1)"}}>
                          {emp.nama[0]}
                        </div>
                        <div>
                          <div style={{fontWeight:800,fontSize:14}}>{emp.nama}</div>
                          <div style={{fontSize:11,color:C.sub}}>{emp.jabatan} · {rp(emp.gajiPerJam)}/jam</div>
                        </div>
                      </div>
                      <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
                        {rec&&(
                          <div style={{fontSize:10,color:C.sub,textAlign:"right",lineHeight:1.8,background:"rgba(255,255,255,.6)",padding:"4px 8px",borderRadius:7}}>
                            {rec.masuk&&<div>Masuk <b style={{color:C.g1}}>{fmtT(rec.masuk)}</b></div>}
                            {rec.keluar&&<div>Keluar <b style={{color:C.o1}}>{fmtT(rec.keluar)}</b></div>}
                            {jam!=null&&<div>Durasi <b>{Math.floor(jam)}j{Math.round((jam%1)*60)}m</b></div>}
                            {(rec.lembur||0)>0&&<div>Lembur <b style={{color:C.b1}}>{rec.lembur}j</b></div>}
                          </div>
                        )}
                        <span className={`badge ${st==="belum"?"br":st==="masuk"?"bg":"by"}`}>
                          {st==="belum"?"● Belum":st==="masuk"?"● Kerja":"✓ Selesai"}
                        </span>
                        {(isAdmin||session.id===emp.id)&&(
                          <button className="btn-g" onClick={()=>doAbsen(emp.id)} disabled={st==="selesai"}>
                            {st==="belum"?"🟢 Absen Masuk":st==="masuk"?"🔴 Absen Keluar":"✓"}
                          </button>
                        )}
                        <button className="btn-y" onClick={()=>setModal({type:"lembur",empId:emp.id})}>⏰ + Lembur</button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            {isAdmin&&(
              <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10,marginTop:18}}>
                {[
                  {l:"Hadir Hari Ini",v:records.filter(r=>r.tanggal===today()&&r.masuk&&!r.isPengganti).length,i:"✅",cls:"card-g"},
                  {l:"Sedang Bekerja",v:records.filter(r=>r.tanggal===today()&&r.masuk&&!r.keluar&&!r.isPengganti).length,i:"⚡",cls:"card-y"},
                  {l:"Sudah Pulang",v:records.filter(r=>r.tanggal===today()&&r.keluar&&!r.isPengganti).length,i:"🏠",cls:"card-b"},
                ].map(s=>(
                  <div key={s.l} className={s.cls} style={{padding:16,textAlign:"center"}}>
                    <div style={{fontSize:26,marginBottom:4}}>{s.i}</div>
                    <div style={{fontSize:28,fontWeight:800,color:C.text}}>{s.v}</div>
                    <div style={{fontSize:11,color:C.sub,marginTop:3,fontWeight:600}}>{s.l}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ══════ PENGGANTI ══════ */}
        {tab==="pengganti"&&(
          <div>
            <div className="sec-title">🔄 Absen Pengganti Hari Ini</div>
            <div className="card-y" style={{padding:14,marginBottom:16,fontSize:12,color:"#92400e",borderRadius:12}}>
              💡 <b>Absen Pengganti</b> adalah untuk karyawan yang menggantikan shift orang lain. Jam kerja pengganti dihitung sebagai <b>Gaji Pengganti</b> terpisah dalam slip gaji.
            </div>
            <div style={{display:"grid",gap:9}}>
              {visEmps.map(emp=>{
                const rec=records.find(r=>r.empId===emp.id&&r.tanggal===today()&&r.isPengganti);
                const st=!rec?"belum":rec.keluar?"selesai":"masuk";
                const jam=rec?.masuk&&rec?.keluar?hrs(rec.masuk,rec.keluar):null;
                return (
                  <div key={emp.id} className="ec" style={{background:"#fffbeb",borderColor:"#fde68a"}}>
                    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:10}}>
                      <div style={{display:"flex",alignItems:"center",gap:11}}>
                        <div style={{width:40,height:40,borderRadius:"50%",background:"#fde68a",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,fontWeight:800,color:"#92400e"}}>
                          🔄
                        </div>
                        <div>
                          <div style={{fontWeight:800,fontSize:14}}>{emp.nama}</div>
                          <div style={{fontSize:11,color:C.sub}}>{emp.jabatan} · Tarif pengganti: {rp(emp.gajiPerJam)}/jam</div>
                        </div>
                      </div>
                      <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
                        {rec&&(
                          <div style={{fontSize:10,color:C.sub,textAlign:"right",lineHeight:1.8,background:"rgba(255,255,255,.7)",padding:"4px 8px",borderRadius:7}}>
                            {rec.masuk&&<div>Masuk <b style={{color:"#d97706"}}>{fmtT(rec.masuk)}</b></div>}
                            {rec.keluar&&<div>Keluar <b style={{color:C.o1}}>{fmtT(rec.keluar)}</b></div>}
                            {jam!=null&&<div>Durasi <b>{Math.floor(jam)}j{Math.round((jam%1)*60)}m</b></div>}
                          </div>
                        )}
                        <span className={`badge ${st==="belum"?"br":st==="masuk"?"by":"bg"}`}>
                          {st==="belum"?"● Belum":st==="masuk"?"🔄 Pengganti Aktif":"✓ Selesai"}
                        </span>
                        {(isAdmin||session.id===emp.id)&&(
                          <button className="btn-y" onClick={()=>doAbsen(emp.id,true)} disabled={st==="selesai"}>
                            {st==="belum"?"🟡 Mulai Pengganti":st==="masuk"?"⏹ Selesai Pengganti":"✓"}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            {/* Rekap pengganti bulan ini */}
            <div className="sec-title" style={{marginTop:22}}>📊 Rekap Pengganti Bulan Ini</div>
            <div className="card scr">
              <table>
                <thead><tr><th>Karyawan</th><th>Tanggal</th><th>Masuk</th><th>Keluar</th><th>Durasi</th><th>Gaji Pengganti</th></tr></thead>
                <tbody>
                  {records.filter(r=>r.isPengganti&&r.tanggal.startsWith(new Date().toISOString().slice(0,7))&&(isAdmin||r.empId===session.id)).reverse().map(r=>{
                    const emp=users.find(e=>e.id===r.empId);if(!emp)return null;
                    const jam=r.masuk&&r.keluar?hrs(r.masuk,r.keluar):null;
                    const gaji=jam!=null?Math.round(jam*emp.gajiPerJam):0;
                    return (
                      <tr key={r.id}>
                        <td><b>{emp.nama}</b><div style={{fontSize:10,color:C.muted}}>{emp.jabatan}</div></td>
                        <td style={{color:C.sub}}>{fmtD(r.tanggal)}</td>
                        <td>{r.masuk?<span style={{color:C.g1,fontWeight:600}}>{fmtT(r.masuk)}</span>:"—"}</td>
                        <td>{r.keluar?<span style={{color:C.o1,fontWeight:600}}>{fmtT(r.keluar)}</span>:<span className="badge by">Aktif</span>}</td>
                        <td>{jam!=null?`${Math.floor(jam)}j${Math.round((jam%1)*60)}m`:"—"}</td>
                        <td style={{color:C.g1,fontWeight:700}}>{gaji>0?rp(gaji):"—"}</td>
                      </tr>
                    );
                  })}
                  {records.filter(r=>r.isPengganti&&r.tanggal.startsWith(new Date().toISOString().slice(0,7))&&(isAdmin||r.empId===session.id)).length===0&&(
                    <tr><td colSpan={6} style={{textAlign:"center",color:C.muted,padding:24}}>Belum ada data pengganti bulan ini</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ══════ REKAP ══════ */}
        {tab==="rekap"&&(
          <div>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16,flexWrap:"wrap",gap:10}}>
              <div className="sec-title" style={{marginBottom:0}}>📅 Rekap Absensi Bulanan</div>
              <div style={{display:"flex",alignItems:"center",gap:8}}>
                <label style={{fontSize:11,color:C.sub,fontWeight:600}}>Bulan:</label>
                <input type="month" value={rekMo} onChange={e=>setRekMo(e.target.value)} className="inp" style={{width:"auto"}} />
              </div>
            </div>
            {visEmps.map(emp=>{
              const{dim,fd,map,mapP,yr,mo}=getRekap(emp.id,rekMo);
              const hadir=Object.values(map).filter(r=>r.masuk).length;
              const lembur=Object.values(map).reduce((a,r)=>a+(r.lembur||0),0);
              const totalJam=Math.round(Object.values(map).reduce((a,r)=>r.masuk&&r.keluar?a+hrs(r.masuk,r.keluar):a,0)*10)/10;
              const pengganti=Object.values(mapP).filter(r=>r.masuk).length;
              const dayNames=["Min","Sen","Sel","Rab","Kam","Jum","Sab"];
              const colors=[["#ecfdf5","#6ee7b7","#065f46"],["#fef9c3","#fde68a","#92400e"],["#dbeafe","#93c5fd","#1e40af"],["#ffedd5","#fdba74","#9a3412"],["#ede9fe","#c4b5fd","#5b21b6"]];
              const[cbg,cbd,ctxt]=colors[Number(emp.id)%colors.length]||colors[0];
              return (
                <div key={emp.id} style={{background:"#fff",border:`2px solid ${cbd}`,borderRadius:14,marginBottom:14,padding:18,boxShadow:"0 2px 12px rgba(0,0,0,.05)"}}>
                  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:14,flexWrap:"wrap",gap:10}}>
                    <div style={{display:"flex",alignItems:"center",gap:10}}>
                      <div style={{width:38,height:38,borderRadius:"50%",background:cbg,border:`2px solid ${cbd}`,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:800,fontSize:16,color:ctxt}}>{emp.nama[0]}</div>
                      <div>
                        <div style={{fontWeight:800,fontSize:14}}>{emp.nama}</div>
                        <div style={{fontSize:10,color:C.sub}}>{moLabel(rekMo)}</div>
                      </div>
                    </div>
                    <div style={{display:"flex",gap:14,flexWrap:"wrap"}}>
                      {[
                        {l:"Hadir",v:hadir,c:C.g1},{l:"Lembur",v:lembur+"j",c:C.b1},
                        {l:"Pengganti",v:pengganti,c:C.y1},{l:"Total Jam",v:totalJam+"j",c:C.o1},
                      ].map(s=>(
                        <div key={s.l} style={{textAlign:"center",background:"#f9fafb",padding:"6px 12px",borderRadius:8}}>
                          <div style={{fontWeight:800,fontSize:18,color:s.c}}>{s.v}</div>
                          <div style={{fontSize:10,color:C.muted,fontWeight:600}}>{s.l}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="cal" style={{marginBottom:5}}>
                    {dayNames.map(d=><div key={d} style={{textAlign:"center",fontSize:9,color:C.muted,padding:"3px 0",fontWeight:600}}>{d}</div>)}
                  </div>
                  <div className="cal">
                    {Array.from({length:fd}).map((_,i)=><div key={"e"+i}/>)}
                    {Array.from({length:dim}).map((_,i)=>{
                      const day=i+1;
                      const ds=`${yr}-${String(mo).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
                      const rec=map[ds];const recP=mapP[ds];
                      const isWe=(fd+i)%7===0||(fd+i)%7===6;
                      const hasPeng=!!recP?.masuk;
                      let bg2=isWe?"#f3f4f6":"#f9fafb",bc="#e5e7eb",co=isWe?"#9ca3af":"#d1d5db";
                      if(rec?.keluar){bg2="#d1fae5";bc="#6ee7b7";co="#065f46";}
                      else if(rec?.masuk){bg2="#fef9c3";bc="#fde68a";co="#92400e";}
                      return (
                        <div key={day} className="cd" style={{background:bg2,border:`1.5px solid ${bc}`,color:co,fontWeight:700,fontSize:11}}
                          title={[rec?`${rec.masuk?fmtT(rec.masuk):""}${rec.keluar?" – "+fmtT(rec.keluar):" (aktif)"}${(rec.lembur||0)>0?" | Lembur: "+rec.lembur+"j":""}`:isWe?"Weekend":"Tidak hadir",hasPeng?"🔄 Ada pengganti":""].filter(Boolean).join("\n")}>
                          {day}
                          {(rec?.lembur||0)>0&&<div style={{position:"absolute",top:1,right:1,width:5,height:5,background:C.b1,borderRadius:"50%"}}/>}
                          {hasPeng&&<div style={{position:"absolute",bottom:1,right:1,width:5,height:5,background:C.y1,borderRadius:"50%"}}/>}
                        </div>
                      );
                    })}
                  </div>
                  <div style={{display:"flex",gap:12,marginTop:9,fontSize:10,color:C.muted,flexWrap:"wrap"}}>
                    <span>🟩 Hadir</span><span>🟨 Belum keluar</span>
                    <span>🔵 Ada lembur</span><span>🟡 Ada pengganti</span><span>⬜ Weekend</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ══════ RIWAYAT ══════ */}
        {tab==="riwayat"&&(
          <div>
            <div className="sec-title">📋 Riwayat Absensi</div>
            <div className="card scr">
              <table>
                <thead><tr>
                  <th>Karyawan</th><th>Tanggal</th><th>Tipe</th><th>Masuk</th><th>Keluar</th>
                  <th>Jam Kerja</th><th>Lembur</th><th>Estimasi Gaji</th>
                  {isAdmin&&<th>Edit</th>}
                </tr></thead>
                <tbody>
                  {[...records].filter(r=>isAdmin||r.empId===session.id).reverse().map(r=>{
                    const emp=users.find(e=>e.id===r.empId);if(!emp)return null;
                    const jam=r.masuk&&r.keluar?hrs(r.masuk,r.keluar):null;
                    const tarif=r.isPengganti?emp.gajiPerJam:(emp.tarifLembur||emp.gajiPerJam*1.5);
                    const est=jam!=null?Math.round(jam*(r.isPengganti?emp.gajiPerJam:emp.gajiPerJam)+(r.lembur||0)*tarif):0;
                    return (
                      <tr key={r.id} style={{background:r.isPengganti?"#fffbeb":""}}>
                        <td><div style={{fontWeight:700}}>{emp.nama}</div><div style={{fontSize:10,color:C.muted}}>{emp.jabatan}</div></td>
                        <td style={{color:C.sub,fontWeight:500}}>{fmtD(r.tanggal)}</td>
                        <td>{r.isPengganti?<span className="badge by">🔄 Pengganti</span>:<span className="badge bg">✓ Normal</span>}</td>
                        <td>{r.masuk?<span style={{color:C.g1,fontWeight:600}}>{fmtT(r.masuk)}</span>:"—"}</td>
                        <td>{r.keluar?<span style={{color:C.o1,fontWeight:600}}>{fmtT(r.keluar)}</span>:<span className="badge bg">Aktif</span>}</td>
                        <td>{jam!=null?`${Math.floor(jam)}j${Math.round((jam%1)*60)}m`:"—"}</td>
                        <td>{!r.isPengganti&&(r.lembur||0)>0?<span className="badge bb">+{r.lembur}j</span>:<span style={{color:"#e5e7eb"}}>—</span>}</td>
                        <td style={{color:C.g1,fontWeight:700}}>{est>0?rp(est):"—"}</td>
                        {isAdmin&&(
                          <td>{!r.isPengganti&&<button className="btn-sm" onClick={()=>{setMVal(String(r.lembur||0));setModal({type:"editLembur",recordId:r.id,empId:r.empId,tanggal:r.tanggal});}}>✏️ Lembur</button>}</td>
                        )}
                      </tr>
                    );
                  })}
                  {records.filter(r=>isAdmin||r.empId===session.id).length===0&&(
                    <tr><td colSpan={9} style={{textAlign:"center",color:C.muted,padding:28}}>Belum ada data absensi</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ══════ PAYROLL ══════ */}
        {tab==="payroll"&&(
          <div>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16,flexWrap:"wrap",gap:10}}>
              <div className="sec-title" style={{marginBottom:0}}>💰 {isAdmin?"Payroll Bulanan":"Slip Gaji Saya"}</div>
              <div style={{display:"flex",alignItems:"center",gap:8}}>
                <label style={{fontSize:11,color:C.sub,fontWeight:600}}>Periode:</label>
                <input type="month" value={payMo} onChange={e=>setPayMo(e.target.value)} className="inp" style={{width:"auto"}} />
              </div>
            </div>

            {isAdmin&&(()=>{
              const tots=emps.map(e=>calcPay(e,records,payMo));
              const grand=tots.reduce((a,t)=>a+t.total,0);
              const jamTot=tots.reduce((a,t)=>a+t.totalJam,0);
              const bonTot=tots.reduce((a,t)=>a+t.bonus,0);
              const intTot=tots.reduce((a,t)=>a+t.internet,0);
              return (
                <div style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:10,marginBottom:18}}>
                  <div className="card-g" style={{padding:16,gridColumn:"span 2"}}>
                    <div style={{fontSize:11,color:C.g1,marginBottom:4,fontWeight:700}}>💰 TOTAL PENGGAJIAN {moLabel(payMo).toUpperCase()}</div>
                    <div style={{fontWeight:800,fontSize:26,color:C.g1}}>{rp(grand)}</div>
                    <div style={{fontSize:11,color:C.sub,marginTop:3}}>{emps.length} karyawan · Bonus: {rp(bonTot)} · Internet: {rp(intTot)}</div>
                  </div>
                  <div className="card-b" style={{padding:14}}>
                    <div style={{fontSize:10,color:C.b1,fontWeight:700,marginBottom:3}}>TOTAL JAM KERJA</div>
                    <div style={{fontWeight:800,fontSize:20,color:C.text}}>{Math.round(jamTot)} jam</div>
                  </div>
                  <div className="card-y" style={{padding:14}}>
                    <div style={{fontSize:10,color:C.y1,fontWeight:700,marginBottom:3}}>BONUS + INTERNET</div>
                    <div style={{fontWeight:800,fontSize:20,color:C.text}}>{rp(bonTot+intTot)}</div>
                  </div>
                </div>
              );
            })()}

            <div style={{display:"grid",gap:10}}>
              {visEmps.map(emp=>{
                const p=calcPay(emp,records,payMo);
                const colors=[["card-g","#059669"],["card-y","#d97706"],["card-b","#0369a1"],["card-o","#ea580c"],["card-p","#7c3aed"]];
                const[cls,accent]=colors[Number(emp.id)%colors.length]||colors[0];
                return (
                  <div key={emp.id} className="card" style={{overflow:"hidden"}}>
                    <div style={{padding:"14px 17px",display:"flex",alignItems:"center",justifyContent:"space-between",borderBottom:`2px solid ${accent}20`,flexWrap:"wrap",gap:8,background:`linear-gradient(135deg,${accent}08,transparent)`}}>
                      <div style={{display:"flex",alignItems:"center",gap:11}}>
                        <div style={{width:40,height:40,borderRadius:"50%",background:`${accent}20`,border:`2px solid ${accent}60`,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:800,fontSize:16,color:accent}}>{emp.nama[0]}</div>
                        <div>
                          <div style={{fontWeight:800,fontSize:14}}>{emp.nama}</div>
                          <div style={{fontSize:10,color:C.sub}}>{emp.jabatan} · lembur {rp(emp.tarifLembur||emp.gajiPerJam*1.5)}/jam</div>
                        </div>
                      </div>
                      <div style={{display:"flex",alignItems:"center",gap:10}}>
                        <div style={{fontWeight:800,fontSize:19,color:accent}}>{rp(p.total)}</div>
                        {isAdmin&&<button className="btn-o" onClick={()=>{setMVal(String(emp.bonus||0));setMVal2(String(emp.paketInternet||0));setModal({type:"editBonus",empId:emp.id});}}>🎁 Bonus/Internet</button>}
                        <button className="btn-b" onClick={()=>exportSlip(emp.id,payMo)}>⬇️ Slip</button>
                      </div>
                    </div>
                    <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",padding:"12px 17px",gap:6,background:"#fafafa"}}>
                      {[
                        {l:"Hari Hadir",v:p.hadir+"h",i:"📅"},
                        {l:"Jam Kerja",v:p.totalJam+"j",i:"⏱️"},
                        {l:"Jam Lembur",v:p.totalLembur+"j",i:"🌙"},
                        {l:"Jam Pengganti",v:p.jamPengganti+"j",i:"🔄"},
                      ].map(s=>(
                        <div key={s.l} style={{textAlign:"center",background:"#fff",borderRadius:8,padding:"7px 4px",border:"1px solid #f0f0f0"}}>
                          <div style={{fontSize:14}}>{s.i}</div>
                          <div style={{fontWeight:800,fontSize:14,color:C.text,marginTop:2}}>{s.v}</div>
                          <div style={{fontSize:9,color:C.muted,fontWeight:600}}>{s.l}</div>
                        </div>
                      ))}
                    </div>
                    <div style={{padding:"0 17px 12px",display:"flex",gap:8,flexWrap:"wrap"}}>
                      <span style={{fontSize:12,color:C.sub}}>Pokok: <b style={{color:C.text}}>{rp(p.gajiPokok)}</b></span>
                      {p.gajiLembur>0&&<span style={{fontSize:12,color:C.sub}}>+ Lembur: <b style={{color:C.b1}}>{rp(p.gajiLembur)}</b></span>}
                      {p.gajiPengganti>0&&<span style={{fontSize:12,color:C.sub}}>+ Pengganti: <b style={{color:C.y1}}>{rp(p.gajiPengganti)}</b></span>}
                      {p.bonus>0&&<span style={{fontSize:12,color:C.sub}}>+ Bonus: <b style={{color:C.o1}}>{rp(p.bonus)}</b></span>}
                      {p.internet>0&&<span style={{fontSize:12,color:C.sub}}>+ Internet: <b style={{color:C.p1}}>{rp(p.internet)}</b></span>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ══════ KARYAWAN ══════ */}
        {tab==="karyawan"&&isAdmin&&(
          <div>
            <div className="sec-title">👥 Manajemen Karyawan</div>
            <div className="card-g" style={{padding:16,marginBottom:16}}>
              <div style={{fontSize:12,color:C.g1,marginBottom:11,fontWeight:700}}>➕ TAMBAH KARYAWAN BARU</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:9,marginBottom:10}}>
                <div><div style={{fontSize:10,color:C.sub,marginBottom:5,fontWeight:600}}>NAMA LENGKAP</div><input className="inp" placeholder="Nama karyawan" value={nEmp.nama} onChange={e=>setNEmp(p=>({...p,nama:e.target.value}))} /></div>
                <div><div style={{fontSize:10,color:C.sub,marginBottom:5,fontWeight:600}}>JABATAN</div><input className="inp" placeholder="Jabatan" value={nEmp.jabatan} onChange={e=>setNEmp(p=>({...p,jabatan:e.target.value}))} /></div>
                <div><div style={{fontSize:10,color:C.sub,marginBottom:5,fontWeight:600}}>GAJI PER JAM (Rp)</div><input className="inp" type="number" placeholder="15000" value={nEmp.gajiPerJam} onChange={e=>setNEmp(p=>({...p,gajiPerJam:e.target.value}))} /></div>
                <div><div style={{fontSize:10,color:C.sub,marginBottom:5,fontWeight:600}}>PASSWORD LOGIN</div><input className="inp" placeholder="Password" value={nEmp.pw} onChange={e=>setNEmp(p=>({...p,pw:e.target.value}))} /></div>
              </div>
              <button className="btn-g" onClick={addEmp}>➕ Tambah Karyawan</button>
            </div>
            <div style={{display:"grid",gap:9}}>
              {emps.map(emp=>{
                const colors=[["#ecfdf5","#6ee7b7","#065f46"],["#fef9c3","#fde68a","#92400e"],["#dbeafe","#93c5fd","#1e40af"],["#ffedd5","#fdba74","#9a3412"],["#ede9fe","#c4b5fd","#5b21b6"]];
                const[bg2,bd,ct]=colors[Number(emp.id)%colors.length]||colors[0];
                return (
                  <div key={emp.id} className="ec" style={{background:bg2,borderColor:bd}}>
                    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:10}}>
                      <div style={{display:"flex",alignItems:"center",gap:12}}>
                        <div style={{width:42,height:42,borderRadius:"50%",background:bd,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:800,fontSize:17,color:ct}}>{emp.nama[0]}</div>
                        <div>
                          <div style={{fontWeight:800,fontSize:14}}>{emp.nama}</div>
                          <div style={{fontSize:11,color:C.sub}}>{emp.jabatan} · Login ID: <b style={{color:ct}}>{emp.id}</b></div>
                        </div>
                      </div>
                      <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
                        <div style={{textAlign:"right"}}>
                          <div style={{fontWeight:700,fontSize:13,color:ct}}>{rp(emp.gajiPerJam)}/jam</div>
                          <div style={{fontSize:10,color:C.sub}}>Lembur: {rp(emp.tarifLembur||emp.gajiPerJam*1.5)}/jam</div>
                          <div style={{fontSize:10,color:C.p1}}>Bonus: {rp(emp.bonus||0)} · Internet: {rp(emp.paketInternet||0)}</div>
                        </div>
                        <button className="btn-sm" onClick={()=>{setMVal(String(emp.tarifLembur||Math.round(emp.gajiPerJam*1.5)));setModal({type:"editTarif",empId:emp.id});}}>⚙️ Tarif</button>
                        <button className="btn-sm" onClick={()=>{setMVal(String(emp.bonus||0));setMVal2(String(emp.paketInternet||0));setModal({type:"editBonus",empId:emp.id});}}>🎁 Bonus</button>
                        <button className="btn-red" onClick={()=>delEmp(emp.id)}>🗑️ Hapus</button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}