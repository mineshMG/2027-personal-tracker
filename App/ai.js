// Optional AI coach: Google Gemini through Firebase AI Logic. Loaded and called only after the signed-in user turns it on.
import { recaptchaSiteKey, aiModel } from './firebase-config.js';
const SDK='https://www.gstatic.com/firebasejs/12.18.0/firebase-';
export const aiConfigured=!recaptchaSiteKey.startsWith('YOUR_');
const ENERGY=['Low','Average','Good','Excellent'],num=v=>Number(v)||0;
// The only tracker data that leaves the device. Weight, topic, reflections, notes and email are never included.
export function buildSummary(days,tasks,ref){
  return Object.keys(days).filter(d=>d<=ref).sort().slice(-30).map(date=>{const v=days[date],done=(v.checks||[]).filter(i=>tasks[i]);
    return {date,completedHabits:done.map(i=>tasks[i]),completionPercent:Math.round(done.length/tasks.length*100),studyMinutes:num(v.study),englishMinutes:num(v.english),exerciseMinutes:num(v.exercise),energy:ENERGY.includes(v.energy)?v.energy:'not recorded'}});
}
const instructions=(summary,tasks,ref)=>`You are a supportive habit coach inside a personal 2027 tracker app.
Answer in the language the user writes in, in under 120 words, as plain text without markdown.
Base every claim about the user on the data below. If there is not enough data, say so. Describe links between habits and energy as patterns, not causes.
Suggest one small next step when it helps. For medical or mental health concerns, suggest speaking to a professional.
Goals: 20 minutes of English speaking a day; 3 strength and 2 cardio or walking sessions a week; steady .NET and architecture study.
Today: ${ref}. Daily habits: ${tasks.join('; ')}.
Last ${summary.length} saved days (JSON; days that are missing were not saved): ${JSON.stringify(summary)}`;
let ai=null,chat=null,chatKey='';
export function resetChat(){chat=null;chatKey=''}
export async function askAI(app,uid,question,days,tasks,ref){
  const m=await import(SDK+'ai.js');
  if(!ai){const ac=await import(SDK+'app-check.js');ac.initializeAppCheck(app,{provider:new ac.ReCaptchaEnterpriseProvider(recaptchaSiteKey),isTokenAutoRefreshEnabled:true});ai=m.getAI(app,{backend:new m.GoogleAIBackend()})}
  const text=instructions(buildSummary(days,tasks,ref),tasks,ref),key=uid+text;
  if(!chat||key!==chatKey){chat=m.getGenerativeModel(ai,{model:aiModel,systemInstruction:text}).startChat();chatKey=key}
  try{const answer=(await chat.sendMessage(question)).response.text().trim();if(!answer)throw new Error('empty answer');return answer}
  catch(e){resetChat();throw e}
}
