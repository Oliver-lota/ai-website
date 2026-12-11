// Keyrt í <head> áður en síðan teiknast, svo dökkt útlit blikki ekki.
// Ljóst útlit er sjálfgefið; dökkt aðeins ef notandinn valdi það áður (geymt í vafranum).
try {
  if (localStorage.getItem("mode") === "dark") document.documentElement.dataset.mode = "dark";
} catch (err) {
  /* geymsla ekki leyfð */
}
