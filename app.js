(() => {
  const API = window.POPULARITY_API_URL || "https://popularity-h0n7.onrender.com";
  const tg = window.Telegram?.WebApp;
  const initData = () => window.POPULARITY_INIT_DATA || tg?.initData || "";
  const $ = id => document.getElementById(id);
  let members = [], currentPage = "home", searchTimer = null, voting = false;

  function esc(v) { return String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
  function nameOf(u) { return u.nickname || u.first_name || u.username || "Utilisateur"; }
  function handleOf(u) { return u.username ? "@" + u.username : "Profil POPULARITY"; }
  function showModal(title, html, ok=true) { $("modalTitle").textContent=title; $("modalText").innerHTML=html; $("modalOk").style.display=ok?"block":"none"; $("modalBackdrop").classList.remove("hidden"); }
  function closeModal() { $("modalBackdrop").classList.add("hidden"); }

  async function api(path, options={}) {
    const response = await fetch(API + path, options);
    let data; try { data=await response.json(); } catch { data={}; }
    if (!response.ok) {
      const detail=data.detail;
      throw new Error(typeof detail === "string" ? detail : detail?.message || `Erreur serveur (${response.status})`);
    }
    return data;
  }

  function memberRow(u, index) {
    const name=nameOf(u);
    return `<article class="rank-row" data-open-user="${Number(u.id)}"><div class="rank-number ${index===0?'gold':''}">${String(index+1).padStart(2,'0')}</div><div class="rank-avatar">${esc(name.charAt(0).toUpperCase())}</div><div class="rank-info"><div class="rank-name">${esc(name)}</div><div class="rank-handle">${u.username?`<a href="https://t.me/${encodeURIComponent(u.username)}" target="_blank" rel="noopener" data-telegram-link>@${esc(u.username)}</a>`:esc(handleOf(u))}</div>${u.description?`<div class="rank-description">${esc(u.description)}</div>`:""}</div><div class="rank-score">${Number(u.votes||0).toLocaleString('fr-FR')}<small>VOTES</small></div></article>`;
  }

  async function loadRanking() {
    try {
      const data=await api("/users"); members=data.users||[];
      $("memberCount").textContent=Number(data.total||0).toLocaleString("fr-FR");
      $("voteCount").textContent=Number(data.total_votes ?? members.reduce((n,u)=>n+Number(u.real_votes||0),0)).toLocaleString("fr-FR");
      $("homeRanking").innerHTML=members.length?members.slice(0,5).map(memberRow).join(""):'<div class="loading">Aucun membre inscrit pour le moment.</div>';
      $("fullRanking").innerHTML=members.length?members.map(memberRow).join(""):'<div class="loading">Aucun membre inscrit pour le moment.</div>';
      $("rankingSummary").textContent=`${members.length} participant${members.length>1?'s':''} inscrit${members.length>1?'s':''}`;
      renderMyProfile();
    } catch(e) {
      console.error(e); $("homeRanking").innerHTML='<div class="loading">Le classement est momentanément indisponible.</div>';
      $("fullRanking").innerHTML='<div class="loading">Impossible de charger les participants. Réessaie.</div>';
    }
  }

  function profileHTML(u, own=false) {
    const n=nameOf(u), rank=members.findIndex(x=>Number(x.id)===Number(u.id))+1;
    return `<div class="profile-head"><div class="rank-avatar">${esc(n.charAt(0).toUpperCase())}</div><div><div class="profile-name">${esc(n)}</div><div class="profile-handle">${u.username?`<a href="https://t.me/${encodeURIComponent(u.username)}" target="_blank" rel="noopener">@${esc(u.username)}</a>`:esc(handleOf(u))}</div></div></div><div class="profile-stats"><div class="profile-stat"><strong>${Number(u.votes||0).toLocaleString('fr-FR')}</strong><small>VOTES</small></div><div class="profile-stat"><strong>${rank?`#${rank}`:'—'}</strong><small>CLASSEMENT</small></div></div><p class="profile-description">${esc(u.description || "Ce membre n'a pas encore ajouté de description.")}</p>${own?`<form id="profileEditForm" class="member-form"><input id="editNickname" maxlength="80" value="${esc(u.nickname||nameOf(u))}" placeholder="Pseudo"><textarea id="editDescription" maxlength="300" placeholder="Description">${esc(u.description||"")}</textarea><input id="editPhoto" type="url" maxlength="1000" value="${esc(u.photo_url||"")}" placeholder="Lien de la photo (URL)"><button class="primary-button full-width" type="submit">Enregistrer mon profil</button></form>`:`<button class="primary-button full-width" data-vote-id="${Number(u.id)}">★ Voter pour ce membre</button>`}`;
  }
  function renderMyProfile() {
    const me=window.POPULARITY_USER;
    if (!me) { $("myProfileContent").innerHTML='<p class="subtle">Ouvre POPULARITY depuis Telegram pour accéder à ton profil.</p>'; return; }
    const full=members.find(u=>Number(u.id)===Number(me.id)) || {...me,votes:0};
    $("myProfileContent").innerHTML=profileHTML(full,true);
  }
  function openProfile(u) { $("publicProfileContent").innerHTML=profileHTML(u,false); showPage("publicProfile",false); }
  async function openProfileByUsername(username) {
    const clean=String(username||"").replace(/^@/,"").trim(); if(!clean)return;
    try { const d=await api(`/users/by-username/${encodeURIComponent(clean)}`); openProfile(d.user); }
    catch(e) { showModal("Profil introuvable",esc(e.message)); }
  }

  function showPage(page, updateNav=true) {
    currentPage=page;
    ["home","ranking","search","profile","publicProfile"].forEach(p=>$(`${p}Page`).classList.toggle("hidden",p!==page));
    document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
    if(updateNav && page!=="publicProfile") history.replaceState(null,"",location.pathname+location.search);
    if(page==="profile") renderMyProfile();
    if(page==="ranking" || page==="home") loadRanking();
    if(page==="search") setTimeout(()=>$('memberSearchInput').focus(),50);
  }

  async function castVote(id, button) {
    if(voting)return;
    if(!initData()){showModal("Connexion requise","Ouvre POPULARITY depuis Telegram pour voter.");return;}
    voting=true; const old=button?.textContent; if(button){button.disabled=true;button.textContent="Envoi…";}
    try { await api("/votes",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({init_data:initData(),target_id:Number(id)})}); closeModal(); await loadRanking(); showModal("Vote enregistré","Ton vote a bien été pris en compte."); }
    catch(e){showModal("Vote impossible",esc(e.message));}
    finally{voting=false;if(button){button.disabled=false;button.textContent=old;}}
  }

  function openVoteList() {
    if(!initData()){showModal("Connexion requise","Ouvre POPULARITY depuis Telegram pour voter.");return;}
    if(!members.length){showModal("Aucun membre","Il n'y a aucun participant à soutenir pour le moment.");return;}
    showModal("Choisir un membre",`<div style="max-height:55vh;overflow:auto;text-align:left">${members.map(u=>`<div class="rank-row"><div class="rank-avatar">${esc(nameOf(u).charAt(0).toUpperCase())}</div><div class="rank-info"><div class="rank-name">${esc(nameOf(u))}</div><div class="rank-handle">${u.username?`<a href="https://t.me/${encodeURIComponent(u.username)}" target="_blank" rel="noopener" data-telegram-link>@${esc(u.username)}</a>`:esc(handleOf(u))}</div></div><button class="primary-button" data-vote-id="${Number(u.id)}">Voter</button></div>`).join("")}</div>`,false);
  }

  async function search(q) {
    if(q.length<2){$('searchResults').innerHTML='<p class="subtle">Saisis au moins deux caractères.</p>';return;}
    $('searchResults').innerHTML='<p class="loading">Recherche…</p>';
    try { const d=await api(`/users/search?q=${encodeURIComponent(q)}`); const users=d.users||[];
      $('searchResults').innerHTML=users.length?users.map(u=>`<article class="search-result-card"><div class="rank-avatar">${esc(nameOf(u).charAt(0).toUpperCase())}</div><div class="search-result-info"><strong>${esc(nameOf(u))}</strong><small>${esc(handleOf(u))}</small><small>${Number(u.votes||0)} votes</small></div><div class="search-result-actions"><button class="secondary-button" data-profile-id="${Number(u.id)}">Profil</button><button class="primary-button" data-vote-id="${Number(u.id)}">★</button></div></article>`).join(""):'<p class="subtle">Aucun membre trouvé.</p>';
    } catch(e){$('searchResults').innerHTML=`<p class="subtle">${esc(e.message)}</p>`;}
  }

  function openAddForm() {
    if(!initData()){showModal("Connexion requise","Ouvre l'application depuis Telegram.");return;}
    showModal("Ajouter un membre",`<form id="memberForm" class="member-form"><input id="addUsername" placeholder="@username Telegram" required minlength="3" maxlength="32"><button class="primary-button full-width" type="submit">Ajouter le membre</button></form>`,false);
  }

  document.addEventListener("click",e=>{
    const row=e.target.closest("[data-open-user]"); if(row){const u=members.find(x=>Number(x.id)===Number(row.dataset.openUser));if(u)openProfile(u);return;}
    const vote=e.target.closest("[data-vote-id]"); if(vote){castVote(vote.dataset.voteId,vote);return;}
    const profile=e.target.closest("[data-profile-id]");if(profile){const u=members.find(x=>Number(x.id)===Number(profile.dataset.profileId));if(u)openProfile(u);return;}
    const go=e.target.closest("[data-go]");if(go)showPage(go.dataset.go);
  });
  document.querySelectorAll(".nav-item").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.page)));
  $('voteButton').addEventListener("click",openVoteList); $('myProfileButton').addEventListener("click",()=>showPage("profile"));
  $('addMemberButton').addEventListener("click",openAddForm); $('refreshRanking').addEventListener("click",loadRanking);
  $('accountButton').addEventListener("click",()=>showPage("profile"));
  $('memberSearchInput').addEventListener("input",()=>{clearTimeout(searchTimer);const q=$('memberSearchInput').value.trim().replace(/^@/,"");searchTimer=setTimeout(()=>search(q),300);});
  $('modalText').addEventListener("submit",async e=>{
    if(e.target.id!=="memberForm")return;e.preventDefault();const button=e.target.querySelector("button[type=submit]");button.disabled=true;button.textContent="Création…";
    try{await api("/admin/users",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({init_data:initData(),username:$('addUsername').value.trim()})});closeModal();await loadRanking();showModal("Membre ajouté","Le membre a été ajouté à POPULARITY. Il pourra associer son compte en ouvrant l'application.");}
    catch(err){button.disabled=false;button.textContent="Ajouter le membre";showModal("Ajout impossible",esc(err.message));}
  });
  $('modalText').addEventListener("submit",async e=>{
    if(e.target.id!=="profileEditForm")return;e.preventDefault();const button=e.target.querySelector("button[type=submit]");button.disabled=true;
    try{const d=await api("/profile",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({init_data:initData(),nickname:$('editNickname').value.trim(),description:$('editDescription').value.trim(),photo_url:$('editPhoto').value.trim()})});window.POPULARITY_USER={...window.POPULARITY_USER,...d.user};await loadRanking();showModal("Profil mis à jour","Tes informations ont été enregistrées.");}
    catch(err){showModal("Modification impossible",esc(err.message));}finally{button.disabled=false;}
  });
  $('modalClose').addEventListener("click",closeModal);$('modalOk').addEventListener("click",closeModal);$('modalBackdrop').addEventListener("click",e=>{if(e.target===$('modalBackdrop'))closeModal();});
  window.addEventListener("popularity-authenticated",e=>{
    loadRanking(); renderMyProfile();
    const detail=e.detail||{};
    if(detail.created){showModal("Bienvenue sur POPULARITY","Votre profil vient d'être enregistré automatiquement. Vous faites maintenant partie de la communauté POPULARITY.");}
    else if(detail.claimedExisting){showModal("Bienvenue sur POPULARITY","Votre profil a été retrouvé et associé à votre compte Telegram. Vous êtes bien enregistré.");}
    else {showModal("Compte reconnu","Votre compte POPULARITY est bien enregistré. Votre profil est prêt.");}
  });
  window.addEventListener("popularity-auth-error",e=>showModal("Connexion impossible",esc(e.detail||"Authentification Telegram échouée.")));
  loadRanking();
  const startParam=tg?.initDataUnsafe?.start_param; const hash=decodeURIComponent(location.hash.replace(/^#\/?/,""));
  if(startParam)openProfileByUsername(startParam);else if(hash.startsWith("@"))openProfileByUsername(hash);
})();
