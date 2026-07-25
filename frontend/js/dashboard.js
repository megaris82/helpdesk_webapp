//Λογική για το dashboard.html: η λίστα των αιτημάτων, η προβολή λεπτομερειών, η φόρμα
//νέου αιτήματος, και ο πίνακας διαχείρισης αντιπροσώπων (status/assignment/resolution/comments).

//Ανακατευθύνει στο login αν δεν υπάρχει αυθεντικοποίηση· παίρνει το αντικείμενο του χρήστη.
const user = requireAuth();
//Τα αιτήματα σε αυτές τις καταστάσεις μετράνε ως "open" για τους απλούς χρήστες.
const OPEN_STATUSES = ["open", "in_progress"];
const PAST_STATUSES = ["closed"];
//Τα αιτήματα cached ανά id, ώστε το άνοιγμα του modal λεπτομερειών να διαβάζει από τη μνήμη.
let ticketsById = {};
//Object URL για το συνημμένο που προβάλλεται αυτή τη στιγμή. Ανακαλείται όταν ανοίγει ένα
//νέο, αλλιώς ο browser κρατάει το blob ζωντανό.
let attachmentObjUrl = null;

if (user) {
  mountNav(user);
  //Οι απλοί χρήστες χρειάζονται τη λίστα κατηγοριών για τη φόρμα νέου αιτήματος· οι αντιπρόσωποι όχι.
  if (!isAgent()) {
    loadCategories();
  }
  loadTickets();
}

//Είναι ο τρέχων χρήστης αντιπρόσωπος (διαχειριστής ή τεχνικός);
function isAgent() {
  return user.role === "admin" || user.role === "technician";
}

//Μετατρέπει ένα status στο κείμενο που εμφανίζεται στο UI. Μόνο το in_progress χρειάζεται αλλαγή.
function statusLabel(status) {
  if (status === "in_progress") {
    return "in progress";
  }
  return status || "";
}

//Δημιουργεί το κελί του κουμπιού "Άνοιγμα" για μια γραμμή του πίνακα.
function openCell(id) {
  return (
    '<td class="actions">' +
    '<button class="btn btn-outline" onclick="openTicket(' + id + ')">Άνοιγμα</button>' +
    "</td>"
  );
}

//Φορτώνει τα αιτήματα από το API και τα εμφανίζει (όλα για αντιπροσώπους, τα δικά τους για χρήστες).
function loadTickets() {
  api("/api/tickets")
    .then(function (res) {
      const tickets = res.data.tickets || [];
      ticketsById = {};
      for (let i = 0; i < tickets.length; i++) {
        ticketsById[tickets[i].id] = tickets[i];
      }
      if (isAgent()) {
        renderAll(tickets);
      } else {
        renderUser(tickets);
      }
    })
    .catch(function () {
      notify("Αδυναμία φόρτωσης tickets.", "error");
    });
}

//Αποδίδει την προβολή αντιπροσώπου: δύο πίνακες, ένας για open/in_progress και ένας για closed.
//Μέσα σε κάθε πίνακα οι γραμμές ταξινομούνται ανά id αυξόντα.
function renderAll(tickets) {
  document.getElementById("allSection").style.display = "";
  document.getElementById("userSection").style.display = "none";
  document.getElementById("pageTitle").textContent = "Όλα τα Tickets";

  const sorted = tickets.slice().sort(function (a, b) {
    return a.id - b.id;
  });

  const open = [];
  const closed = [];
  for (let i = 0; i < sorted.length; i++) {
    const t = sorted[i];
    if (PAST_STATUSES.indexOf(t.status) !== -1) {
      closed.push(t);
    } else {
      open.push(t);
    }
  }

  const openRows = document.getElementById("openAgentRows");
  if (!open.length) {
    openRows.innerHTML = '<tr><td colspan="8">Δεν υπάρχουν ανοιχτά αιτήματα.</td></tr>';
  } else {
    openRows.innerHTML = buildAgentRows(open);
  }

  const closedRows = document.getElementById("closedAgentRows");
  if (!closed.length) {
    closedRows.innerHTML = '<tr><td colspan="8">Δεν υπάρχουν κλειστά αιτήματα.</td></tr>';
  } else {
    closedRows.innerHTML = buildAgentRows(closed);
  }
}

