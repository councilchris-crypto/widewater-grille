(function () {
  "use strict";

  var STORAGE_KEY = "widewater-grille-song";
  var audio = document.getElementById("diner-song");
  var button = document.getElementById("song-toggle");
  var label = button ? button.querySelector(".song-toggle-label") : null;

  if (!audio || !button || !label) return;

  audio.volume = 0.4;
  audio.loop = true;

  function pausedPref() {
    try {
      return window.localStorage.getItem(STORAGE_KEY) === "paused";
    } catch (err) {
      return false;
    }
  }

  function setPausedPref(paused) {
    try {
      if (paused) window.localStorage.setItem(STORAGE_KEY, "paused");
      else window.localStorage.removeItem(STORAGE_KEY);
    } catch (err) {
      /* Ignore private-mode storage failures. */
    }
  }

  function isPlaying() {
    return !audio.paused && !audio.ended;
  }

  function render() {
    var playing = isPlaying();
    button.setAttribute("aria-pressed", playing ? "true" : "false");
    button.setAttribute("aria-label", playing ? "Pause the Widewater Grille Song" : "Play the Widewater Grille Song");
    button.setAttribute("title", playing ? "Pause the Widewater Grille Song" : "Play the Widewater Grille Song");
    button.classList.toggle("is-playing", playing);
    label.textContent = playing ? "Pause the Widewater Grille Song" : "Play the Widewater Grille Song";
  }

  function playSong() {
    var attempt = audio.play();
    if (attempt && typeof attempt.then === "function") {
      attempt.then(render).catch(render);
    } else {
      render();
    }
  }

  button.addEventListener("click", function () {
    if (isPlaying()) {
      audio.pause();
      setPausedPref(true);
      render();
      return;
    }
    setPausedPref(false);
    playSong();
  });

  audio.addEventListener("play", render);
  audio.addEventListener("pause", render);
  audio.addEventListener("ended", render);

  render();

  if (!pausedPref()) {
    playSong();
  }
})();
