//Κοινά helpers που χρησιμοποιούνται από κάθε σελίδα που απαιτεί αυθεντικοποίηση: αποθήκευση token/user, route
//guards, το nav κορυφής, ένα fetch wrapper, HTML escaping, και τα αναδυόμενα παράθυρα.

//Διαβάζει το JWT από το localStorage.
function getToken() {
  return localStorage.getItem("token");
}

//Διαβάζει το τρέχον αντικείμενο του χρήστη από το localStorage (parsed JSON).
function getUser() {
  try {
    return JSON.parse(localStorage.getItem("user"));
  } catch (err) {
    return null;
  }
}

//Καθαρίζει τη συνεδρία και επιστρέφει στην αρχική σελίδα.
function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  window.location.href = "../index.html";
}

//Route guard. Αν δεν υπάρχει token, προωθεί στο login. Αν ο ρόλος του χρήστη δεν ανήκει στο
//allowedRoles, προωθεί στο dashboard. Επιστρέφει το αντικείμενο του χρήστη ή null.
function requireAuth(allowedRoles) {
  const token = getToken();
  const user = getUser();
  if (!token || !user) {
    window.location.href = "../index.html";
    return null;
  }
  if (allowedRoles && allowedRoles.indexOf(user.role) === -1) {
    window.location.href = "../dashboard.html";
    return null;
  }
  return user;
}

//Δημιουργεί την HTML του nav κορυφής με βάση τον ρόλο του χρήστη.
//Όλοι βλέπουν τα "Tickets" και τις "Ανακοινώσεις". Οι διαχειριστές βλέπουν επίσης τους "Χρήστες" και
//τις "Κατηγορίες". Οι διαχειριστές διαχειρίζονται τις ανακοινώσεις, οι υπόλοιποι μόνο τις βλέπουν.
function renderNav(user) {
  const links = [{ label: "Tickets", href: "dashboard.html" }];

  if (user.role === "admin") {
    links.push({ label: "Χρήστες", href: "users.html" });
    links.push({ label: "Κατηγορίες", href: "categories.html" });
  }
  const announcementHref =
    user.role === "admin" ? "announcements.html" : "announcements-view.html";
  links.push({ label: "Ανακοινώσεις", href: announcementHref });

  const page = window.location.pathname.split("/").pop();

  let linksHtml = "";
  for (let i = 0; i < links.length; i++) {
    const active = links[i].href === page ? " active" : "";
    linksHtml +=
      '<a class="nav-link' + active + '" href="' + links[i].href + '">' + links[i].label + "</a>";
  }

  return (
    '<nav class="nav">' +
    '<div class="nav-brand"><div class="name">Delp - The Help Desk WebApp</div></div>' +
    '<div class="nav-links">' +
    linksHtml +
    "</div>" +
    '<div class="nav-actions">' +
    '<span class="nav-user">' +
    user.username +
    " (" +
    user.role +
    ")</span>" +
    '<button class="btn btn-solid" onclick="logout()">Αποσύνδεση</button>' +
    "</div>" +
    "</nav>"
  );
}

//Εισάγει το nav στο placeholder #nav της τρέχουσας σελίδας.
function mountNav(user) {
  const holder = document.getElementById("nav");
  if (holder) {
    holder.innerHTML = renderNav(user);
  }
}

//Εμφανίζει / κρύβει ένα modal overlay βάσει id.
function openModalById(id) {
  document.getElementById(id).className = "overlay open";
}

function closeModalById(id) {
  document.getElementById(id).className = "overlay";
}

