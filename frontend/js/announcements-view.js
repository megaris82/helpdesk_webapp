//Λογική για το announcements-view.html: λίστα ανακοινώσεων μόνο για ανάγνωση για όλους τους χρήστες.

//Ανακατεύθυνση στη σελίδα σύνδεσης αν δεν υπάρχει ταυτοποίηση· λήψη του αντικειμένου χρήστη.
const user = requireAuth();

if (user) {
  mountNav(user);
  loadAnnouncements();
}

//Φόρτωση και απόδοση όλων των ανακοινώσεων (χωρίς ενέργειες επεξεργασίας/διαγραφής σε αυτή τη σελίδα).
function loadAnnouncements() {
  api("/api/announcements")
    .then(function (res) {
      const list = document.getElementById("announcementList");
      const announcements = res.data.announcements || [];
      if (!announcements.length) {
        list.innerHTML = "<p>Δεν υπάρχουν ανακοινώσεις.</p>";
        return;
      }
      let html = "";
      for (let i = 0; i < announcements.length; i++) {
        const a = announcements[i];
        html +=
          '<article class="card" id="announcement-' + a.id + '">' +
          "<h3>" + escapeHtml(a.title) + "</h3>" +
          "<p>" + escapeHtml(a.body) + "</p>" +
          "<small>" + escapeHtml(a.created_by) + " — " + escapeHtml(a.created_at) + "</small>" +
          "</article>";
      }
      list.innerHTML = html;
    })
    .catch(function () {
      notify("Αδυναμία φόρτωσης ανακοινώσεων.", "error");
    });
}
