
/* =====================================
   ページ管理
   ===================================== */

let currentTab='active';
let lastPage='players';
let personReturnContext='players';
let personReturnTeamId='';

// 詳細ページの移動履歴
let detailHistory=[];

function rememberDetailPage(){
 const detail=document.getElementById('detail');

 if(!detail.classList.contains('active'))return;

 detailHistory.push({
  content:document.getElementById('detailContent').innerHTML,
  backAction:document.getElementById('detailBack').getAttribute('onclick'),
  scrollY:window.scrollY
 });
}

function go(id,btn){
 document.querySelectorAll('.view').forEach(x=>x.classList.remove('active'));
 document.getElementById(id).classList.add('active');

 if(btn){
  document.querySelectorAll('nav button').forEach(x=>x.classList.remove('active'));
  btn.classList.add('active');
 }else if(['home','players','teams'].includes(id)){
  document.querySelectorAll('nav button').forEach(x=>x.classList.remove('active'));
  const target=[...document.querySelectorAll('nav button')]
   .find(x=>x.textContent.trim().toLowerCase()===id);
  if(target)target.classList.add('active');
 }

 window.scrollTo(0,0);

 if(id==='players')renderPlayers();
 if(id==='teams')renderTeams();
 if(id==='relationships')renderRelationshipPlayers();
}

function focusGlobalSearch(){
 go('home');
 const search=document.getElementById('globalSearch');
 search.focus();
 search.scrollIntoView({behavior:'smooth',block:'center'});
}

function goBackFromPerson(){
 if(detailHistory.length){
  const previous=detailHistory.pop();

  document.getElementById('detailContent').innerHTML=previous.content;
  document.getElementById('detailBack').setAttribute(
   'onclick',
   previous.backAction||'goBackFromPerson()'
  );

  window.scrollTo(0,previous.scrollY||0);
  return;
 }

 if(personReturnContext==='team'&&personReturnTeamId){
  showTeam(personReturnTeamId);
 }else if(personReturnContext==='relationships'){
  go('relationships');
 }else if(personReturnContext==='teams'){
  go('teams');
 }else{
  go('players');
 }
}

/* =====================================
   共通処理
   ===================================== */

function escapeHTML(value){
 return String(value??'').replace(/[&<>"']/g,c=>({
  '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
 })[c]);
}

function getAllPeople(team){
 return [...team.players,...team.coaches,...team.managers,...(team.formerPlayers||[])];
}

function findPerson(id){
 for(const team of teams){
  for(const type of ['players','coaches','managers','formerPlayers']){
   const person=(team[type]||[]).find(p=>p.id===id);
   if(person)return {person,team,type};
  }
 }
 const old=retired.find(p=>p.id===id);
 if(old)return {person:old,team:null,type:'retired'};
 return null;
}

function getAllRegisteredPeople(){
 return [...teams.flatMap(t=>getAllPeople(t)),...retired];
}

function personSearchText(person){
 return [person.name,person.reading,person.category,person.position,
  ...(person.duties||[]),...(person.characters||[])].join(' ').toLowerCase();
}

function calculateAge(birthday){
 if(!birthday)return '未登録';
 const match=String(birthday).match(/^(\d{4})[./-](\d{1,2})[./-](\d{1,2})$/);
 if(!match)return '未登録';
 const year=Number(match[1]),month=Number(match[2]),day=Number(match[3]);
 const today=new Date();
 let age=today.getFullYear()-year;
 if(today<new Date(today.getFullYear(),month-1,day))age--;
 return age>=0?String(age):'未登録';
}

function safeUrl(url){
 if(!url)return '';
 try{
  const parsed=new URL(url);
  if(['https:','http:'].includes(parsed.protocol))return parsed.href;
 }catch(e){}
 return '';
}

