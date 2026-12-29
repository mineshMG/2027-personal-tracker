import { firebaseConfig, cloudEnabled } from './firebase-config.js';
const TASKS = [
 'Wake up at planned time','Morning exercise or walk','Healthy breakfast and hydration',
 '.NET / architecture study','English speaking practice','Complete key office priorities',
 'Evening learning or portfolio work','Review tomorrow’s priorities','Sleep routine on time'
];
const SCHEDULE = [
 ['Wake up','06:00'],['Exercise / walk','06:15'],['Finish exercise','07:00'],['Technical study','07:50'],['English speaking','08:50'],['Start work','10:00'],['Finish work','19:00'],['Evening study (selected days)','20:30'],['Wind down','21:45'],['Sleep','22:30']
];
const $ = id => document.getElementById(id);
const fields = ['exercise','weight','energy','study','english','topic','achievement','improve','notes'];
let selectedDate = new Date().getFullYear()===2027 ? new Date().toISOString().slice(0,10) : '2027-01-01';
let days = JSON.parse(localStorage.getItem('tracker2027_days')||'{}');
let schedule = JSON.parse(localStorage.getItem('tracker2027_schedule')||'null') || SCHEDULE.map(x=>({name:x[0],time:x[1]}));
let user = null, db = null, auth = null, cloudReady = false;
const localKey = d => `tracker2027_${d}`;
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');setTimeout(()=>$('toast').classList.remove('show'),2600)}
function localSave(){localStorage.setItem('tracker2027_days',JSON.stringify(days));localStorage.setItem('tracker2027_schedule',JSON.stringify(schedule));}
function dateLabel(d){return new Date(d+'T12:00:00').toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}
function renderTasks(done=[]){$('checklist').innerHTML='';TASKS.forEach((t,i)=>{const label=document.createElement('label');label.className='check';const cb=document.createElement('input');cb.type='checkbox';cb.checked=done.includes(i);cb.dataset.task=i;cb.addEventListener('change',updateScore);label.append(cb,document.createTextNode(t));$('checklist').append(label)});updateScore()}
function readForm(){const checks=[...$('checklist').querySelectorAll('input:checked')].map(x=>Number(x.dataset.task));const data={checks};fields.forEach(f=>data[f]=$(f).value);return data}
function fillForm(data={}){renderTasks(data.checks||[]);fields.forEach(f=>$(f).value=data[f]??'');updateScore()}
function updateScore(){const n=$('checklist').querySelectorAll('input:checked').length;const pct=Math.round(n/TASKS.length*100);$('completion').textContent=pct+'%';$('completionBar').style.width=pct+'%';$('habitCount').textContent=`${n} / ${TASKS.length}`}
function loadDay(){ $('dayTitle').textContent=dateLabel(selectedDate);$('dayDate').value=selectedDate;const data=days[selectedDate]||{};fillForm(data);const d=new Date(selectedDate+'T12:00:00');$('yearDay').textContent=`${Math.floor((d-new Date('2027-01-01T00:00:00'))/86400000)+1} / 365`; }
function renderSchedule(){ $('scheduleList').innerHTML='';schedule.forEach((s,i)=>{const row=document.createElement('div');row.className='schedule-row';const name=document.createElement('span');name.textContent=s.name;const time=document.createElement('input');time.type='time';time.value=s.time;time.setAttribute('aria-label',s.name+' time');time.addEventListener('change',()=>schedule[i].time=time.value);row.append(name,time);$('scheduleList').append(row)}) }
async function saveDay(){const data=readForm();data.updatedAt=new Date().toISOString();days[selectedDate]=data;localSave();if(cloudReady&&user){try{const {doc,setDoc}=await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js');await setDoc(doc(db,'users',user.uid,'days',selectedDate),data);$('saveStatus').textContent='Saved to your account and this device.';}catch(e){$('saveStatus').textContent='Saved locally; cloud save failed: '+e.message;toast('Cloud save failed. Check your connection.');return}}else{$('saveStatus').textContent='Saved on this device. Configure Firebase for phone/computer sync.';}renderProgress();toast('Daily progress saved');}
async function saveSchedule(){localSave();if(cloudReady&&user){try{const {doc,setDoc}=await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js');await setDoc(doc(db,'users',user.uid,'settings','schedule'),{schedule});toast('Schedule saved to your account');}catch(e){toast('Saved locally; cloud save failed')}}else toast('Schedule saved on this device')}
function renderProgress(){const entries=Object.entries(days);$('daysSaved').textContent=entries.length;let checks=0,total=0,study=0;entries.forEach(([d,v])=>{checks+=(v.checks||[]).length;total+=TASKS.length;study+=Number(v.study||0)});$('averageScore').textContent=total?Math.round(checks/total*100)+'%':'0%';$('totalStudy').textContent=(study/60).toFixed(1)+' h';$('monthlyBars').innerHTML='';for(let m=0;m<12;m++){const prefix=`2027-${String(m+1).padStart(2,'0')}`;const vals=entries.filter(([d])=>d.startsWith(prefix));const count=vals.reduce((a,[,v])=>a+(v.checks||[]).length,0);const possible=vals.length*TASKS.length;const pct=possible?Math.round(count/possible*100):0;const box=document.createElement('div');box.className='month';box.innerHTML=`<b>${new Date(2027,m,1).toLocaleString(undefined,{month:'short'})} · ${pct}%</b><div class="bar"><i style="display:block;width:${pct}%;height:100%;background:#17845c"></i></div><span>${vals.length} tracked day(s)</span>`;$('monthlyBars').append(box)}}
function switchTab(tab){document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x.dataset.tab===tab));document.querySelectorAll('.panel').forEach(x=>x.classList.toggle('active',x.id===tab));if(tab==='progress')renderProgress()}
document.querySelectorAll('.tab').forEach(b=>b.addEventListener('click',()=>switchTab(b.dataset.tab)));
$('dayDate').value=selectedDate;$('dayDate').addEventListener('change',e=>{selectedDate=e.target.value;loadDay()});$('saveDay').addEventListener('click',saveDay);$('saveSchedule').addEventListener('click',saveSchedule);$('clearChecks').addEventListener('click',()=>renderTasks([]));$('scheduleList');renderSchedule();loadDay();renderProgress();
$('exportBtn').addEventListener('click',()=>{const blob=new Blob([JSON.stringify({version:1,days,schedule},null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='2027-personal-tracker-backup.json';a.click();URL.revokeObjectURL(a.href)});
$('importFile').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;try{const data=JSON.parse(await file.text());if(!data.days||!data.schedule)throw new Error('Backup format not recognised');days={...days,...data.days};schedule=data.schedule;localSave();loadDay();renderSchedule();renderProgress();toast('Backup imported')}catch(err){toast('Could not import: '+err.message)}e.target.value=''});
async function setupFirebase(){if(!cloudEnabled)return;try{const appMod=await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js');const authMod=await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js');const fsMod=await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js');const app=appMod.initializeApp(firebaseConfig);auth=authMod.getAuth(app);db=fsMod.getFirestore(app);cloudReady=true;authMod.onAuthStateChanged(authMod.getAuth(app),async u=>{user=u;$('accountStatus').classList.remove('error');if(u)$('password').value='';if(u){$('accountTitle').textContent='Cloud sync enabled';$('accountStatus').textContent=`Signed in as ${u.email}. Your tracker syncs across devices.`;$('logoutBtn').classList.remove('hidden');$('loginBtn').classList.add('hidden');$('signupBtn').classList.add('hidden');$('resetBtn').classList.add('hidden');await loadCloudData(fsMod)}else{$('accountTitle').textContent='Not signed in';$('accountStatus').textContent='Sign in to sync across devices. Local data remains available.';$('logoutBtn').classList.add('hidden');$('loginBtn').classList.remove('hidden');$('signupBtn').classList.remove('hidden');$('resetBtn').classList.remove('hidden')}})}catch(e){$('accountStatus').textContent='Firebase setup needs checking. Local mode is still available.';console.error(e)}}
// Keeps each account's local entries separate when several accounts use one browser.
function claimLocalData(uid){const owner=localStorage.getItem('tracker2027_owner');if(owner&&owner!==uid){localStorage.setItem(`tracker2027_days_${owner}`,JSON.stringify(days));days=JSON.parse(localStorage.getItem(`tracker2027_days_${uid}`)||'{}');schedule=SCHEDULE.map(x=>({name:x[0],time:x[1]}))}localStorage.setItem('tracker2027_owner',uid)}
// Merges both ways: the newer copy of each day wins, and days missing from the cloud are uploaded.
async function loadCloudData(fs){try{const uid=user.uid;const snap=await fs.getDocs(fs.collection(db,'users',uid,'days'));const scheduleRef=fs.doc(db,'users',uid,'settings','schedule');const s=await fs.getDoc(scheduleRef);if(!user||user.uid!==uid)return;claimLocalData(uid);const cloud={};snap.forEach(d=>cloud[d.id]=d.data());const uploads=Object.keys(days).filter(d=>!cloud[d]||(days[d].updatedAt||'')>(cloud[d].updatedAt||''));Object.keys(cloud).forEach(d=>{if(!uploads.includes(d))days[d]=cloud[d]});if(s.exists())schedule=s.data().schedule;localSave();loadDay();renderSchedule();renderProgress();if(uploads.length||!s.exists()){const batch=fs.writeBatch(db);uploads.forEach(d=>batch.set(fs.doc(db,'users',uid,'days',d),days[d]));if(!s.exists())batch.set(scheduleRef,{schedule});await batch.commit()}toast('Cloud data synced')}catch(e){console.error(e);showAccount('Signed in, but your data could not sync: '+(e.code==='permission-denied'?'the database refused access. Publish the Firestore rules in Firebase Console.':e.message),true)}}
const AUTH_ERRORS={
 'auth/invalid-credential':'Email or password is incorrect. If you have not created an account yet, press Create account first.',
 'auth/user-not-found':'No account found for this email. Press Create account first.',
 'auth/wrong-password':'Password is incorrect. Try again or press Forgot password.',
 'auth/email-already-in-use':'This email already has an account. Press Sign in, or Forgot password if you do not remember it.',
 'auth/weak-password':'Password is too short. Use at least 6 characters.',
 'auth/invalid-email':'That email address is not valid. Please check it.',
 'auth/too-many-requests':'Too many attempts. Wait a few minutes and try again.',
 'auth/network-request-failed':'Could not reach Firebase. Check your internet connection or ad blocker and try again.'
};
function showAccount(msg,isError=false){$('accountStatus').textContent=msg;$('accountStatus').classList.toggle('error',isError)}
// Runs one account action; the result stays visible in the account card instead of only flashing in a toast.
async function accountAction(busyText,needsPassword,action){
 const email=$('email').value.trim(),password=$('password').value;
 if(!cloudReady)return showAccount('Cloud sync has not started. Check your internet connection, then refresh this page.',true);
 if(!email){$('email').focus();return showAccount('Enter your email first.',true)}
 if(needsPassword&&!password){$('password').focus();return showAccount('Enter your password first.',true)}
 const buttons=['loginBtn','signupBtn','resetBtn'].map($);buttons.forEach(b=>b.disabled=true);showAccount(busyText);
 try{await action(await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js'),email,password)}
 catch(e){console.error(e);showAccount(AUTH_ERRORS[e.code]||e.message,true)}
 finally{buttons.forEach(b=>b.disabled=false)}
}
$('loginBtn').addEventListener('click',()=>accountAction('Signing in…',true,(m,email,password)=>m.signInWithEmailAndPassword(auth,email,password)));
$('signupBtn').addEventListener('click',()=>accountAction('Creating your account…',true,async(m,email,password)=>{await m.createUserWithEmailAndPassword(auth,email,password);toast('Account created')}));
$('resetBtn').addEventListener('click',()=>accountAction('Sending reset link…',false,async(m,email)=>{await m.sendPasswordResetEmail(auth,email);showAccount(`If an account exists for ${email}, a password reset link has been sent. Check your inbox and spam folder.`)}));
$('password').addEventListener('keydown',e=>{if(e.key==='Enter'&&!user)$('loginBtn').click()});
$('logoutBtn').addEventListener('click',async()=>{const m=await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js');await m.signOut(auth)});
setupFirebase();
let deferredPrompt;$('installBtn').addEventListener('click',async()=>{if(deferredPrompt){deferredPrompt.prompt();deferredPrompt=null}});window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;$('installBtn').classList.remove('hidden')});if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(console.error));
