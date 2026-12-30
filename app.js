(() => {

    const API_URL = "https://popularity-h0n7.onrender.com";

    const list = document.getElementById("rankingList");
    const modal = document.getElementById("modalBackdrop");

    const telegramApp = window.Telegram?.WebApp;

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

    async function loadRanking() {

        list.innerHTML = "<p>Chargement du classement...</p>";

        try {

            const response = await fetch(`${API_URL}/users`);

            if (!response.ok) {
                throw new Error("Erreur serveur : " + response.status);
            }

            const result = await response.json();

            const members = result.users || [];

            document.getElementById("memberCount").textContent =
                (result.total || 0).toLocaleString("fr-FR");

            const totalVotes = members.reduce(
                (total, member) => total + (member.real_votes || 0),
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

    function showModal(title, message) {

        document.getElementById("modalTitle").textContent = title;
        document.getElementById("modalText").textContent = message;

        modal.classList.remove("hidden");
    }

    function closeModal() {
        modal.classList.add("hidden");
    }

    document.getElementById("voteButton").addEventListener("click", () => {
        showModal(
            "Voter",
            "Le système de votes sera connecté dans la prochaine étape."
        );
    });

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

    document.getElementById("modalClose").addEventListener("click", closeModal);

    document.getElementById("modalOk").addEventListener("click", closeModal);

    modal.addEventListener("click", event => {
        if (event.target === modal) {
            closeModal();
        }
    });

    loadRanking();

})();