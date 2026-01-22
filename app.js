/* ---------- SIGNUP ---------- */
const signupForm = document.getElementById("signupForm");
if (signupForm) {
  signupForm.addEventListener("submit", function (e) {
    e.preventDefault();

    const nameInput = document.getElementById("name");
    const surnameInput = document.getElementById("surname");
    const emailInput = document.getElementById("email");
    const passwordInput = document.getElementById("password");

    const year = new Date().getFullYear().toString().slice(2);
    const id = year + Math.floor(10000 + Math.random() * 90000);

    const newUser = {
      id: id,
      name: nameInput.value,
      surname: surnameInput.value,
      email: emailInput.value,
      pass: passwordInput.value
    };

    // Get existing users array or create a new one
    let users = JSON.parse(localStorage.getItem("users")) || [];

    // Add the new user
    users.push(newUser);

    // Save back to localStorage
    localStorage.setItem("users", JSON.stringify(users));

    alert("✅ Signup successful!\nYour ID: " + id);
    window.location.href = "login.html";
  });
}

/* ---------- LOGIN ---------- */
const loginForm = document.getElementById("loginForm");
if (loginForm) {
  loginForm.addEventListener("submit", function (e) {
    e.preventDefault();

    const loginIdInput = document.getElementById("loginId");
    const loginPassInput = document.getElementById("loginPass");

    const id = loginIdInput.value;
    const pass = loginPassInput.value;

    // Get all users
    const users = JSON.parse(localStorage.getItem("users")) || [];

    // Find matching user
    const user = users.find(u => u.id === id && u.pass === pass);

    if (user) {
      localStorage.setItem("isLoggedIn", "true");
      localStorage.setItem("currentUser", JSON.stringify(user));
      window.location.href = "dashboard.html";
    } else {
      alert("❌ Incorrect ID or Password");
    }
  });
}

/* ---------- DASHBOARD PROTECTION ---------- */
const userData = document.getElementById("userData");
if (userData) {
  if (localStorage.getItem("isLoggedIn") !== "true") {
    window.location.href = "login.html";
  } else {
    const user = JSON.parse(localStorage.getItem("currentUser"));
    userData.textContent = `${user.name} ${user.surname} | ${user.id}`;
  }
}

/* ---------- LOGOUT ---------- */
function logout() {
  localStorage.removeItem("isLoggedIn");
  localStorage.removeItem("currentUser");
  window.location.href = "login.html";
}

/* ---------- DASHBOARD → QUIZ ---------- */
function goToQuiz(lang) {
  localStorage.setItem("lang", lang);
  window.location.href = "quiz.html";
}

/* ---------- SCORES DATA STRUCTURE ----------
Example structure stored in localStorage:
scores = {
  "HTML": [{"userId":"21012345","score":18,"date":"2026-01-20"}, ...],
  "CSS": [...],
  ...
}
-------------------------------------------*/

/* ---------- VIEW SCOREBOARD ---------- */
function viewScoreboard() {
  const allScores = JSON.parse(localStorage.getItem("scores")) || {};
  const scoreOutput = document.getElementById("scoreOutput");

  if (!scoreOutput) return;

  if (Object.keys(allScores).length === 0) {
    scoreOutput.innerHTML = "<p>No scores available yet.</p>";
    return;
  }

  let html = "<h3>Scoreboard (All Learners)</h3>";
  for (let lang in allScores) {
    html += `<h4>${lang}</h4><ul>`;
    allScores[lang]
      .sort((a,b) => b.score - a.score) // sort descending
      .forEach(entry => {
        const user = JSON.parse(localStorage.getItem("users"))?.find(u => u.id === entry.userId);
        const name = user ? user.name : "Unknown";
        html += `<li>${name} (${entry.userId}) - ${entry.score} / 20 (${entry.date})</li>`;
      });
    html += "</ul>";
  }

  scoreOutput.innerHTML = html;
}

/* ---------- WEEKLY SCORE ---------- */
function weeklyScore() {
  const currentUser = JSON.parse(localStorage.getItem("currentUser"));
  const allScores = JSON.parse(localStorage.getItem("scores")) || {};
  const scoreOutput = document.getElementById("scoreOutput");

  if (!currentUser || !scoreOutput) return;

  const today = new Date();
  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(today.getDate() - 7);

  let html = `<h3>Your Weekly Scores (${currentUser.name})</h3>`;

  let hasScores = false;
  for (let lang in allScores) {
    const weekly = allScores[lang].filter(s => s.userId === currentUser.id && new Date(s.date) >= oneWeekAgo);
    if (weekly.length > 0) {
      hasScores = true;
      html += `<h4>${lang}</h4><ul>`;
      weekly.forEach(entry => {
        html += `<li>${entry.score} / 20 (${entry.date})</li>`;
      });
      html += "</ul>";
    }
  }

  if (!hasScores) html += "<p>No scores this week.</p>";

  scoreOutput.innerHTML = html;
}