function personButton(person,returnContext='players',teamId=''){
 const roles=person.rosterRole
  ?[person.rosterRole,person.category].filter(Boolean)
  :[person.category].filter(Boolean);
 return `
  <div class="person">
   <button onclick="showPerson('${escapeHTML(person.id)}','${returnContext}','${escapeHTML(teamId)}')">
    <span class="person-name">${escapeHTML(person.name)}</span>
    ${person.reading?`<span class="person-reading">${escapeHTML(person.reading)}</span>`:''}
   </button>
   <span style="display:flex;align-items:center;gap:6px">
    ${roles.map(role=>`<span class="${role==='リーダー'?'role leader':'role'}">${escapeHTML(role)}</span>`).join('')}
   </span>
  </div>
 `;
}

/* =====================================
   タグ検索
   ===================================== */

function showTagResults(type,value){
 rememberDetailPage();

 const people=getAllRegisteredPeople()
  .filter(person=>{
   if(type==='duty')return (person.duties||[]).includes(value);
   if(type==='character')return (person.characters||[]).includes(value);
   return false;
  })
  .sort((a,b)=>a.name.localeCompare(b.name));

 const grouped={};

 people.forEach(person=>{
  const result=findPerson(person.id);
  const teamName=result?.team?.id||'その他';
  if(!grouped[teamName])grouped[teamName]=[];
  grouped[teamName].push(person);
 });

 let html='';

 if(!people.length)html='<div class="empty">該当する選手はまだ登録されていません。</div>';
 else{
  html=Object.keys(grouped).sort((a,b)=>a.localeCompare(b)).map(teamName=>`
   <div class="tag-result-group">
    <div class="tag-result-title">${escapeHTML(teamName)}</div>
    <div class="names">
     ${grouped[teamName].map(person=>{
      const result=findPerson(person.id);
      return personButton(person,result?.team?'team':'players',result?.team?.id||'');
     }).join('')}
    </div>
   </div>
  `).join('');
 }

 document.getElementById('detailBack').setAttribute('onclick','goBackFromPerson()');

 document.getElementById('detailContent').innerHTML=`
  <div class="detail-shell">
   <div class="detail-head">
    <h2>${escapeHTML(value)}</h2>
    <div class="sub">${type==='duty'?'職種':'得意キャラクター'}で選手を検索</div>
   </div>
   <section class="detail-section">
    <h3>選手一覧</h3>
    <div class="tag-result-list">${html}</div>
   </section>
  </div>
 `;

 go('detail');
}

/* =====================================
   PLAYERS
   ===================================== */

function playerTab(tab,btn){
 currentTab=tab;
 document.querySelectorAll('.tabs .tab').forEach(x=>x.classList.remove('active'));
 btn.classList.add('active');
 document.getElementById('teamFilter').style.display=tab==='active'?'':'none';
 renderPlayers();
}

function renderPlayers(){
 const q=(document.getElementById('globalSearch')?.value||'').toLowerCase().trim();
 const filter=document.getElementById('teamFilter').value;
 let html='',count=0;

 if(currentTab==='retired'){
  const list=retired.filter(p=>personSearchText(p).includes(q)).sort((a,b)=>a.name.localeCompare(b.name));
  count=list.length;
  html=list.length?`<div class="roster-wrap"><div class="names">${list.map(p=>personButton(p,'players')).join('')}</div></div>`:'<div class="empty">該当する選手はいません。</div>';
 }else{
  html='<div class="roster-wrap">';

  teams.filter(t=>
   (!filter||t.id===filter)&&
   (!q||t.id.toLowerCase().includes(q)||t.name.toLowerCase().includes(q)||getAllPeople(t).some(p=>personSearchText(p).includes(q)))
  ).sort((a,b)=>a.id.localeCompare(b.id)).forEach(t=>{
   const players=t.players.filter(p=>
    !q||personSearchText(p).includes(q)||t.id.toLowerCase().includes(q)||t.name.toLowerCase().includes(q)
   ).slice().sort((a,b)=>a.name.localeCompare(b.name));

   if(!players.length)return;

   count+=players.length;

   html+=`
    <div class="group">
     <div class="groupname">${escapeHTML(t.id)}<small>${escapeHTML(t.name)}</small></div>
     <div class="names">${players.map(p=>personButton(p,'players')).join('')}</div>
    </div>
   `;
  });

  html+='</div>';

  if(!count)html='<div class="empty">該当する選手はいません。</div>';
 }

 document.getElementById('playerList').innerHTML=html;
 document.getElementById('playerCount').textContent=count+' RECORDS';
}

