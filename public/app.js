let current = null;
const $ = id => document.getElementById(id);
function theme(){ document.documentElement.dataset.theme = localStorage.theme === 'dark' ? 'dark' : ''; }
function toggleTheme(){ localStorage.theme = localStorage.theme === 'dark' ? 'light' : 'dark'; theme(); }
theme();
['theme','theme2','themeMobile'].forEach(id => { const el=$(id); if(el) el.onclick = toggleTheme; });
async function api(p,opt){
  const r = await fetch(p,opt);
  const text = await r.text();
  let j;
  try { j = text ? JSON.parse(text) : {}; }
  catch { throw new Error(`Backend returned ${r.status}: ${text.slice(0,120)}`); }
  if(!r.ok) throw new Error(j.error || 'Request failed');
  return j;
}
function setText(id,val){ const el=$(id); if(el) el.textContent = val ?? '—'; }
function setWidth(id,p){ const el=$(id); if(el) el.style.width = `${Math.max(0,Math.min(100,p))}%`; }
function fill(s){
  const totalLinks=s.totalLinks||0,totalTexts=s.totalTexts||0;
  const doneLinks=Math.max(totalLinks-(s.linksRemaining||0),0), usedTexts=Math.max(totalTexts-(s.textsRemaining||0),0);
  const linkPct=totalLinks?doneLinks/totalLinks*100:0, textPct=totalTexts?usedTexts/totalTexts*100:0, overall=(linkPct+textPct)/2;
  setText('totalLinks', totalLinks); setText('linksRemaining', s.linksRemaining); setText('doneToday', s.doneToday); setText('totalTexts', totalTexts); setText('textsRemaining', s.textsRemaining);
  setText('overallPct', `${Math.round(overall)}%`); setText('linkProgressText', `${doneLinks} / ${totalLinks}`); setText('textProgressText', `${usedTexts} / ${totalTexts}`);
  const ring=$('overallRing'); if(ring) ring.style.setProperty('--p', overall.toFixed(1));
  const tr=$('todayRing'); if(tr) tr.style.setProperty('--p', Math.min(100,(s.doneToday||0)*4));
  setWidth('linkBar', linkPct); setWidth('textBar', textPct);
  setText('updatedLabel', `● Last updated: ${s.updatedAt ? new Date(s.updatedAt).toLocaleString() : '—'}`);
}
function setEmpty(msg){ $('txt').value = msg; $('open').href = '#'; $('linkLabel').textContent = ''; current = null; const p=$('readyPill'); if(p) p.textContent='Complete'; }
async function loadNext(){
  const j = await api('/api/next');
  fill(j.status);
  if (j.completed) { setEmpty('All available links or text suggestions have already been marked done. Upload more data or reset progress in admin.'); return; }
  current = j;
  $('txt').value = j.text; $('open').href = j.link; $('linkLabel').textContent = `Link ${j.linkIdx+1}: ${j.link}`; $('copy').textContent = '▣ Copy Text'; const p=$('readyPill'); if(p) p.textContent='Ready';
}
$('next').onclick = loadNext;
$('copy').onclick = async()=>{ try { await navigator.clipboard.writeText($('txt').value); $('copy').textContent = 'Copied ✅'; } catch { alert('Copy failed. Select the text and copy manually.'); } };
$('done').onclick = async()=>{ if(!current) return; await api('/api/done',{ method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ linkIdx:current.linkIdx, textIdx:current.textIdx }) }); await loadNext(); };
api('/api/status').then(fill).then(loadNext).catch(e=>alert(e.message));
