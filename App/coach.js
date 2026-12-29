// On-device coach: plain rules over the saved entries. Nothing here calls an AI service or sends data anywhere.
const DAY=86400000,ENERGY={Low:1,Average:2,Good:3,Excellent:4};
const TIPS=['Put your alarm across the room and keep the same time all week.','Lay out your shoes tonight and start with just 10 minutes.','Fill a water bottle before bed and plan a simple breakfast.','Book one 25-minute block and pick the topic the night before.','Explain one thing you learned today out loud for 5 minutes.','Write your top 3 office priorities before opening email.','Attach evening learning to something fixed, such as after dinner.','Spend 3 minutes listing tomorrow’s first task before you close your laptop.','Set a wind-down reminder 45 minutes before your sleep time.'];
export const shiftDate=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+n*DAY).toISOString().slice(0,10);
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
const num=v=>Number(v)||0;
export function analyse(days,tasks,ref){
  const pct=v=>Math.round((v.checks||[]).length/tasks.length*100);
  const range=(end,n)=>Array.from({length:n},(_,i)=>shiftDate(end,i-n+1)).filter(d=>days[d]).map(d=>days[d]);
  const all=Object.keys(days).filter(d=>d<=ref).sort();
  let streak=0;for(let d=days[ref]?ref:shiftDate(ref,-1);days[d]&&pct(days[d])>=50;d=shiftDate(d,-1))streak++;
  const week=range(ref,7),prev=range(shiftDate(ref,-7),7),recent=all.slice(-14).map(d=>days[d]);
  const habits=tasks.map((name,i)=>({name,i,rate:recent.length?Math.round(recent.filter(v=>(v.checks||[]).includes(i)).length/recent.length*100):0})).sort((a,b)=>a.rate-b.rate);
  const rated=all.map(d=>days[d]).filter(v=>ENERGY[v.energy]);
  // Habit whose done/not-done days differ most in reported energy; needs 3+ days on each side.
  const energy=tasks.map((name,i)=>{const on=rated.filter(v=>(v.checks||[]).includes(i)),off=rated.filter(v=>!(v.checks||[]).includes(i));return on.length>=3&&off.length>=3?{name,diff:avg(on.map(v=>ENERGY[v.energy]))-avg(off.map(v=>ENERGY[v.energy]))}:null}).filter(Boolean).sort((a,b)=>b.diff-a.diff)[0];
  const sum=(a,k)=>a.reduce((t,v)=>t+num(v[k]),0);
  return {count:all.length,streak,weekDays:week.length,weekAvg:Math.round(avg(week.map(pct))),prevDays:prev.length,prevAvg:Math.round(avg(prev.map(pct))),
    weak:habits[0],strong:habits[habits.length-1],recentCount:recent.length,ratedCount:rated.length,energy,
    study:sum(week,'study'),prevStudy:sum(prev,'study'),english:sum(week,'english'),exercise:sum(week,'exercise')};
}
const plural=(n,w)=>`${n} ${w}${n===1?'':'s'}`;
const MORE='Save a few more days and I can answer this properly.';
export const answers={
  focus:a=>a.recentCount<3?`I need at least 3 saved days to spot a pattern, and I have ${a.count}. For now, aim for half of your checklist today.`:a.weak.rate>=80?`Every habit is at ${a.weak.rate}% or better over your last ${plural(a.recentCount,'saved day')}. Keep the routine as it is.`:`Focus on “${a.weak.name}”. You did it on ${a.weak.rate}% of your last ${plural(a.recentCount,'saved day')}. ${TIPS[a.weak.i]||''}`,
  week:a=>!a.weekDays?'No days saved in the last 7 days yet. Save today to get started.':`In the last 7 days you saved ${plural(a.weekDays,'day')} and averaged ${a.weekAvg}% of your checklist.${a.prevDays?` The 7 days before averaged ${a.prevAvg}%.`:''} Study: ${a.study} min. English: ${a.english} min. Exercise: ${a.exercise} min.`,
  energy:a=>!a.energy?`I compare your energy on days with and without each habit, and I need at least 3 of both. You have rated energy on ${plural(a.ratedCount,'day')}. ${MORE}`:a.energy.diff<0.3?'I don’t see a clear link between any one habit and your energy yet.':`Your energy tends to be higher on days you complete “${a.energy.name}”. This is a pattern in your entries, not proof that it is the cause.`,
  study:a=>!a.weekDays?`No study recorded in the last 7 days. ${TIPS[3]}`:`You studied ${a.study} min in the last 7 days${a.prevDays?`, compared with ${a.prevStudy} min in the 7 days before`:''}. ${a.study<150?TIPS[3]:'That is a solid week.'}`,
  english:a=>!a.weekDays?`No English practice recorded in the last 7 days. ${TIPS[4]}`:`You practised English for ${a.english} min in the last 7 days. Your goal of 20 min a day is 140 min a week${a.english>=140?', so you are on target.':`, so you are ${140-a.english} min short. ${TIPS[4]}`}`,
  exercise:a=>`You recorded ${a.exercise} min of exercise in the last 7 days. ${a.exercise?'Your plan is 3 strength and 2 cardio or walking sessions a week.':TIPS[1]}`,
  streak:a=>a.streak?`You are on a ${a.streak}-day streak. A day counts when you complete at least half of your checklist.`:'No active streak. Complete at least half of your checklist today to start one.',
  strong:a=>a.recentCount<3?MORE:`Your strongest habit is “${a.strong.name}”, done on ${a.strong.rate}% of your last ${plural(a.recentCount,'saved day')}.`
};
const MATCH=[['energy',/energy|tired|fatigue/i],['english',/english|speak/i],['study',/study|learn|\.net|architect|career/i],['exercise',/exercise|fitness|walk|workout|gym/i],['streak',/streak|consisten/i],['strong',/strong|best|good at/i],['focus',/focus|improve|weak|next|should|tip|help/i],['week',/week|progress|summary|how am i|how was|doing/i]];
export function ask(text,a){const hit=MATCH.find(([,re])=>re.test(text));return hit?answers[hit[0]](a):'I can only answer questions about your tracker: focus, your week, energy, study, English, exercise, streak or strongest habit.'}
