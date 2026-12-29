import { firebaseConfig, cloudEnabled } from './firebase-config.js';
import { analyse, answers, ask, shiftDate } from './coach.js';
import { aiConfigured, askAI, resetChat } from './ai.js';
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
let selectedDate = localToday().startsWith('2027') ? localToday() : '2027-01-01', dirty = false;
let days = JSON.parse(localStorage.getItem('tracker2027_days')||'{}');
let schedule = JSON.parse(localStorage.getItem('tracker2027_schedule')||'null') || SCHEDULE.map(x=>({name:x[0],time:x[1]}));
let user = null, app = null, db = null, auth = null, cloudReady = false;
const localKey = d => `tracker2027_${d}`;
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');setTimeout(()=>$('toast').classList.remove('show'),2600)}
function localSave(){localStorage.setItem('tracker2027_days',JSON.stringify(days));localStorage.setItem('tracker2027_schedule',JSON.stringify(schedule));}
function dateLabel(d){return new Date(d+'T12:00:00').toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}
function renderTasks(done=[]){$('checklist').innerHTML='';TASKS.forEach((t,i)=>{const label=document.createElement('label');label.className='check';const cb=document.createElement('input');cb.type='checkbox';cb.checked=done.includes(i);cb.dataset.task=i;cb.addEventListener('change',updateScore);label.append(cb,document.createTextNode(t));$('checklist').append(label)});updateScore()}
function readForm(){const checks=[...$('checklist').querySelectorAll('input:checked')].map(x=>Number(x.dataset.task));const data={checks};fields.forEach(f=>data[f]=$(f).value);return data}
function fillForm(data={}){renderTasks(data.checks||[]);fields.forEach(f=>$(f).value=data[f]??'');updateScore()}
function updateScore(){const n=$('checklist').querySelectorAll('input:checked').length;const pct=Math.round(n/TASKS.length*100);$('completion').textContent=pct+'%';$('completionRing').style.setProperty('--p',pct);$('habitCount').textContent=`${n} / ${TASKS.length}`}
function loadDay(){dirty=false; $('dayTitle').textContent=dateLabel(selectedDate);$('dayDate').value=selectedDate;const data=days[selectedDate]||{};fillForm(data);const d=new Date(selectedDate+'T12:00:00');$('yearDay').textContent=`${Math.floor((d-new Date('2027-01-01T00:00:00'))/86400000)+1} / 365`; }
function renderSchedule(){ $('scheduleList').innerHTML='';schedule.forEach((s,i)=>{const row=document.createElement('div');row.className='schedule-row';const name=document.createElement('span');name.textContent=s.name;const time=document.createElement('input');time.type='time';time.value=s.time;time.setAttribute('aria-label',s.name+' time');time.addEventListener('change',()=>schedule[i].time=time.value);row.append(name,time);$('scheduleList').append(row)}) }
async function saveDay(){const data=readForm();data.updatedAt=new Date().toISOString();days[selectedDate]=data;localSave();dirty=false;renderProgress();if(cloudReady&&user){try{const {doc,setDoc}=await import('https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js');await setDoc(doc(db,'users',user.uid,'days',selectedDate),data);$('saveStatus').textContent='Saved to your account and this device.';}catch(e){$('saveStatus').textContent='Saved locally; cloud save failed: '+e.message;toast('Cloud save failed. Check your connection.');return}}else{$('saveStatus').textContent='Saved on this device. Configure Firebase for phone/computer sync.';}renderProgress();toast('Daily progress saved');}
async function saveSchedule(){localSave();if(cloudReady&&user){try{const {doc,setDoc}=await import('https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js');await setDoc(doc(db,'users',user.uid,'settings','schedule'),{schedule});toast('Schedule saved to your account');}catch(e){toast('Saved locally; cloud save failed')}}else toast('Schedule saved on this device')}
function pad(n){return String(n).padStart(2,'0')}
function localToday(){const d=new Date();return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`}
const completionOf=v=>Math.round((v.checks||[]).length/TASKS.length*100);
// Insights are relative to today; before 2027 starts, use the latest saved day so early entries still count.
function referenceDate(){const t=localToday();if(t>'2027-12-31')return '2027-12-31';if(t>='2027-01-01')return t;return Object.keys(days).sort().pop()||'2027-01-01'}
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
const shortDate=d=>new Date(d+'T12:00:00').toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short'});
function showTip(target,value,label){const t=$('tip');t.replaceChildren(el('b','',value),label);t.hidden=false;const r=target.getBoundingClientRect(),w=t.offsetWidth;t.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2))+'px';t.style.top=Math.max(8,r.top-t.offsetHeight-8)+'px'}
const hideTip=()=>{$('tip').hidden=true};
function goToDay(d){if(!d||d<'2027-01-01'||d>'2027-12-31'||(dirty&&!confirm('You have unsaved changes for this day. Leave without saving?'))){$('dayDate').value=selectedDate;return false}selectedDate=d;loadDay();return true}
function renderProgress(){
 const entries=Object.entries(days).sort(([a],[b])=>a<b?-1:1),ref=referenceDate(),a=analyse(days,TASKS,ref);
 $('coachTip').textContent=answers.focus(a);$('streak').textContent=`${a.streak} day${a.streak===1?'':'s'}`;$('daysSaved').textContent=entries.length;
 const mean=l=>l.length?Math.round(l.reduce((t,[,v])=>t+(v.checks||[]).length,0)/(l.length*TASKS.length)*100):0;
 $('averageScore').textContent=mean(entries)+'%';$('totalStudy').textContent=(entries.reduce((t,[,v])=>t+Number(v.study||0),0)/60).toFixed(1)+' h';
 $('heatmap').replaceChildren();$('monthlyBars').replaceChildren();
 for(let m=1;m<=12;m++){const name=new Date(2027,m-1,1).toLocaleString(undefined,{month:'short'}),prefix=`2027-${pad(m)}`,row=el('div','heat-row');row.append(el('span','',name));
  for(let d=1;d<=new Date(2027,m,0).getDate();d++){const key=`${prefix}-${pad(d)}`,v=days[key],c=el('i','cell'+(v?' l'+Math.min(4,Math.floor(completionOf(v)/25)+1):''));c.dataset.date=key;row.append(c)}$('heatmap').append(row);
  const list=entries.filter(([d])=>d.startsWith(prefix)),line=el('div','month'),track=el('div'),bar=el('i');bar.style.width=mean(list)+'%';track.append(bar);line.append(el('span','',name),track,el('b','',list.length?mean(list)+'%':'–'));$('monthlyBars').append(line)}
 const start=shiftDate(ref,-13),span=Array.from({length:14},(_,i)=>shiftDate(start,i)),top=Math.max(60,Math.ceil(Math.max(...span.map(d=>Number(days[d]?.study||0)))/60)*60);
 $('studyRange').textContent=`${shortDate(start)} to ${shortDate(ref)}`;const axis=el('div','axis');[top,top/2,0].forEach(n=>axis.append(el('span','',n)));$('studyChart').replaceChildren(axis);
 span.forEach((d,i)=>{const v=days[d],n=Number(v?.study||0),col=el('div','col'),plot=el('div','plot'),bar=el('i'),value=v?`${n} min`:'No entry';bar.style.height=n/top*100+'%';plot.append(bar);col.append(plot,el('span','',i%2?'':Number(d.slice(8))));col.tabIndex=0;col.setAttribute('role','img');col.setAttribute('aria-label',`${shortDate(d)}: ${value}`);const show=()=>showTip(plot,value,shortDate(d));col.addEventListener('pointerenter',show);col.addEventListener('focus',show);col.addEventListener('pointerleave',hideTip);col.addEventListener('blur',hideTip);$('studyChart').append(col)});
 $('dataTable').replaceChildren(...entries.map(([d,v])=>{const tr=el('tr');[shortDate(d),completionOf(v)+'%',v.study||0,v.english||0,v.exercise||0].forEach(x=>tr.append(el('td','',x)));return tr}));
}
function say(text,me){$('askLog').append(el('div','msg'+(me?' me':''),text));$('askLog').scrollTop=$('askLog').scrollHeight}
const aiKey=()=>`tracker2027_ai_${user?.uid}`,aiOn=()=>aiConfigured&&!!user&&localStorage.getItem(aiKey())==='on';
let asking=false;
function renderAI(){
 resetChat();$('askLog').replaceChildren();say('Hi! Pick a question below, or type your own about your habits, study, English, exercise or energy.');
 $('aiCard').classList.toggle('hidden',!aiConfigured);$('aiToggle').classList.toggle('hidden',!user);$('aiToggle').textContent=aiOn()?'Turn off AI':'Turn on AI';
 $('aiState').textContent=!user?'AI answers: sign in to use them':aiOn()?'AI answers are on':'AI answers are off';
 $('coachNote').textContent=aiOn()?'Answers come from Google Gemini and can be wrong.':'Works on this device using simple rules over your saved days. Your entries are not sent to any AI service.';
}
// One entry point for chips and typed questions; falls back to the on-device rules if the AI call fails.
async function askCoach(question,topic){
 if(asking)return;say(question,true);const ref=referenceDate(),local=()=>{const a=analyse(days,TASKS,ref);return topic?answers[topic](a):ask(question,a)};
 if(!aiOn())return say(local());
 asking=true;const uid=user.uid;say('Thinking…');const bubble=$('askLog').lastChild;
 try{const reply=await Promise.race([askAI(app,uid,question,days,TASKS,ref),new Promise((_,no)=>setTimeout(()=>{resetChat();no(new Error('timeout'))},30000))]);if(user?.uid===uid)bubble.textContent=reply}
 catch(e){console.error(e);bubble.textContent=(/429|quota|exhausted/i.test(e.message)?'The free AI limit has been reached for now.':'The AI could not answer right now.')+' Here is the on-device answer: '+local()}
 finally{asking=false;$('askLog').scrollTop=$('askLog').scrollHeight}
}
function switchTab(tab){document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x.dataset.tab===tab));document.querySelectorAll('.panel').forEach(x=>x.classList.toggle('active',x.id===tab));if(tab==='progress')renderProgress()}
document.querySelectorAll('.tab').forEach(b=>b.addEventListener('click',()=>switchTab(b.dataset.tab)));
$('dayDate').value=selectedDate;$('dayDate').addEventListener('change',e=>goToDay(e.target.value));$('saveDay').addEventListener('click',saveDay);$('saveSchedule').addEventListener('click',saveSchedule);$('clearChecks').addEventListener('click',()=>{dirty=true;renderTasks([])});$('scheduleList');renderSchedule();loadDay();renderProgress();
$('exportBtn').addEventListener('click',()=>{const blob=new Blob([JSON.stringify({version:1,days,schedule},null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='2027-personal-tracker-backup.json';a.click();URL.revokeObjectURL(a.href)});
$('importFile').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;try{const data=JSON.parse(await file.text());if(!data.days||!data.schedule)throw new Error('Backup format not recognised');days={...days,...data.days};schedule=data.schedule;localSave();loadDay();renderSchedule();renderProgress();toast('Backup imported')}catch(err){toast('Could not import: '+err.message)}e.target.value=''});
async function setupFirebase(){if(!cloudEnabled)return;try{const appMod=await import('https://www.gstatic.com/firebasejs/12.18.0/firebase-app.js');const authMod=await import('https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js');const fsMod=await import('https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js');app=appMod.initializeApp(firebaseConfig);auth=authMod.getAuth(app);db=fsMod.getFirestore(app);cloudReady=true;authMod.onAuthStateChanged(authMod.getAuth(app),async u=>{user=u;renderAI();$('accountCard').classList.toggle('signed-in',!!u);$('accountStatus').classList.remove('error');if(u)$('password').value='';if(u){$('accountTitle').textContent='Cloud sync enabled';$('accountStatus').textContent=`Signed in as ${u.email}. Your tracker syncs across devices.`;$('logoutBtn').classList.remove('hidden');$('loginBtn').classList.add('hidden');$('signupBtn').classList.add('hidden');$('resetBtn').classList.add('hidden');await loadCloudData(fsMod)}else{$('accountTitle').textContent='Not signed in';$('accountStatus').textContent='Sign in to sync across devices. Local data remains available.';$('logoutBtn').classList.add('hidden');$('loginBtn').classList.remove('hidden');$('signupBtn').classList.remove('hidden');$('resetBtn').classList.remove('hidden')}})}catch(e){$('accountStatus').textContent='Firebase setup needs checking. Local mode is still available.';console.error(e)}}
// Keeps each account's local entries separate when several accounts use one browser.
function claimLocalData(uid){const owner=localStorage.getItem('tracker2027_owner');if(owner&&owner!==uid){localStorage.setItem(`tracker2027_days_${owner}`,JSON.stringify(days));days=JSON.parse(localStorage.getItem(`tracker2027_days_${uid}`)||'{}');schedule=SCHEDULE.map(x=>({name:x[0],time:x[1]}))}localStorage.setItem('tracker2027_owner',uid)}
// Merges both ways: the newer copy of each day wins, and days missing from the cloud are uploaded.
async function loadCloudData(fs){try{const uid=user.uid;const snap=await fs.getDocs(fs.collection(db,'users',uid,'days'));const scheduleRef=fs.doc(db,'users',uid,'settings','schedule');const s=await fs.getDoc(scheduleRef);if(!user||user.uid!==uid)return;claimLocalData(uid);const cloud={};snap.forEach(d=>cloud[d.id]=d.data());const uploads=Object.keys(days).filter(d=>!cloud[d]||(days[d].updatedAt||'')>(cloud[d].updatedAt||''));Object.keys(cloud).forEach(d=>{if(!uploads.includes(d))days[d]=cloud[d]});if(s.exists())schedule=s.data().schedule;localSave();if(!dirty)loadDay();renderSchedule();renderProgress();if(uploads.length||!s.exists()){const batch=fs.writeBatch(db);uploads.forEach(d=>batch.set(fs.doc(db,'users',uid,'days',d),days[d]));if(!s.exists())batch.set(scheduleRef,{schedule});await batch.commit()}toast('Cloud data synced')}catch(e){console.error(e);showAccount('Signed in, but your data could not sync: '+(e.code==='permission-denied'?'the database refused access. Publish the Firestore rules in Firebase Console.':e.message),true)}}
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
 try{await action(await import('https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js'),email,password)}
 catch(e){console.error(e);showAccount(AUTH_ERRORS[e.code]||e.message,true)}
 finally{buttons.forEach(b=>b.disabled=false)}
}
$('loginBtn').addEventListener('click',()=>accountAction('Signing in…',true,(m,email,password)=>m.signInWithEmailAndPassword(auth,email,password)));
$('signupBtn').addEventListener('click',()=>accountAction('Creating your account…',true,async(m,email,password)=>{await m.createUserWithEmailAndPassword(auth,email,password);toast('Account created')}));
$('resetBtn').addEventListener('click',()=>accountAction('Sending reset link…',false,async(m,email)=>{await m.sendPasswordResetEmail(auth,email);showAccount(`If an account exists for ${email}, a password reset link has been sent. Check your inbox and spam folder.`)}));
$('password').addEventListener('keydown',e=>{if(e.key==='Enter'&&!user)$('loginBtn').click()});
$('logoutBtn').addEventListener('click',async()=>{const m=await import('https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js');await m.signOut(auth)});
$('today').addEventListener('input',e=>{if(e.target.id!=='dayDate')dirty=true});
$('prevDay').addEventListener('click',()=>goToDay(shiftDate(selectedDate,-1)));$('nextDay').addEventListener('click',()=>goToDay(shiftDate(selectedDate,1)));
$('heatmap').addEventListener('pointerover',e=>{const d=e.target.dataset.date;if(!d)return hideTip();showTip(e.target,days[d]?completionOf(days[d])+'%':'No entry',shortDate(d))});$('heatmap').addEventListener('pointerleave',hideTip);
$('heatmap').addEventListener('click',e=>{const d=e.target.dataset.date;if(d&&goToDay(d)){hideTip();switchTab('today');scrollTo(0,0)}});
$('openCoach').addEventListener('click',()=>switchTab('coach'));
document.querySelectorAll('[data-ask]').forEach(b=>b.addEventListener('click',()=>askCoach(b.textContent,b.dataset.ask)));
$('askForm').addEventListener('submit',e=>{e.preventDefault();const q=$('askInput').value.trim();if(!q||asking)return;$('askInput').value='';askCoach(q)});
$('aiToggle').addEventListener('click',()=>{localStorage.setItem(aiKey(),aiOn()?'off':'on');renderAI()});renderAI();
{const h=new Date().getHours();$('greeting').textContent=h<12?'Good morning':h<17?'Good afternoon':'Good evening';$('todayLine').textContent=dateLabel(localToday())}
setupFirebase();
let deferredPrompt;$('installBtn').addEventListener('click',async()=>{if(deferredPrompt){deferredPrompt.prompt();deferredPrompt=null}});window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;$('installBtn').classList.remove('hidden')});if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(console.error));