//Δημιουργεί τις γραμμές για τους πίνακες αντιπροσώπων (περιλαμβάνει στήλες creator και assignee).
function buildAgentRows(tickets) {
  let html = "";
  for (let i = 0; i < tickets.length; i++) {
    const t = tickets[i];
    html +=
      "<tr>" +
      "<td>" + t.id + "</td>" +
      "<td>" + escapeHtml(statusLabel(t.status)) + "</td>" +
      "<td>" + escapeHtml(t.category) + "</td>" +
      "<td>" + escapeHtml(t.priority) + "</td>" +
      "<td>" + escapeHtml(t.created_by_name) + "</td>" +
      "<td>" + escapeHtml(t.assigned_to_name) + "</td>" +
      "<td>" + escapeHtml(t.created_at) + "</td>" +
      openCell(t.id) +
      "</tr>";
  }
  return html;
}

//Αποδίδει την προβολή χρήστη: ανοιχτά αιτήματα στην κορυφή, προηγούμενα (κλειστά) αιτήματα από κάτω.
function renderUser(tickets) {
  document.getElementById("allSection").style.display = "none";
  document.getElementById("userSection").style.display = "";
  document.getElementById("pageTitle").textContent = "Τα Tickets μου";

  const open = [];
  const past = [];
  for (let i = 0; i < tickets.length; i++) {
    if (OPEN_STATUSES.indexOf(tickets[i].status) !== -1) {
      open.push(tickets[i]);
    } else {
      past.push(tickets[i]);
    }
  }

  const openRows = document.getElementById("openRows");
  if (!open.length) {
    openRows.innerHTML = '<tr><td colspan="6">Δεν υπάρχουν ανοιχτά αιτήματα.</td></tr>';
  } else {
    openRows.innerHTML = buildRows(open);
  }

  const pastRows = document.getElementById("pastRows");
  if (!past.length) {
    pastRows.innerHTML = '<tr><td colspan="6">Δεν υπάρχουν προηγούμενα αιτήματα.</td></tr>';
  } else {
    pastRows.innerHTML = buildRows(past);
  }
}

//Δημιουργεί τις γραμμές για τους πίνακες χρήστη (χωρίς στήλες creator/assignee).
function buildRows(tickets) {
  let html = "";
  for (let i = 0; i < tickets.length; i++) {
    const t = tickets[i];
    html +=
      "<tr>" +
      "<td>" + t.id + "</td>" +
      "<td>" + escapeHtml(statusLabel(t.status)) + "</td>" +
      "<td>" + escapeHtml(t.category) + "</td>" +
      "<td>" + escapeHtml(t.priority) + "</td>" +
      "<td>" + escapeHtml(t.created_at) + "</td>" +
      openCell(t.id) +
      "</tr>";
  }
  return html;
}

//Γεμίζει το read-only πλαίσιο πληροφοριών στην κορυφή του modal λεπτομερειών.
function renderTicketInfo(t) {
  document.getElementById("detailId").textContent = t.id;
  document.getElementById("detailStatus").textContent = statusLabel(t.status);
  document.getElementById("detailCategory").textContent = t.category || "";
  document.getElementById("detailPriority").textContent = t.priority || "";
  document.getElementById("detailCreator").textContent = t.created_by_name || "";
  document.getElementById("detailAssignee").textContent = t.assigned_to_name || "";
  document.getElementById("detailCreated").textContent = t.created_at || "";
  document.getElementById("detailDesc").textContent = t.description || "";
  document.getElementById("detailResolution").textContent = t.resolution || "";
}

