//Λογική για το categories.html: διαχείριση κατηγοριών από διαχειριστή (λίστα, δημιουργία, επεξεργασία,
//διαγραφή) με επίπεδο προτεραιότητας.

//Μόνο διαχειριστές μπορούν να ανοίξουν αυτή τη σελίδα· το requireAuth απομακρύνει όλους τους άλλους.
const user = requireAuth(["admin"]);

if (user) {
  mountNav(user);
  loadCategories();
}

//Φόρτωση κατηγοριών από το API και απόδοση του πίνακα.
function loadCategories() {
  api("/api/categories")
    .then(function (res) {
      const rows = document.getElementById("categoryRows");
      const categories = res.data.categories || [];
      if (!categories.length) {
        rows.innerHTML = '<tr><td colspan="4">Δεν υπάρχουν κατηγορίες.</td></tr>';
        return;
      }
      let html = "";
      for (let i = 0; i < categories.length; i++) {
        const c = categories[i];
        //Το κουμπί επεξεργασίας περνάει το τρέχον όνομα και προτεραιότητα απευθείας στο
        //onclick. Το όνομα γίνεται escape και τα single quotes κωδικοποιούνται ώστε το
        //JS string literal να μην σπάσει.
        html +=
          "<tr>" +
          "<td>" + c.id + "</td>" +
          "<td>" + escapeHtml(c.name) + "</td>" +
          "<td>" + escapeHtml(c.priority) + "</td>" +
          '<td class="actions">' +
          '<button class="btn btn-outline" onclick="editCategory(' +
          c.id + ",'" + escapeHtml(c.name).replace(/'/g, "&#39;") + "','" + c.priority +
          "')\">Επεξεργασία</button> " +
          '<button class="btn btn-danger" onclick="deleteCategory(' + c.id + ')">Διαγραφή</button>' +
          "</td>" +
          "</tr>";
      }
      rows.innerHTML = html;
    })
    .catch(function () {
      notify("Αδυναμία φόρτωσης κατηγοριών.", "error");
    });
}

//Επαναφορά της φόρμας του πλαϊνού πάνελ για δημιουργία νέας κατηγορίας.
function openCategoryModal() {
  document.getElementById("categoryModalTitle").textContent = "Νέα Κατηγορία";
  document.getElementById("categoryId").value = "";
  document.getElementById("name").value = "";
  document.getElementById("priority").value = "medium";
  document.getElementById("name").focus();
}

//Άνοιγμα του διαλόγου επεξεργασίας για μια κατηγορία (οι τιμές έρχονται από τη γραμμή του πίνακα).
function editCategory(id, name, priority) {
  document.getElementById("editCategoryId").value = id;
  document.getElementById("editName").value = name;
  document.getElementById("editPriority").value = priority;
  openModalById("categoryEditOverlay");
}

//Αποθήκευση επεξεργασμένης κατηγορίας μέσω PUT.
function saveCategoryEdit(e) {
  e.preventDefault();
  const id = document.getElementById("editCategoryId").value;
  const payload = {
    name: document.getElementById("editName").value,
    priority: document.getElementById("editPriority").value,
  };

  api("/api/categories/" + id, { method: "PUT", body: payload })
    .then(function (res) {
      if (res.status !== 200) {
        notify(errorText(res.data), "error");
        return;
      }
      closeModalById("categoryEditOverlay");
      notify("Αποθηκεύτηκε.", "ok");
      loadCategories();
    })
    .catch(function () {
      notify("Σφάλμα δικτύου.", "error");
    });
}

//Δημιουργία νέας κατηγορίας (η φόρμα του πλαϊνού πάνελ υποβάλλεται εδώ). Αν το categoryId
//έχει οριστεί κάνει PUT αντί για αυτό, ώστε η ίδια φόρμα να μπορεί να επεξεργάζεται επίσης.
function saveCategory(e) {
  e.preventDefault();
  const id = document.getElementById("categoryId").value;
  const payload = {
    name: document.getElementById("name").value,
    priority: document.getElementById("priority").value,
  };
  const path = id ? "/api/categories/" + id : "/api/categories";
  const method = id ? "PUT" : "POST";

  api(path, { method: method, body: payload })
    .then(function (res) {
      if (res.status !== 200 && res.status !== 201) {
        notify(errorText(res.data), "error");
        return;
      }
      notify("Αποθηκεύτηκε.", "ok");
      openCategoryModal();
      loadCategories();
    })
    .catch(function () {
      notify("Σφάλμα δικτύου.", "error");
    });
}

//Διαγραφή κατηγορίας μετά από επιβεβαίωση.
function deleteCategory(id) {
  confirmDialog("Διαγραφή κατηγορίας;", function () {
    api("/api/categories/" + id, { method: "DELETE" })
      .then(function (res) {
        if (res.status !== 200) {
          notify(errorText(res.data), "error");
          return;
        }
        loadCategories();
      })
      .catch(function () {
        notify("Σφάλμα δικτύου.", "error");
      });
  });
}