/* =====================================
   TEAMS
   ===================================== */

function renderTeams(){
 document.getElementById('teamList').innerHTML=
  [...teams].sort((a,b)=>a.id.localeCompare(b.id)).map(t=>`
   <button class="teamrow" onclick="showTeam('${escapeHTML(t.id)}')">
    <span class="abbr">${escapeHTML(t.id)}</span><span class="arrow">›</span>
   </button>
  `).join('');
}

function showTeam(id){
 if(document.getElementById('detail').classList.contains('active')){
  rememberDetailPage();
 }else{
  detailHistory=[];
  personReturnContext='teams';
  personReturnTeamId='';
 }

 const t=teams.find(x=>x.id===id);
 if(!t)return;

 lastPage='teams';

 function memberList(list){
  return list.length?`<div class="names">${list.map(p=>personButton(p,'team',t.id)).join('')}</div>`:'<div class="empty">未登録</div>';
 }

 const history=t.history||[];

 document.getElementById('detailBack').setAttribute('onclick','goBackFromPerson()');

 document.getElementById('detailContent').innerHTML=`
  <div class="detail-shell">
   <div class="detail-head">
    <div class="person-profile-title">TEAM PROFILE</div>
    <h2>${escapeHTML(t.id)}</h2>
    <div class="sub">${escapeHTML(t.name)}</div>
   </div>
   <section class="detail-section"><h3>ROSTER</h3>${memberList(t.players)}</section>
   <section class="detail-section"><h3>COACH</h3>${memberList(t.coaches)}</section>
   <section class="detail-section"><h3>MANAGER</h3>${memberList(t.managers)}</section>
   <section class="detail-section"><h3>過去所属選手一覧</h3>${memberList(t.formerPlayers||[])}</section>
   <section class="detail-section">
    <h3>HISTORY / RECORDS</h3>
    ${history.length?history.map(h=>`
     <div class="history-item">
      <div class="history-period">${escapeHTML(h.period||'')}</div>
      <div class="history-description">${escapeHTML(h.description||h)}</div>
     </div>
    `).join(''):'<div class="empty">チームの歴史・過去のロスター・大会成績は未登録です。</div>'}
   </section>
  </div>
 `;

 go('detail');
}

/* =====================================
   SNSロゴ
   ===================================== */