//Ανοίγει το modal λεπτομερειών για ένα αίτημα και το γεμίζει.
function openTicket(id) {
  const t = ticketsById[id];
  if (!t) {
    return;
  }
  renderTicketInfo(t);

  //Κουμπιά συνημμένων. Περνάμε το id του αιτήματος + το index (όχι τη διαδρομή αρχείου) στο
  //onclick, ώστε η διαδρομή να μην βρίσκεται σε ένα inline HTML attribute.
  const att = document.getElementById("detailAttachments");
  const files = t.attachments || [];
  if (!files.length) {
    att.innerHTML = "<p>Δεν υπάρχουν συνημμένα.</p>";
  } else {
    let html = "";
    for (let i = 0; i < files.length; i++) {
      html +=
        '<button class="btn btn-outline" onclick="viewAttachment(' +
        t.id + ", " + i + ')">Προβολή</button> ';
    }
    att.innerHTML = html;
  }

  const agent = isAgent();
  const resolution = t.resolution || "";
  document.getElementById("agentPanel").style.display = agent ? "" : "none";
  //Οι μη-αντιπρόσωποι βλέπουν το πλαίσιο resolution μόνο αν υπάρχει.
  document.getElementById("resolutionReadonly").style.display = agent ? "none" : resolution ? "" : "none";
  document.getElementById("commentBox").style.display = agent ? "" : "none";
  document.getElementById("detailResolution").textContent = resolution;

  if (agent) {
    document.getElementById("detailStatusInput").value = t.status || "open";
    document.getElementById("detailResolutionInput").value = resolution;
    document.getElementById("assignField").style.display = "";
    loadTechnicians(t.assigned_to_id);
  }

  loadComments(id);
  openModalById("detailOverlay");
}

//Γεμίζει το dropdown "ανάθεση σε τεχνικό" με όλους τους τεχνικούς.
function loadTechnicians(selectedId) {
  const select = document.getElementById("detailAssigneeInput");
  api("/api/users?role=technician")
    .then(function (res) {
      const technicians = res.data.users || [];
      let html = '<option value="">Χωρίς ανάθεση</option>';
      for (let i = 0; i < technicians.length; i++) {
        const tech = technicians[i];
        const sel = tech.id === Number(selectedId) ? " selected" : "";
        html +=
          '<option value="' + tech.id + '"' + sel + ">" +
          escapeHtml(tech.username) +
          "</option>";
      }
      select.innerHTML = html;
    })
    .catch(function () {
      select.innerHTML = '<option value="">Σφάλμα φόρτωσης</option>';
    });
}

//Αποθηκεύει τις αλλαγές του αντιπροσώπου σε status/resolution/assignment για ένα αίτημα.
function saveTicketChanges() {
  const id = document.getElementById("detailId").textContent;
  const payload = {
    status: document.getElementById("detailStatusInput").value,
    resolution: document.getElementById("detailResolutionInput").value,
  };
  if (isAgent()) {
    const assignVal = document.getElementById("detailAssigneeInput").value;
    payload.assigned_to = assignVal === "" ? null : Number(assignVal);
  }
  api("/api/tickets/" + id, { method: "PATCH", body: payload })
    .then(function (res) {
      if (res.status !== 200) {
        notify(errorText(res.data), "error");
        return;
      }
      ticketsById[id] = res.data.ticket;
      renderTicketInfo(ticketsById[id]);
      const resolution = ticketsById[id].resolution || "";
      document.getElementById("resolutionReadonly").style.display =
        isAgent() ? "none" : resolution ? "" : "none";
      notify("Οι αλλαγές αποθηκεύτηκαν.", "ok");
      loadTickets();
    })
    .catch(function () {
      notify("Σφάλμα δικτύου κατά την αποθήκευση.", "error");
    });
}

//Φορτώνει και εμφανίζει τα σχόλια για ένα αίτημα.
function loadComments(id) {
  const box = document.getElementById("detailComments");
  api("/api/tickets/" + id + "/comments")
    .then(function (res) {
      const comments = res.data.comments || [];
      if (!comments.length) {
        box.innerHTML = "<p>Δεν υπάρχουν σχόλια.</p>";
        return;
      }
      let html = "";
      for (let i = 0; i < comments.length; i++) {
        const c = comments[i];
        html +=
          '<div class="comment">' +
          "<div>" + escapeHtml(c.body) + "</div>" +
          '<div class="comment-meta">' + escapeHtml(c.author) + " (" + escapeHtml(c.author_role) + ") — " + escapeHtml(c.created_at) + "</div>" +
          "</div>";
      }
      box.innerHTML = html;
    })
    .catch(function () {
      box.innerHTML = "<p>Αδυναμία φόρτωσης σχολίων.</p>";
    });
}

//Αναρτά ένα νέο σχόλιο ως ο τρέχων αντιπρόσωπος.
function addComment() {
  const id = document.getElementById("detailId").textContent;
  const input = document.getElementById("commentInput");
  const body = input.value.trim();
  if (!body) {
    return;
  }
  api("/api/tickets/" + id + "/comments", { method: "POST", body: { body: body } })
    .then(function (res) {
      if (res.status !== 201) {
        notify(errorText(res.data), "error");
        return;
      }
      input.value = "";
      loadComments(id);
    })
    .catch(function () {
      notify("Σφάλμα δικτύου κατά την προσθήκη σχολίου.", "error");
    });
}

