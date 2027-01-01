(() => {

    const API_URL = "https://popularity-h0n7.onrender.com";

    const list = document.getElementById("rankingList");
    const modal = document.getElementById("modalBackdrop");
    const modalText = document.getElementById("modalText");

    const homeContent = document.getElementById("homeContent");
    const searchSection = document.getElementById("searchSection");
    const searchInput = document.getElementById("memberSearchInput");
    const searchResults = document.getElementById("searchResults");

    const telegramApp = window.Telegram?.WebApp;

    let members = [];
    let votingInProgress = false;
    let searchTimer = null;
    let searchRequestNumber = 0;

    if (telegramApp) {
        telegramApp.ready();
        telegramApp.expand();

        const firstName = telegramApp.initDataUnsafe?.user?.first_name;

        if (firstName) {
            document.getElementById("accountButton").textContent =
                firstName.charAt(0).toUpperCase();
        }
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);
    }

    // =========================================
    // CLASSEMENT
    // =========================================

    async function loadRanking() {

        list.innerHTML = '<div class="loading">Chargement du classement…</div>';

        try {

            const response = await fetch(`${API_URL}/users`);

            if (!response.ok) {
                throw new Error("Erreur serveur : " + response.status);
            }

            const result = await response.json();

            members = result.users || [];

            document.getElementById("memberCount").textContent =
                Number(result.total || 0).toLocaleString("fr-FR");

            const totalVotes = members.reduce(
                (total, member) => total + Number(member.real_votes || 0),
                0
            );

            document.getElementById("voteCount").textContent =
                totalVotes.toLocaleString("fr-FR");

            if (!members.length) {
                list.innerHTML = '<p class="loading">Aucun membre enregistré.</p>';
                return;
            }

            members.sort((a, b) => Number(b.votes || 0) - Number(a.votes || 0));

            list.innerHTML = members.map((member, index) => {

                const name = member.nickname ||
                    member.first_name ||
                    member.username ||
                    "Utilisateur";

                const handle = member.username
                    ? `@${member.username}`
                    : "Sans username";

                return `
                    <article class="rank-row">

                        <div class="rank-number ${index === 0 ? "gold" : ""}">
                            ${String(index + 1).padStart(2, "0")}
                        </div>

                        <div class="rank-avatar">
                            ${escapeHTML(name.charAt(0).toUpperCase())}
                        </div>

                        <div class="rank-info">

                            <div class="rank-name">${escapeHTML(name)}</div>

                            <div class="rank-handle">${escapeHTML(handle)}</div>

                            <div class="rank-description">
                                ${escapeHTML(member.description || "")}
                            </div>

                        </div>

                        <div class="rank-score">
                            ${Number(member.votes || 0).toLocaleString("fr-FR")}
                            <small>VOTES</small>
                        </div>

                    </article>
                `;

            }).join("");

        } catch (error) {

            console.error("Erreur classement :", error);

            list.innerHTML =
                '<p class="loading">Impossible de charger le classement.</p>';

        }
    }

    // =========================================
    // MODALE
    // =========================================

    function showModal(title, message) {

        document.getElementById("modalTitle").textContent = title;
        modalText.innerHTML = escapeHTML(message);

        document.getElementById("modalOk").style.display = "block";

        modal.classList.remove("hidden");
    }

    function closeModal() {
        modal.classList.add("hidden");
    }

    // =========================================
    // PROFIL D'UN MEMBRE
    // =========================================

    function showMemberProfile(member) {

        const name = member.nickname ||
            member.first_name ||
            member.username ||
            "Utilisateur";

        const handle = member.username
            ? `@${member.username}`
            : "Sans username";

        document.getElementById("modalTitle").textContent = name;

        modalText.innerHTML = `
            <div style="text-align:left; padding:10px 0;">

                <p><strong>Nom :</strong> ${escapeHTML(name)}</p>

                <p><strong>Username :</strong> ${escapeHTML(handle)}</p>

                <p><strong>Description :</strong><br>
                    ${escapeHTML(member.description || "Aucune description.")}
                </p>

                <button
                    class="primary-button full-width"
                    data-vote-id="${Number(member.id)}"
                >
                    ★ Voter pour ce membre
                </button>

            </div>
        `;

        document.getElementById("modalOk").style.display = "none";

        modal.classList.remove("hidden");
    }

    // =========================================
    // LISTE DES MEMBRES À VOTER
    // =========================================
function openAddMemberForm() {
    if (!telegramApp?.initData) {
        showModal("Connexion requise", "Ouvre POPULARITY depuis Telegram.");
        return;
    }

    document.getElementById("modalTitle").textContent = "Ajouter un membre";

    modalText.innerHTML = `
        <form id="addMemberForm" class="add-member-form">
            <input id="newMemberUsername" placeholder="@username" required>
            <input id="newMemberNickname" placeholder="Nom du membre" required>
            <textarea id="newMemberDescription" placeholder="Description (facultatif)"></textarea>
            <button class="primary-button full-width" type="submit">
                Créer le profil
            </button>
        </form>
    `;

    document.getElementById("modalOk").style.display = "none";
    modal.classList.remove("hidden");
}
    function openVotingList() {


        if (!telegramApp?.initData) {
            showModal(
                "Connexion requise",
                "Ouvre POPULARITY depuis Telegram pour pouvoir voter."
            );
            return;
        }

        if (!members.length) {
            showModal("Aucun membre", "Aucun membre disponible pour le moment.");
            return;
        }

        document.getElementById("modalTitle").textContent =
            "Choisir un membre";

        modalText.innerHTML = `
            <p style="margin-bottom:15px;">
                Sélectionne la personne que tu souhaites soutenir.
            </p>

            <div style="max-height:300px; overflow-y:auto; text-align:left;">

                ${members.map(member => {

                    const name = member.nickname ||
                        member.first_name ||
                        member.username ||
                        "Utilisateur";

                    return `
                        <div style="
                            display:flex;
                            align-items:center;
                            justify-content:space-between;
                            gap:10px;
                            padding:12px 0;
                            border-bottom:1px solid rgba(255,255,255,.1);
                        ">

                            <div>
                                <strong>${escapeHTML(name)}</strong>
                                <small style="display:block;opacity:.6;">
                                    ${escapeHTML(member.username
                                        ? "@" + member.username
                                        : "Membre POPULARITY")}
                                </small>
                            </div>

                            <button
                                class="primary-button"
                                data-vote-id="${Number(member.id)}"
                                style="padding:9px 14px;"
                            >
                                Voter
                            </button>

                        </div>
                    `;

                }).join("")}

            </div>
        `;

        document.getElementById("modalOk").style.display = "none";
        modal.classList.remove("hidden");
    }

    // =========================================
    // VOTER
    // =========================================

    async function castVote(targetId, button) {

        if (votingInProgress) return;

        if (!telegramApp?.initData) {
            showModal(
                "Connexion requise",
                "Ouvre POPULARITY depuis Telegram pour voter."
            );
            return;
        }

        votingInProgress = true;

        const originalText = button.textContent;

        button.disabled = true;
        button.textContent = "Envoi...";

        try {

            const response = await fetch(`${API_URL}/votes`, {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    init_data: telegramApp.initData,
                    target_id: Number(targetId)
                })

            });

            const result = await response.json();

            if (!response.ok) {

                if (response.status === 429) {

                    const detail = result.detail || {};
                    const remaining = detail.remaining_seconds || 120;

                    throw new Error(
                        `Tu dois patienter encore ${remaining} secondes avant de voter.`
                    );

                }

                throw new Error(
                    typeof result.detail === "string"
                        ? result.detail
                        : "Impossible d'enregistrer le vote."
                );

            }

            closeModal();

            showModal(
                "Vote enregistré",
                "Ton vote a été enregistré avec succès. Merci pour ton soutien !"
            );

            await loadRanking();

        } catch (error) {

            showModal("Vote impossible", error.message);

        } finally {

            votingInProgress = false;

            button.disabled = false;
            button.textContent = originalText;

        }
    }

    // =========================================
    // RECHERCHE DES MEMBRES
    // =========================================

    async function searchMembers(query) {

        const currentRequest = ++searchRequestNumber;

        if (query.length < 2) {

            searchResults.innerHTML =
                "<p>Entre au moins 2 caractères pour rechercher.</p>";

            return;
        }

        searchResults.innerHTML =
            '<p class="loading">Recherche en cours...</p>';

        try {

            const response = await fetch(
                `${API_URL}/users/search?q=${encodeURIComponent(query)}`
            );

            if (!response.ok) {
                throw new Error("Erreur de recherche.");
            }

            const result = await response.json();

            if (currentRequest !== searchRequestNumber) return;

            const users = result.users || [];

            if (!users.length) {

                searchResults.innerHTML =
                    "<p>Aucun membre trouvé.</p>";

                return;
            }

            searchResults.innerHTML = users.map(member => {

                const name = member.nickname ||
                    member.first_name ||
                    member.username ||
                    "Utilisateur";

                const handle = member.username
                    ? `@${member.username}`
                    : "Sans username";

                return `
                    <article class="search-result-card">

                        <div class="rank-avatar">
                            ${escapeHTML(name.charAt(0).toUpperCase())}
                        </div>

                        <div class="search-result-info">

                            <strong>${escapeHTML(name)}</strong>

                            <small>${escapeHTML(handle)}</small>

                            <small>
                                ${escapeHTML(member.description || "Membre POPULARITY")}
                            </small>

                        </div>

                        <div class="search-result-actions">

                            <button
                                class="secondary-button"
                                data-profile-id="${Number(member.id)}"
                            >
                                Profil
                            </button>

                            <button
                                class="primary-button"
                                data-vote-id="${Number(member.id)}"
                            >
                                ★
                            </button>

                        </div>

                    </article>
                `;

            }).join("");

            searchResults.querySelectorAll("[data-profile-id]").forEach(button => {

                button.addEventListener("click", () => {

                    const member = users.find(
                        user => Number(user.id) === Number(button.dataset.profileId)
                    );

                    if (member) showMemberProfile(member);

                });

            });

        } catch (error) {

            if (currentRequest !== searchRequestNumber) return;

            console.error("Erreur recherche :", error);

            searchResults.innerHTML =
                "<p>Impossible d'effectuer la recherche. Réessaie.</p>";

        }
    }

    searchInput.addEventListener("input", () => {

        clearTimeout(searchTimer);

        const query = searchInput.value.trim().replace(/^@/, "");

        searchTimer = setTimeout(() => {
            searchMembers(query);
        }, 350);

    });

    // =========================================
    // NAVIGATION
    // =========================================

    function showPage(page) {

        document.querySelectorAll(".nav-item").forEach(button => {
            button.classList.toggle("active", button.dataset.page === page);
        });

        homeContent.classList.toggle(
            "hidden",
            page === "search" || page === "profile"
        );

        searchSection.classList.toggle("hidden", page !== "search");

        if (page === "home" || page === "ranking") {
            loadRanking();
        }

        if (page === "profile") {
            showModal(
                "Mon profil",
                "La gestion de ton profil sera bientôt disponible."
            );
        }

        if (page === "search") {
            searchInput.focus();
        }
    }

    // =========================================
    // ÉVÉNEMENTS
    // =========================================

    document.getElementById("voteButton").addEventListener(
        "click",
        openVotingList
    );

    document.getElementById("addMemberButton").addEventListener(
    "click",
    openAddMemberForm
);

    document.getElementById("profileButton").addEventListener(
        "click",
        () => showPage("profile")
    );

    document.getElementById("seeAllButton").addEventListener(
        "click",
        () => showPage("ranking")
    );

    document.getElementById("accountButton").addEventListener(
        "click",
        () => showModal("Compte", "Les paramètres du compte seront bientôt disponibles.")
    );

    document.querySelectorAll(".nav-item").forEach(button => {

        button.addEventListener("click", () => {
            showPage(button.dataset.page);
        });

    });

    modalText.addEventListener("click", event => {

        const button = event.target.closest("[data-vote-id]");

        if (!button) return;

        castVote(button.dataset.voteId, button);

    });
    modalText.addEventListener("submit", async event => {
    if (event.target.id !== "addMemberForm") return;

    event.preventDefault();

    const button = event.target.querySelector("button[type='submit']");
    button.disabled = true;
    button.textContent = "Création...";

    try {
        const response = await fetch(`${API_URL}/admin/users`, {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({
                init_data: telegramApp.initData,
                username: document.getElementById("newMemberUsername").value.trim(),
                nickname: document.getElementById("newMemberNickname").value.trim(),
                description: document.getElementById("newMemberDescription").value.trim()
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.detail || "Création impossible.");
        }

        closeModal();
        await loadRanking();
        showModal("Membre ajouté", "Le profil a été créé avec succès.");

    } catch (error) {
        button.disabled = false;
        button.textContent = "Créer le profil";
        showModal("Erreur", error.message);
    }
});

    document.getElementById("modalClose").addEventListener(
        "click",
        closeModal
    );

    document.getElementById("modalOk").addEventListener(
        "click",
        closeModal
    );

    modal.addEventListener("click", event => {

        if (event.target === modal) {
            closeModal();
        }

    });

    // =========================================
// INITIALISATION
// =========================================

// Charger le classement au démarrage
loadRanking();

// Actualiser après l'authentification Telegram
window.addEventListener("popularity-authenticated", () => {
    loadRanking();
});

})();