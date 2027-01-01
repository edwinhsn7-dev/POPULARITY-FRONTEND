(() => {
  const tg = window.Telegram?.WebApp;
  const API_URL = "https://popularity-h0n7.onrender.com";
  window.POPULARITY_API_URL = API_URL;
  if (!tg) return;
  tg.ready(); tg.expand();
  window.POPULARITY_INIT_DATA = tg.initData || "";
  async function authenticateTelegram() {
    if (!tg.initData) return;
    try {
      const response = await fetch(`${API_URL}/auth/telegram`, {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({init_data:tg.initData})});
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || "Authentification impossible.");
      window.POPULARITY_USER = result.user;
      const first = result.user.nickname || result.user.first_name || result.user.username || "P";
      const avatar = document.getElementById("accountButton"); if (avatar) avatar.textContent = first.charAt(0).toUpperCase();
      window.dispatchEvent(new CustomEvent("popularity-authenticated", {detail:{user:result.user,created:!!result.created,claimedExisting:!!result.claimed_existing}}));
    } catch (error) {
      console.error("POPULARITY authentication:", error);
      window.dispatchEvent(new CustomEvent("popularity-auth-error", {detail:error.message}));
    }
  }
  authenticateTelegram();
})();
