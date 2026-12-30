(() => {

    const API_URL = "https://popularity-h0n7.onrender.com";

    const list = document.getElementById("rankingList");
    const modal = document.getElementById("modalBackdrop");

    const telegramApp = window.Telegram?.WebApp;

    let members = [];
    let currentUser = window.POPULARITY_USER || null;
    let votingInProgress = false;

    if (telegramApp) {
        telegramApp.ready();
        telegramApp.expand();

        const firstName = telegramApp.initDataUnsafe?.user?.first_name;

        if (firstName) {
            document.getElementById("accountButton").textContent =
                firstName.charAt(0).toUpperCase();
        }
    }

    window.addEventListener("popularity-authenticated", event => {
        currentUser = event.detail;
    });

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
    // CHARGEMENT DU CLASSEMENT
    // =========================================

    async function loadRanking() {

        list.innerHTML = "<p>Chargement du classement...</p>";

        try {

            const response = await fetch(`${API_URL}/users`);

            if (!response.ok) {
                throw new Error("Erreur serveur : " + response.status);
            }

            const result = await response.json();

            members = result.users || [];

            document.getElementById("memberCount").textContent =
                (result.total || 0).toLocaleString("fr-FR");

            const totalVotes = members.reduce(
                (total, member) => total + Number(member.real_votes || 0),
                0
            );

            document.getElementById("voteCount").textContent =
                totalVotes.toLocaleString("fr-FR");

            if (members.length === 0) {
                list.innerHTML = "<p>Aucun membre enregistré.</p>";
                return;
            }

            members.sort((a, b) => (b.votes || 0) - (a.votes || 0));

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

                            <div class="rank-name">
                                ${escapeHTML(name)}
                            </div>

                            <div class="rank-handle">
                                ${escapeHTML(handle)}
                            </div>

                            <div class="rank-description">
                                ${escapeHTML(member.description || "")}
                            </div>

                        </div>

                        <div class="rank-score">
                            ${(member.votes || 0).toLocaleString("fr-FR")}
                            <small>VOTES</small>
                        </div>

                    </article>
                `;

            }).join("");

        } catch (error) {

            console.error("Erreur classement :", error);

            list.innerHTML =
                "<p>Impossible de charger le classement. Réessayez.</p>";

        }
    }

    // =========================================
    // FENÊTRE MODALE
    // =========================================

    function showModal(title, message) {

        document.getElementById("modalTitle").textContent = title;
        document.getElementById("modalText").textContent = message;

        modal.classList.remove("hidden");
    }

    function closeModal() {
        modal.classList.add("hidden");
    }

    // =========================================
    // OUVRIR LA LISTE DES MEMBRES À VOTER
    // =========================================

    function openVotingList() {

        if (!telegramApp || !telegramApp.initData) {
            showModal(
                "Connexion requise",
                "Ouvre POPULARITY depuis Telegram pour pouvoir voter."
            );
            return;
        }

        if (!members.length) {
            showModal(
                "Aucun membre",
                "Aucun membre disponible pour le moment."
            );
            return;
        }

        document.getElementById("modalTitle").textContent =
            "Choisir un membre";

        const modalText = document.getElementById("modalText");

        modalText.innerHTML = `
            <p style="margin-bottom:15px;">
                Sélectionne la personne que tu souhaites soutenir.
            </p>

            <div style="
                max-height:300px;
                overflow-y:auto;
                text-align:left;
            ">

                ${members.map(member => {

                    const name = member.nickname ||
                        member.first_name ||
                        member.username ||
                        "Utilisateur";

                    const handle = member.username
                        ? `@${member.username}`
                        : "Membre POPULARITY";

                    return `
                        <div style="
                            display:flex;
                            align-items:center;
                            justify-content:space-between;
                            gap:10px;
                            padding:12px 0;
                            border-bottom:1px solid rgba(255,255,255,0.1);
                        ">

                            <div style="min-width:0;">
                                <strong>${escapeHTML(name)}</strong>
                                <small style="display:block;opacity:0.6;">
                                    ${escapeHTML(handle)}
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
    // ENREGISTREMENT D'UN VOTE
    // =========================================

    async function castVote(targetId, button) {

        if (votingInProgress) return;

        if (!telegramApp || !telegramApp.initData) {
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

            document.getElementById("modalTitle").textContent =
                "Vote enregistré";

            document.getElementById("modalText").textContent =
                "Ton vote a été enregistré avec succès. Merci pour ton soutien !";

            document.getElementById("modalOk").style.display = "block";

            await loadRanking();

        } catch (error) {

            document.getElementById("modalTitle").textContent =
                "Vote impossible";

            document.getElementById("modalText").textContent =
                error.message;

            document.getElementById("modalOk").style.display = "block";

        } finally {

            votingInProgress = false;

            button.disabled = false;
            button.textContent = originalText;

        }
    }

    // =========================================
    // ÉVÉNEMENTS
    // =========================================

    document.getElementById("voteButton").addEventListener(
        "click",
        openVotingList
    );

    document.getElementById("modalText").addEventListener(
        "click",
        event => {

            const button = event.target.closest("[data-vote-id]");

            if (!button) return;

            castVote(
                button.dataset.voteId,
                button
            );

        }
    );

    document.getElementById("profileButton").addEventListener("click", () => {
        showModal(
            "Mon profil",
            "La gestion de ton profil sera bientôt disponible."
        );
    });

    document.getElementById("addMemberButton").addEventListener("click", () => {
        showModal(
            "Ajouter un membre",
            "La recherche et l'ajout de membres seront bientôt disponibles."
        );
    });

    document.getElementById("seeAllButton").addEventListener("click", () => {
        showModal(
            "Classement mondial",
            "Le classement mondial complet sera développé."
        );
    });

    document.getElementById("accountButton").addEventListener("click", () => {
        showModal(
            "Compte",
            "Les paramètres du compte seront bientôt disponibles."
        );
    });

    document.querySelectorAll(".nav-item").forEach(button => {

        button.addEventListener("click", () => {

            document.querySelectorAll(".nav-item").forEach(item => {
                item.classList.remove("active");
            });

            button.classList.add("active");

            const page = button.dataset.page;

            if (page === "home") {
                loadRanking();
                return;
            }

            const titles = {
                ranking: "Classement",
                search: "Recherche",
                profile: "Mon profil"
            };

            showModal(
                titles[page],
                "Cette section sera développée dans la prochaine étape."
            );

        });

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

    loadRanking();

})();