const socialIcons={
 x:`<svg viewBox="0 0 24 24" fill="currentColor" aria-label="X"><path d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3l-4.9-7.2L5.7 22H2.5l7.3-8.4L1.8 2h6.5l4.4 6.6L18.9 2Zm-1.1 18h1.7L7.3 3.9H5.5L17.8 20Z"/></svg>`,
 instagram:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-label="Instagram"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.8" r="1" fill="currentColor" stroke="none"/></svg>`,
 youtube:`<svg viewBox="0 0 24 24" fill="currentColor" aria-label="YouTube"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.7V8.3l6.3 3.7-6.3 3.7Z"/></svg>`,
 tiktok:`<svg viewBox="0 0 24 24" fill="currentColor" aria-label="TikTok"><path d="M19.6 7.1a6.8 6.8 0 0 1-4.2-1.5v9.1a6.3 6.3 0 1 1-6.3-6.3c.4 0 .8 0 1.2.1v3.5a2.9 2.9 0 1 0 1.6 2.6V2h3.5c.2 2.4 2.1 4.3 4.2 4.5v.6Z"/></svg>`,
 mirrativ:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-label="Mirrativ"><path d="M12 3 4 7v10l8 4 8-4V7l-8-4Z"/><path d="M8.5 10.5h.1m7 0h.1M9 14c1.8 1.5 4.2 1.5 6 0"/></svg>`
};

function socialRow(label,key,url){
 let actualUrl=url;

 if(key==='mirrativ'&&/^\d+$/.test(String(url||'')))actualUrl='https://www.mirrativ.com/user/'+url;

 const safe=safeUrl(actualUrl);
 if(!safe)return '';

 return `
  <a class="social-link" href="${escapeHTML(safe)}" target="_blank" rel="noopener noreferrer"
     onclick="window.open(this.href,'_blank','noopener,noreferrer');return false;">
   <span class="social-icon">${socialIcons[key]||''}</span>
   <span style="min-width:0;flex:1">
    <span class="social-name">${escapeHTML(label)}</span>
    <span class="social-url">${escapeHTML(safe)}</span>
   </span>
   <span class="social-arrow">↗</span>
  </a>
 `;
}

/* =====================================
   CAREER・ACHIEVEMENTS
   ===================================== */

/* CAREER：活動歴 */
function renderCareer(person){
 const activities=person.activities||[];

 if(!activities.length)return '<div class="empty">経歴・活動歴はまだ登録されていません。</div>';

 return activities.map(item=>`
  <div class="career-item">
   <div class="career-period">${escapeHTML(item.period||'')}</div>
   <div class="career-description">${escapeHTML(item.description||item.title||item.name||'')}</div>
  </div>
 `).join('');
}

/* ACHIEVEMENTS：大会経歴 */
function renderTournamentHistory(person){
 const career=person.career||[];

 if(!career.length)return '<div class="empty">大会経歴はまだ登録されていません。</div>';

 return career.map(item=>`
  <div class="career-item">
   <div class="career-period">${escapeHTML(item.period||'')}</div>
   <div class="career-description">${escapeHTML(item.description||item.title||item.name||'')}</div>
  </div>
 `).join('');
}

/* ACHIEVEMENTS：受賞実績 */
function renderAwards(person){
 const awards=person.awards||[];

 if(!awards.length)return '<div class="empty">受賞した賞はまだ登録されていません。</div>';

 return awards.map(item=>`
  <div class="award-item">
   <div class="award-period">${escapeHTML(item.period||'')}</div>
   <div class="award-description">${escapeHTML(item.description||item.title||item.name||'')}</div>
  </div>
 `).join('');
}

/* =====================================
   個別情報
   ===================================== */

function renderInformation(person){
 const information=[
  {label:'年齢',value:person.birthday?calculateAge(person.birthday):'未登録'},
  {label:'誕生日',value:person.birthday||'未登録'},
  {label:'血液型',value:person.bloodType||'未登録'},
  {label:'MBTI / 恋愛MBTI',value:(person.mbti||'未登録')+' / '+(person.loveMbti||'未登録')},
  ...(person.information||[])
 ];

 return `
  <div class="profile-grid">
   ${information.map(item=>`
    <div class="profile-item">
     <div class="profile-label">${escapeHTML(item.label||'')}</div>
     <div class="profile-value">${escapeHTML(item.value||'')}</div>
    </div>
   `).join('')}
  </div>
 `;
}

/* =====================================
   試合データ・配信アーカイブ
   ===================================== */

function showPlayerMatchData(id){
 const result=findPerson(id);
 if(!result)return;

 rememberDetailPage();

 document.getElementById('detailBack').setAttribute('onclick','goBackFromPerson()');

 document.getElementById('detailContent').innerHTML=`
  <div class="detail-shell">
   <div class="detail-head">
    <h2>${escapeHTML(result.person.name)}</h2>
    <div class="sub">試合データ</div>
   </div>
   <section class="detail-section">
    <h3>試合データ</h3>
    <div class="empty">個人の試合データは今後追加予定です。</div>
   </section>
  </div>
 `;

 go('detail');
}

function showPlayerArchive(id){
 const result=findPerson(id);
 if(!result)return;

 const archiveUrl=safeUrl(result.person.streamArchive||'');

 if(archiveUrl){
  window.open(archiveUrl,'_blank','noopener,noreferrer');
  return;
 }

 rememberDetailPage();

 document.getElementById('detailBack').setAttribute('onclick','goBackFromPerson()');

 document.getElementById('detailContent').innerHTML=`
  <div class="detail-shell">
   <div class="detail-head">
    <h2>${escapeHTML(result.person.name)}</h2>
    <div class="sub">配信アーカイブ</div>
   </div>
   <section class="detail-section">
    <h3>配信アーカイブ</h3>
    <div class="empty">配信アーカイブはまだ登録されていません。</div>
   </section>
  </div>
 `;

 go('detail');
}

/* =====================================
   個人紹介ページ
   ===================================== */

function showPerson(id,returnContext='players',teamId=''){
 if(document.getElementById('detail').classList.contains('active')){
  rememberDetailPage();
 }else{
  detailHistory=[];
 }

 const result=findPerson(id);
 if(!result)return;

 const {person,team,type}=result;

 personReturnContext=returnContext;
 personReturnTeamId=teamId;
 lastPage=returnContext==='team'?'teams':'players';

 const category=
  type==='coaches'?'コーチ':
  type==='managers'?'マネージャー':
  type==='formerPlayers'?'過去所属選手':
  type==='retired'?'引退選手':
  person.category||'選手';

 const duties=person.duties||[];
 const characters=person.characters||[];

 const teamName=team
  ?`<a href="#" onclick="showTeam('${escapeHTML(team.id)}');return false">${escapeHTML(team.id)}</a>`
  :'未登録';

 const dutyTags=duties.length
  ?duties.map(duty=>`
    <button class="info-tag" onclick="showTagResults('duty','${escapeHTML(duty)}')">${escapeHTML(duty)}</button>
   `).join('')
  :'<span>未登録</span>';

 const characterTags=characters.length
  ?characters.map(character=>`
    <button class="info-tag" onclick="showTagResults('character','${escapeHTML(character)}')">${escapeHTML(character)}</button>
   `).join('')
  :'<span>未登録</span>';

 const socials=person.socials||{};

 const socialHTML=[
  socialRow('X','x',socials.x),
  socialRow('X sub','x',socials.xSub),
  socialRow('YouTube','youtube',socials.youtube),
  socialRow('TikTok','tiktok',socials.tiktok),
  socialRow('Instagram','instagram',socials.instagram),
  socialRow('Mirrativ','mirrativ',socials.mirrativ)
 ].filter(Boolean).join('');

 const reading=person.reading||'読み方未登録';
 const position=person.position||person.category||category;

 document.getElementById('detailBack').setAttribute('onclick','goBackFromPerson()');

 document.getElementById('detailContent').innerHTML=`
  <div class="detail-shell">
   <div class="detail-head">
    <div class="person-profile-title">PLAYER PROFILE</div>
    <div class="person-heading"><h2>${escapeHTML(person.name)}</h2></div>
    <div class="sub">${escapeHTML(reading)}</div>
   </div>

   <section class="detail-section">
    <h3>PROFILE</h3>
    <div class="profile-grid">
     <div class="profile-item">
      <div class="profile-label">所属チーム</div>
      <div class="profile-value">${teamName}</div>
     </div>
     <div class="profile-item">
      <div class="profile-label">ポジション</div>
      <div class="profile-value">${escapeHTML(position)}</div>
     </div>
     <div class="profile-item">
      <div class="profile-label">職種</div>
      <div class="profile-value"><div class="tag-list">${dutyTags}</div></div>
     </div>
     <div class="profile-item">
      <div class="profile-label">得意キャラクター</div>
      <div class="profile-value"><div class="tag-list">${characterTags}</div></div>
     </div>
    </div>
   </section>

   <details class="player-info-details">
    <summary>INFORMATION</summary>
    <div class="player-info-content">${renderInformation(person)}</div>
   </details>

   <section class="detail-section">
    <h3>CAREER</h3>
    <div class="career-list">${renderCareer(person)}</div>
   </section>

   <section class="detail-section">
    <h3>ACHIEVEMENTS</h3>
    <div class="career-list">${renderTournamentHistory(person)}</div>
    <div class="achievement-divider"></div>
    <div class="award-list">${renderAwards(person)}</div>
   </section>

   <section class="detail-section">
    <h3>PLAYER DATA</h3>
    <div class="player-data-links">
     <button class="player-data-link" onclick="showPlayerMatchData('${escapeHTML(person.id)}')">
      <span>試合データ</span><span>↗</span>
     </button>
     <button class="player-data-link" onclick="showPlayerArchive('${escapeHTML(person.id)}')">
      <span>配信アーカイブ</span><span>↗</span>
     </button>
     <button class="player-data-link" onclick="showRelationship('${escapeHTML(person.id)}')">
      <span>相関図</span><span>↗</span>
     </button>
    </div>
   </section>

   <section class="detail-section">
    <h3>SNS ACCOUNTS</h3>
    <div class="social-list">${socialHTML||'<div class="empty">SNSは未登録です。</div>'}</div>
   </section>
  </div>
 `;

 go('detail');
}

/* =====================================
   相関図データ・保存
   ===================================== */

const RELATIONSHIP_STORAGE_KEY='iv_esports_relationships_v1';

function loadRelationshipData(){
 try{return JSON.parse(localStorage.getItem(RELATIONSHIP_STORAGE_KEY)||'{}');}
 catch(e){return {};}
}

let relationshipData=loadRelationshipData();

function saveRelationshipData(){
 try{localStorage.setItem(RELATIONSHIP_STORAGE_KEY,JSON.stringify(relationshipData));}
 catch(e){alert('保存できませんでした。ブラウザの保存設定を確認してください。');}
}

function getRelationships(person){
 const saved=relationshipData[person.id];
 if(Array.isArray(saved))return saved;
 return Array.isArray(person.relationships)?person.relationships:[];
}

function renderRelationshipPlayers(){
 const people=getAllRegisteredPeople().slice().sort((a,b)=>a.name.localeCompare(b.name));

 document.getElementById('relationshipPlayerList').innerHTML=
  people.length?`<div class="names">${people.map(p=>`
   <div class="person">
    <button onclick="showRelationship('${escapeHTML(p.id)}')">
     <span class="person-name">${escapeHTML(p.name)}</span>
     ${p.reading?`<span class="person-reading">${escapeHTML(p.reading)}</span>`:''}
    </button>
    ${p.category?`<span class="role">${escapeHTML(p.category)}</span>`:''}
   </div>
  `).join('')}</div>`:'<div class="empty">選手がまだ登録されていません。</div>';
}

function showRelationship(id,remember=true){
 if(remember){
  if(document.getElementById('detail').classList.contains('active')){
   rememberDetailPage();
  }else{
   detailHistory=[];
   personReturnContext='relationships';
   personReturnTeamId='';
  }
 }

 const result=findPerson(id);
 if(!result)return;

 const person=result.person;
 const relations=getRelationships(person);
 const people=getAllRegisteredPeople();
 const count=relations.length;

 let lineHTML='',nodeHTML='',labelHTML='';

 const centerX=300,centerY=180,radiusX=215,radiusY=125;

 relations.forEach((rel,index)=>{
  const target=findPerson(rel.personId);
  if(!target)return;

  const angle=(-Math.PI/2)+(Math.PI*2*index/Math.max(count,1));
  const x=centerX+Math.cos(angle)*radiusX;
  const y=centerY+Math.sin(angle)*radiusY;

  lineHTML+=`<line class="network-line" x1="${centerX}" y1="${centerY}" x2="${x}" y2="${y}"/>`;

  nodeHTML+=`
   <button class="network-person" style="left:${x/6}px;top:${y/3.6}%"
    onclick="showRelationship('${escapeHTML(target.person.id)}')">${escapeHTML(target.person.name)}</button>
  `;

  const labelX=centerX+(x-centerX)*.53;
  const labelY=centerY+(y-centerY)*.53;

  labelHTML+=`<span class="network-label" style="left:${labelX/6}px;top:${labelY/3.6}%">${escapeHTML(rel.label||'関係あり')}</span>`;
 });

 const options=people.filter(p=>p.id!==person.id&&!relations.some(r=>r.personId===p.id))
  .sort((a,b)=>a.name.localeCompare(b.name))
  .map(p=>`<option value="${escapeHTML(p.id)}">${escapeHTML(p.name)}</option>`).join('');

 document.getElementById('detailBack').setAttribute('onclick','goBackFromPerson()');

 document.getElementById('detailContent').innerHTML=`
  <div class="detail-shell">
   <div class="detail-head">
    <h2>${escapeHTML(person.name)}</h2>
    <div class="sub">個人相関図</div>
   </div>
   <section class="detail-section">
    <h3>相関図</h3>
    <p class="relationship-intro">中央の選手を中心に、関係のある選手を表示しています。周囲の選手を押すと、その選手の相関図に移動します。</p>
    <div class="network">
     <svg viewBox="0 0 600 360" preserveAspectRatio="none">${lineHTML}</svg>
     <div class="network-center">${escapeHTML(person.name)}</div>
     ${nodeHTML}${labelHTML}
    </div>
    ${count===0?'<div class="empty">まだ関係性が登録されていません。</div>':''}
   </section>
   <section class="detail-section">
    <h3>相関図編集</h3>
    <div class="relationship-list">
     ${relations.length?relations.map((rel,index)=>{
      const target=findPerson(rel.personId);
      return `
       <div class="relationship-item">
        <strong>${escapeHTML(target?.person.name||'未登録の選手')}</strong>
        <span>— ${escapeHTML(rel.label||'関係あり')}</span>
        <button class="remove-button" onclick="removeRelationship('${escapeHTML(person.id)}',${index})">削除</button>
       </div>
      `;
     }).join(''):'<div class="empty">登録された関係性はありません。</div>'}
    </div>
    <div class="relationship-form">
     <select id="relationshipTarget"><option value="">選手を選択</option>${options}</select>
     <input id="relationshipLabel" placeholder="関係性（例：仲が良い）">
     <button class="small-button" onclick="addRelationship('${escapeHTML(person.id)}')">追加する</button>
    </div>
    <p class="save-note">追加・削除した関係性は、このブラウザに保存されます。同じブラウザで開いたときに反映されます。</p>
   </section>
  </div>
 `;

 go('detail');
}

function addRelationship(personId){
 const targetId=document.getElementById('relationshipTarget')?.value;
 const label=document.getElementById('relationshipLabel')?.value.trim();

 if(!targetId){alert('関係する選手を選択してください。');return;}
 if(!label){alert('関係性を入力してください。');return;}

 const person=findPerson(personId),target=findPerson(targetId);
 if(!person||!target)return;

 if(!relationshipData[personId])relationshipData[personId]=getRelationships(person.person).slice();

 relationshipData[personId].push({personId:targetId,label:label});
 saveRelationshipData();
 showRelationship(personId,false);
}

function removeRelationship(personId,index){
 const result=findPerson(personId);
 if(!result)return;

 if(!relationshipData[personId])relationshipData[personId]=getRelationships(result.person).slice();

 relationshipData[personId].splice(index,1);
 saveRelationshipData();
 showRelationship(personId,false);
}

/* =====================================
   ARCHIVE
   ===================================== */

function placeholder(title){
 document.getElementById('placeholderTitle').textContent=title;
 go('placeholder');
}

/* =====================================
   検索
   ===================================== */

function globalFind(value){
 currentTab='active';

 detailHistory=[];

 document.querySelectorAll('.view').forEach(x=>x.classList.remove('active'));
 document.getElementById('players').classList.add('active');

 document.querySelectorAll('nav button').forEach(x=>x.classList.remove('active'));
 document.querySelectorAll('.tabs .tab').forEach(x=>x.classList.remove('active'));

 document.querySelector('[data-tab="active"]').classList.add('active');
 document.getElementById('teamFilter').value='';

 renderPlayers();
 window.scrollTo(0,0);
}

/* =====================================
   初期設定
   ===================================== */

document.getElementById('teamFilter').innerHTML=
 '<option value="">すべてのチーム</option>'+
 teams.map(t=>`<option value="${escapeHTML(t.id)}">${escapeHTML(t.id)}</option>`).join('');

renderPlayers();
renderTeams();