//Γεμίζει το <select> κατηγορίας στη φόρμα νέου αιτήματος.
function loadCategories() {
  api("/api/categories")
    .then(function (res) {
      const select = document.getElementById("category");
      const categories = res.data.categories || [];
      let html = '<option value="" disabled selected>Επιλέξτε…</option>';
      for (let i = 0; i < categories.length; i++) {
        const c = categories[i];
        html += '<option value="' + c.id + '">' + escapeHtml(c.name) + "</option>";
      }
      select.innerHTML = html;
    })
    .catch(function () {
      notify("Αδυναμία φόρτωσης κατηγοριών.", "error");
    });
}

//Ανοίγει το modal "νέου αιτήματος", επαναφέροντας πρώτα τη φόρμα.
function openCreateModal() {
  document.getElementById("createForm").reset();
  openModalById("createOverlay");
}

//Υποβάλλει ένα νέο αίτημα (με προαιρετική εικόνα) ως multipart/form-data.
function submitCreate(e) {
  e.preventDefault();
  const form = document.getElementById("createForm");
  const formData = new FormData(form);

  if (!formData.get("category_id")) {
    notify("Επιλέξτε κατηγορία.", "error");
    return;
  }
  if (!formData.get("description").trim()) {
    notify("Η περιγραφή είναι υποχρεωτική.", "error");
    return;
  }

  //Τηρεί το όριο 5 MB του backend ώστε να αποτύχουμε νωρίς αντί να αποτύχουμε μετά το upload.
  const fileInput = form.querySelector("#attachment");
  if (fileInput && fileInput.files && fileInput.files[0]) {
    if (fileInput.files[0].size > 5 * 1024 * 1024) {
      notify("Το αρχείο υπερβαίνει το μέγιστο μέγεθος (5MB).", "error");
      return;
    }
  }

  api("/api/tickets", { method: "POST", body: formData })
    .then(function (res) {
      if (res.status !== 201) {
        notify(errorText(res.data), "error");
        return;
      }
      closeModalById("createOverlay");
      notify("Το αίτημα υποβλήθηκε.", "ok");
      loadTickets();
    })
    .catch(function () {
      notify("Σφάλμα δικτύου κατά την υποβολή.", "error");
    });
}

//Ανοίγει τον προβολέα συνημμένων για το συνημμένο στο `index` του αιτήματος `id`.
//Το αρχείο ανακτάται μέσω του /api/uploads (το οποίο ελέγχει την ιδιοκτησία) και εμφανίζεται
//μέσω ενός blob URL ώστε η token-protected απόκριση να μπορεί να εμφανιστεί σε ένα <img>.
function viewAttachment(id, index) {
  const t = ticketsById[id];
  if (!t || !t.attachments || !t.attachments[index]) {
    notify("Το συνημμένο δεν βρέθηκε.", "error");
    return;
  }
  const filename = t.attachments[index].split("/").pop();
  const token = localStorage.getItem("token");
  fetch("/api/uploads/" + encodeURIComponent(filename), {
    headers: { Authorization: "Bearer " + token },
  })
    .then(function (res) {
      if (!res.ok) {
        notify("Σφάλμα φόρτωσης συνημμένου.", "error");
        return null;
      }
      return res.blob();
    })
    .then(function (blob) {
      if (!blob) {
        return;
      }
      //Ανακαλεί το προηγούμενο object URL ώστε να μην έχουμε διαρροή blob μνήμης. Το κάνουμε
      //πριν από τη δημιουργία του νέου (όχι στο img load) επειδή το ίδιο URL
      //χρησιμοποιείται και από το <img> και από το download <a> παρακάτω.
      if (attachmentObjUrl) {
        URL.revokeObjectURL(attachmentObjUrl);
      }
      attachmentObjUrl = URL.createObjectURL(blob);
      const img = document.getElementById("attachmentImg");
      img.src = attachmentObjUrl;
      const link = document.getElementById("attachmentDownload");
      link.href = attachmentObjUrl;
      link.download = filename;
      openModalById("attachmentOverlay");
    })
    .catch(function () {
      notify("Σφάλμα δικτύου.", "error");
    });
}
