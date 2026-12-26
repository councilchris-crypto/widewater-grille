(function () {
  "use strict";

  var FORM_ENDPOINT = "https://formsubmit.co/ajax/420c7a640400154b21e1d9b4cb958ded";
  var LOADING_TEXT = "Signing you up…";
  var ERROR_TEXT = "We couldn't add you to the list just now. Please try again in a moment.";
  var EMAIL_REQUIRED = "Please enter your email address.";
  var EMAIL_INVALID = "Please enter a valid email address.";

  var form = document.getElementById("email-signup-form");
  var nameInput = document.getElementById("email-first-name");
  var emailInput = document.getElementById("email-address");
  var submitBtn = document.getElementById("email-submit");
  var statusEl = document.getElementById("email-status");
  var successEl = document.getElementById("email-success");

  if (!form || !emailInput || !submitBtn || !statusEl || !successEl) return;

  function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  function setStatus(kind, message) {
    statusEl.hidden = !message;
    statusEl.textContent = message || "";
    statusEl.classList.toggle("is-loading", kind === "loading");
    statusEl.classList.toggle("is-error", kind === "error");
  }

  function setBusy(busy) {
    form.setAttribute("aria-busy", busy ? "true" : "false");
    submitBtn.disabled = busy;
    submitBtn.textContent = busy ? "Signing up…" : "Join the email list";
    if (nameInput) nameInput.readOnly = busy;
    emailInput.readOnly = busy;
  }

  function showSuccess() {
    form.hidden = true;
    successEl.hidden = false;
    successEl.setAttribute("tabindex", "-1");
    successEl.focus({ preventScroll: true });
  }

  function showEmailError(message) {
    emailInput.setAttribute("aria-invalid", "true");
    setStatus("error", message);
    emailInput.focus();
  }

  function thanksFromRedirect() {
    try {
      return new URLSearchParams(window.location.search).get("signup") === "thanks";
    } catch (err) {
      return false;
    }
  }

  if (thanksFromRedirect()) {
    showSuccess();
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();

    var honey = form.querySelector('input[name="_honey"]');
    if (honey && honey.value) {
      showSuccess();
      return;
    }

    var name = nameInput ? nameInput.value.trim() : "";
    var email = emailInput.value.trim();

    emailInput.removeAttribute("aria-invalid");

    if (!email) {
      showEmailError(EMAIL_REQUIRED);
      return;
    }

    if (!isValidEmail(email) || !emailInput.checkValidity()) {
      showEmailError(EMAIL_INVALID);
      return;
    }

    setBusy(true);
    setStatus("loading", LOADING_TEXT);

    fetch(FORM_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify({
        name: name,
        email: email,
        _subject: "New Widewater Grille Diner Email Signup",
        _template: "table",
        _captcha: "false",
        _honey: "",
        _url: "https://widewatergrille.com/#email-list"
      })
    })
      .then(function (response) {
        return response.json().then(function (data) {
          return { ok: response.ok, data: data };
        }).catch(function () {
          return { ok: response.ok, data: null };
        });
      })
      .then(function (result) {
        var data = result.data || {};
        var succeeded = result.ok && (data.success === true || data.success === "true");
        if (!succeeded) {
          throw new Error(data.message || ERROR_TEXT);
        }
        setBusy(false);
        setStatus("", "");
        showSuccess();
      })
      .catch(function () {
        setBusy(false);
        setStatus("error", ERROR_TEXT);
        emailInput.focus();
      });
  });

  emailInput.addEventListener("invalid", function (event) {
    event.preventDefault();
    showEmailError(emailInput.value.trim() ? EMAIL_INVALID : EMAIL_REQUIRED);
  });

  emailInput.addEventListener("input", function () {
    if (emailInput.getAttribute("aria-invalid") === "true") {
      emailInput.removeAttribute("aria-invalid");
      if (statusEl.classList.contains("is-error")) setStatus("", "");
    }
  });
})();