//fetch wrapper: προσθέτει το Bearer token, σειριοποιεί τα JSON bodies, και αποσυνδέει τον
//χρήστη σε 401. Επιστρέφει { status, data }.
function api(path, options) {
  options = options || {};
  const headers = options.headers || {};
  headers["Authorization"] = "Bearer " + getToken();
  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
  if (options.body && !isFormData) {
    headers["Content-Type"] = "application/json";
  }
  return fetch(path, {
    method: options.method || "GET",
    headers: headers,
    body: options.body ? (isFormData ? options.body : JSON.stringify(options.body)) : undefined,
  }).then(function (res) {
    if (res.status === 401) {
      logout();
      return Promise.reject(new Error("Unauthorized"));
    }
    return res.json().then(function (data) {
      return { status: res.status, data: data };
    });
  });
}

//Κάνει escape μια συμβολοσειρά πριν την τοποθετήσει στο innerHTML, ώστε η είσοδος του χρήστη να μην μπορεί να εισαγάγει
//HTML/script tags.
function escapeHtml(value) {
  if (value === null || value === undefined) {
    return "";
  }
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

//Εμφανίζει ένα παράθυρο επιβεβαίωσης. Καλεί την onConfirm() αν ο χρήστης κάνει κλικ στο "Διαγραφή".
function confirmDialog(message, onConfirm) {
  let overlay = document.getElementById("confirmOverlay");
  if (!overlay) {
    //Δημιουργεί το παράθυρο μία φορά, και μετά το επαναχρησιμοποιεί.
    overlay = document.createElement("div");
    overlay.id = "confirmOverlay";
    overlay.className = "overlay";
    overlay.innerHTML =
      '<div class="modal modal-sm">' +
      '<p id="confirmMessage" class="confirm-message"></p>' +
      '<div class="modal-actions">' +
      '<button class="btn btn-outline" onclick="closeConfirm()">Ακύρωση</button>' +
      '<button class="btn btn-danger" id="confirmOk">Διαγραφή</button>' +
      "</div>" +
      "</div>";
    document.body.appendChild(overlay);
    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) {
        closeConfirm();
      }
    });
  }
  document.getElementById("confirmMessage").textContent = message;
  //Αντικαθιστά το κουμπί OK ώστε το προηγούμενο click handler να μην ενεργοποιηθεί ξανά.
  const okBtn = document.getElementById("confirmOk");
  const newOk = okBtn.cloneNode(true);
  okBtn.parentNode.replaceChild(newOk, okBtn);
  newOk.addEventListener("click", function () {
    closeConfirm();
    onConfirm();
  });
  overlay.className = "overlay open";
}

//Κρύβει το παράθυρο επιβεβαίωσης.
function closeConfirm() {
  const overlay = document.getElementById("confirmOverlay");
  if (overlay) {
    overlay.className = "overlay";
  }
}

//Εμφανίζει ένα popup ειδοποίησης. Το type μπορεί να είναι "", "error", "ok", ή "info".
function notify(message, type) {
  let overlay = document.getElementById("notifyOverlay");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "notifyOverlay";
    overlay.className = "overlay";
    overlay.innerHTML =
      '<div class="modal modal-sm">' +
      '<p id="notifyMessage" class="confirm-message"></p>' +
      '<div class="modal-actions">' +
      '<button class="btn btn-solid" onclick="closeNotify()">OK</button>' +
      "</div>" +
      "</div>";
    document.body.appendChild(overlay);
    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) {
        closeNotify();
      }
    });
  }
  const msg = document.getElementById("notifyMessage");
  msg.textContent = message;
  msg.className = type ? "confirm-message " + type : "confirm-message";
  overlay.className = "overlay open";
}

//Κρύβει το popup ειδοποίησης.
function closeNotify() {
  const overlay = document.getElementById("notifyOverlay");
  if (overlay) {
    overlay.className = "overlay";
  }
}

//Εξάγει ένα ευανάγνωστο μήνυμα σφάλματος από μια απόκριση API, δίνοντας προτεραιότητα στη
//λίστα λεπτομερειών ανά πεδίο όταν υπάρχει.
function errorText(data) {
  if (data && Array.isArray(data.details) && data.details.length) {
    return data.details.join(" • ");
  }
  return (data && (data.error || data.message)) || "Κάτι πήγε στραβά.";
}
