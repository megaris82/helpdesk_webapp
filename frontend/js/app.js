//Λογική για το index.html: το modal σύνδεσης/εγγραφής και τα dropdowns χώρα/πόλη
//που γεμίζουν από το CountriesNow API.

//API endpoints για τις δύο ενέργειες αυθεντικοποίησης.
const ENDPOINTS = {
  login: "/api/auth/login",
  register: "/api/auth/register",
};

//Σε ποιο mode βρίσκεται αυτή τη στιγμή το modal: "login" ή "register".
let mode = "login";
//χώρα -> λίστα πόλεων, βρίσκονται σε cache ώστε να μην τα ξαναφέρουμε σε κάθε αλλαγή χώρας.
const cities = {};

//Εναλλάσσει το modal μεταξύ login και register, εμφανίζοντας/κρύβοντας τα επιπλέον πεδία.
function setMode(next) {
  mode = next;
  const isLogin = next === "login";
  const tabLogin = document.getElementById("tabLogin");
  const tabRegister = document.getElementById("tabRegister");
  const form = document.getElementById("authForm");
  const title = document.getElementById("modalTitle");
  const submitBtn = document.getElementById("submitBtn");

  if (isLogin) {
    tabLogin.className = "tab active";
    tabRegister.className = "tab";
    form.className = "";
  } else {
    tabLogin.className = "tab";
    tabRegister.className = "tab active";
    form.className = "register";
  }

  if (isLogin) {
    title.textContent = "Σύνδεση";
    submitBtn.textContent = "Σύνδεση";
  } else {
    title.textContent = "Εγγραφή";
    submitBtn.textContent = "Εγγραφή";
  }

  if (!isLogin) {
    loadCountries();
  }
}

//Ανοίγει το modal στο δεδομένο mode.
function openModal(startMode) {
  setMode(startMode);
  document.getElementById("overlay").className = "overlay open";
}

//Κλείνει το modal.
function closeModal() {
  document.getElementById("overlay").className = "overlay";
}

//Φέρνει τη λίστα χωρών από το εξωτερικό API και γεμίζει το <select> των χωρών.
//Τρέχει μόνο μία φορά· μετά οι επιλογές υπάρχουν ήδη.
function loadCountries() {
  const country = document.getElementById("country");
  if (country.options.length > 1) {
    return;
  }
  fetch("https://countriesnow.space/api/v0.1/countries")
    .then(function (res) {
      return res.json();
    })
    .then(function (json) {
      const data = json.data;
      for (let i = 0; i < data.length; i++) {
        const c = data[i];
        const opt = document.createElement("option");
        opt.value = c.country;
        opt.text = c.country;
        country.appendChild(opt);
        cities[c.country] = c.cities || [];
      }
    })
    .catch(function () {
      notify("Αδυναμία φόρτωσης χωρών.", "error");
    });
}

//Όταν αλλάζει η χώρα, ξαναγεμίζει το <select> της πόλης από τη λίστα στο cache.
function onCountryChange() {
  const country = document.getElementById("country");
  const city = document.getElementById("city");
  const list = cities[country.value] || [];
  city.innerHTML = "";
  const first = document.createElement("option");
  first.value = "";
  first.text = "Επιλέξτε πόλη…";
  city.appendChild(first);
  for (let i = 0; i < list.length; i++) {
    const opt = document.createElement("option");
    opt.value = list[i];
    opt.text = list[i];
    city.appendChild(opt);
  }
  city.disabled = list.length === 0;
}

//Υποβάλλει τη φόρμα σύνδεσης ή εγγραφής ανάλογα με το τρέχον mode.
function submitForm(e) {
  e.preventDefault();

  const username = document.getElementById("username").value;
  const password = document.getElementById("password").value;

  const payload = {
    username: username,
    password: password,
  };

  if (mode === "register") {
    payload.firstName = document.getElementById("firstName").value;
    payload.lastName = document.getElementById("lastName").value;
    payload.email = document.getElementById("email").value;
    payload.country = document.getElementById("country").value;
    payload.city = document.getElementById("city").value;
    payload.address = document.getElementById("address").value;

    //Τηρεί το ελάχιστο μήκος κωδικού του backend πριν την αποστολή.
    if (payload.password.length < 6) {
      notify("Ο κωδικός πρέπει να έχει τουλάχιστον 6 χαρακτήρες.", "error");
      return;
    }

    const confirmPass = document.getElementById("confirm").value;
    if (payload.password !== confirmPass) {
      notify("Τα password δεν ταιριάζουν.", "error");
      return;
    }
  }

  let status = 0;
  fetch(ENDPOINTS[mode], {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
    .then(function (res) {
      status = res.status;
      return res.json().catch(function () {
        return {};
      });
    })
    .then(function (data) {
      if (status !== 200 && status !== 201) {
        let text;
        if (Array.isArray(data.details) && data.details.length) {
          text = data.details.join(" • ");
        } else {
          text = data.message || data.error || "Κάτι πήγε στραβά.";
        }
        //Μια εγγραφή που απορρίφθηκε ή είναι σε αναμονή εμφανίζεται ως popup ώστε ο χρήστης να γνωρίζει
        //ότι ο λογαριασμός του δεν έχει εγκριθεί ακόμα.
        if (status === 403 && data.error && data.error.indexOf("Registration ") === 0) {
          if (data.error === "Registration denied") {
            text = "Η εγγραφή σας απορρίφθηκε.";
          } else if (data.error === "Registration pending") {
            text = "Η εγγραφή σας βρίσκεται σε αναμονή έγκρισης από τον διαχειριστή.";
          }
          notify(text, "error");
          return;
        }
        notify(text, "error");
        return;
      }
      if (mode === "register") {
        notify("Το αίτημά σας υποβλήθηκε. Ο διαχειριστής θα το εξετάσει και θα αναθέσει ρόλο.", "info");
        setTimeout(closeModal, 5000);
      } else {
        //Αποθηκεύει το token και το χρήστη, και μετά πάει στο dashboard.
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
        window.location.href = "html/dashboard.html";
      }
    })
    .catch(function () {
      notify("Σφάλμα δικτύου.", "error");
    });
}