/* ---------- ADD SCORE FUNCTION (call this after quiz ends) ---------- */
function saveScore(lang, score) {
  const currentUser = JSON.parse(localStorage.getItem("currentUser"));
  if (!currentUser) return;

  const allScores = JSON.parse(localStorage.getItem("scores")) || {};
  if (!allScores[lang]) allScores[lang] = [];

  allScores[lang].push({
    userId: currentUser.id,
    score: score,
    date: new Date().toISOString().split("T")[0] // YYYY-MM-DD
  });

  localStorage.setItem("scores", JSON.stringify(allScores));
}

/* ---------- QUIZ PAGE ---------- */
const quizTitle = document.getElementById("quizTitle");
const quizArea = document.getElementById("quizArea");
const limitInput = document.getElementById("qNum");

// Show the language in the heading immediately on page load
document.addEventListener("DOMContentLoaded", () => {
  const lang = localStorage.getItem("lang");

  if (!lang) {
    // If no language selected, redirect to dashboard after showing message
    quizTitle.innerText = "⚠️ No language selected. Redirecting...";
    setTimeout(() => window.location.href = "dashboard.html", 2000);
    return;
  }

  // Show heading with selected language
  quizTitle.innerText = `WELCOME TO ${lang.toUpperCase()} QUIZ`;

  // Optional: Set default number of questions based on availability
  const allQuestions = JSON.parse(localStorage.getItem("quizQuestions"));
  if (allQuestions && allQuestions[lang]) {
    limitInput.value = Math.min(limitInput.value, allQuestions[lang].length);
  }
});

function loadQuiz() {
  if (!quizTitle || !quizArea) return;

  const lang = localStorage.getItem("lang");

  const allQuestions = JSON.parse(localStorage.getItem("quizQuestions"));
  if (!allQuestions || !allQuestions[lang]) {
    quizArea.innerHTML = `<p style="color:red">No questions available for ${lang}</p>`;
    return;
  }

  const limit = parseInt(limitInput.value);

  quizArea.innerHTML = ""; // clear previous quiz

  const shuffled = [...allQuestions[lang]].sort(() => 0.5 - Math.random());
  const selected = shuffled.slice(0, limit);

  selected.forEach((q, i) => {
    quizArea.innerHTML += `
      <div class="question">
        <p>${i + 1}. ${q.question}</p>
        ${q.options.map((opt, idx) =>
          `<button onclick="checkAnswer(this, ${idx}, ${q.correct})">${opt}</button>`
        ).join("")}
        <div class="feedback"></div>
      </div>
      <hr>
    `;
  });
}

function checkAnswer(btn, selected, correct) {
  const container = btn.parentElement;
  const feedback = container.querySelector(".feedback");
  const buttons = container.querySelectorAll("button");

  buttons.forEach(b => b.disabled = true);

  if (selected === correct) {
    feedback.innerHTML = `<span style="color:blue">Correct!</span>`;
  } else {
    feedback.innerHTML = `<span style="color:red">Wrong!</span> | Correct: ${buttons[correct].innerText}`;
  }
}



// ADMIN Elements
let adminPassInput, adminLoginBox, adminPanelDiv, languageSelect, questionInputArea, loginBtn, uploadBtn, logoutBtn;

document.addEventListener("DOMContentLoaded", () => {
  // Get all elements
  adminPassInput = document.getElementById("adminPass");
  adminLoginBox = document.getElementById("adminLoginBox");
  adminPanelDiv = document.getElementById("adminPanel");
  languageSelect = document.getElementById("language");
  questionInputArea = document.getElementById("questionInput");

  loginBtn = document.getElementById("adminLoginBtn");
  uploadBtn = document.getElementById("uploadBtn");
  logoutBtn = document.getElementById("logoutBtn");

  // If already logged in, show panel
  if (localStorage.getItem("isAdmin") === "true") {
    adminLoginBox.style.display = "none";
    adminPanelDiv.style.display = "block";
  }

  // Attach button events
  loginBtn.addEventListener("click", adminLogin);
  uploadBtn.addEventListener("click", uploadQuestions);
  logoutBtn.addEventListener("click", logoutAdmin);
});

// Admin login function
function adminLogin() {
  if (adminPassInput.value === "Lethabo123") {
    localStorage.setItem("isAdmin", "true");
    adminLoginBox.style.display = "none";
    adminPanelDiv.style.display = "block";
    alert("✅ Admin logged in");
  } else {
    alert("❌ Wrong password");
  }
}

// Admin logout function
function logoutAdmin() {
  localStorage.removeItem("isAdmin");
  adminPassInput.value = "";
  adminPanelDiv.style.display = "none";
  adminLoginBox.style.display = "block";
  alert("Admin logged out");
}

// Upload questions function
function uploadQuestions() {
  try {
    const lang = languageSelect.value;
    const data = JSON.parse(questionInputArea.value);

    if (!Array.isArray(data)) throw "Questions must be an array";

    for (let q of data) {
      if (!q.question || !Array.isArray(q.options) || typeof q.correct !== "number") {
        throw "Invalid question format";
      }
    }

    const allQuestions = JSON.parse(localStorage.getItem("quizQuestions")) || {};
    allQuestions[lang] = data;
    localStorage.setItem("quizQuestions", JSON.stringify(allQuestions));

    alert(`✅ Questions uploaded successfully for ${lang}`);
    questionInputArea.value = "";
  } catch (err) {
    alert("❌ Error: " + err);
  }
}
