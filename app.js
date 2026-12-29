/* POPULARITY - prototype d'interface.
   Les données ci-dessous sont temporaires. À l'étape backend, elles seront remplacées
   par des réponses sécurisées du serveur. Ne jamais calculer ou modifier les votes ici. */

const demoMembers = [
  { name: "Edwin", handle: "@edwin_officiel", description: "Entrepreneur en devenir.", votes: 12450 },
  { name: "Uwana", handle: "@uwana", description: "Toujours présente.", votes: 10280 },
  { name: "Rin", handle: "@rin_officiel", description: "Une personnalité de la communauté.", votes: 9750 },
  { name: "Nova", handle: "@nova", description: "Créativité et ambition.", votes: 8920 },
  { name: "Lelouch", handle: "@lelouch", description: "Discret, mais remarqué.", votes: 7640 }
];

const list = document.getElementById("rankingList");
list.innerHTML = demoMembers.map((member, index) => `
  <article class="rank-row">
    <div class="rank-number ${index === 0 ? "gold" : ""}">${String(index + 1).padStart(2, "0")}</div>
    <div class="rank-avatar">${member.name.charAt(0).toUpperCase()}</div>
    <div class="rank-info">
      <div class="rank-name">${escapeHTML(member.name)}</div>
      <div class="rank-handle">${escapeHTML(member.handle)}</div>
      <div class="rank-description">${escapeHTML(member.description)}</div>
    </div>
    <div class="rank-score">${member.votes.toLocaleString("fr-FR")}<small>VOTES</small></div>
  </article>
`).join("");

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
}

const tg = window.Telegram?.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
  if (tg.themeParams?.bg_color) {
    document.documentElement.style.setProperty("--bg", tg.themeParams.bg_color);
  }
  const firstName = tg.initDataUnsafe?.user?.first_name;
  if (firstName) document.getElementById("accountButton").textContent = firstName[0].toUpperCase();
}

document.getElementById("memberCount").textContent = "—";
document.getElementById("voteCount").textContent = "—";

const modal = document.getElementById("modalBackdrop");
function showModal(title, message) {
  document.getElementById("modalTitle").textContent = title;
  document.getElementById("modalText").textContent = message;
  modal.classList.remove("hidden");
}
function closeModal() { modal.classList.add("hidden"); }

document.getElementById("voteButton").addEventListener("click", () =>
  showModal("Voter", "La recherche des membres et la validation sécurisée des votes seront connectées au backend.")
);
document.getElementById("profileButton").addEventListener("click", () =>
  showModal("Mon profil", "L'affichage du profil personnel sera activé après la mise en place de l'inscription.")
);
document.getElementById("addMemberButton").addEventListener("click", () =>
  showModal("Ajouter un membre", "Saisis le @username d'une personne pour rechercher ou créer sa fiche. Si Telegram ne nous a pas encore transmis son identifiant, la personne devra démarrer le bot pour confirmer et activer son profil.")
);
document.getElementById("seeAllButton").addEventListener("click", () =>
  showModal("Classement mondial", "La pagination et les filtres du classement seront connectés à la base de données.")
);
document.getElementById("accountButton").addEventListener("click", () =>
  showModal("Compte", "L'inscription et les paramètres du compte seront disponibles après connexion au backend.")
);
document.querySelectorAll(".nav-item").forEach(button => button.addEventListener("click", () => {
  document.querySelectorAll(".nav-item").forEach(item => item.classList.remove("active"));
  button.classList.add("active");
  const page = button.dataset.page;
  if (page !== "home") showModal(button.textContent.trim(), "Cette section sera développée et connectée au même backend que le bot.");
}));
document.getElementById("modalClose").addEventListener("click", closeModal);
document.getElementById("modalOk").addEventListener("click", closeModal);
modal.addEventListener("click", event => { if (event.target === modal) closeModal(); });
