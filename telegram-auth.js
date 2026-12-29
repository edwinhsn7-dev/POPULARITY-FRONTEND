const tg = window.Telegram.WebApp;

const API_URL = "https://popularity-h0n7.onrender.com";

tg.ready();
tg.expand();

async function authenticateTelegram() {
    const initData = tg.initData;

    if (!initData) {
        console.log("Mini App ouverte hors de Telegram.");
        return;
    }

    try {
        const response = await fetch(`${API_URL}/auth/telegram`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                init_data: initData
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.detail || "Authentification impossible.");
        }

        window.POPULARITY_USER = result.user;

        console.log("Utilisateur authentifié :", result.user);

        window.dispatchEvent(
            new CustomEvent("popularity-authenticated", {
                detail: result.user
            })
        );

    } catch (error) {
        console.error("Erreur d'authentification :", error);
    }
}

authenticateTelegram();