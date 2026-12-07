// =============================================================
// 3.06 Reviews: Maman Café
// =============================================================

const API = "https://script.google.com/macros/s/AKfycbxzcYc8-DUx68u_T8ZfsmCnWpxHuY10h0hfEPuQAdOSUg6SCLpq9xuyXZ2kG364fX-H/exec";

const form = document.getElementById("review-form");
const submitButton = document.getElementById("submit-button");
const message = document.getElementById("message");
const reviewsBox = document.getElementById("reviews");
const summary = document.getElementById("summary");


// ---------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------

// Anyone can type anything into the form, even HTML tags.
// clean() turns < and > into plain text so tags can't run on our page.
function clean(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

// 4 becomes "★★★★☆"
function stars(rating) {
  const count = Math.min(5, Math.max(0, Math.round(rating) || 0));
  return "★".repeat(count) + "☆".repeat(5 - count);
}

function showMessage(text, type) {
  message.textContent = text;
  message.className = "message " + type;   // "success" or "error"
}


// ---------------------------------------------------------------
// STEP 1: GET the reviews
// ---------------------------------------------------------------

async function loadReviews() {
  const response = await fetch(API);
  if (!response.ok) {
    throw new Error("HTTP error " + response.status);
  }
  return await response.json();
}

// ---------------------------------------------------------------
// STEP 2: show the reviews on the page
// ---------------------------------------------------------------

function showReviews(reviews) {
  if (reviews.length === 0) {
    summary.textContent = "";
    reviewsBox.innerHTML = "No reviews yet. Be the first to leave one!";
    return;
  }

  let total = 0;
  reviews.forEach(function (review) {
    total = total + review.rating;
  });

  const average = (total / reviews.length).toFixed(1);
  summary.textContent = average + " out of 5 | " + "Out of " + reviews.length + " reviews";

  let html = "";
  reviews.forEach(function (review) {
    html += `
      <article class="review">
        <h3> ${clean(review.name)}</h3>
        <span class="stars" aria-label="${review.rating} out of 5 stars">
          ${stars(review.rating)}</span>
        <p> ${clean(review.comment)} </p>
        <p class="date"> ${clean(review.date)} </p>
      </article>`;
  });

  reviewsBox.innerHTML = html;
}

async function startReviews() {
  reviewsBox.innerHTML = "Loading reviews...";
  try {
    const reviews = await loadReviews();
    showReviews(reviews);
  } catch (error) {
    console.log(error);
    reviewsBox.innerHTML = "Sorry, we couldn't load the reviews. Please try again later.";
  }
}


// ---------------------------------------------------------------
// STEP 3: POST one new review
// ---------------------------------------------------------------

async function sendReview(review) {
  const response = await fetch(API, {
    method: "POST",
    body: JSON.stringify(review),
  });
  if (!response.ok) {
    throw new Error("HTTP error " + response.status);
  }
  const reply = await response.json();

  if (reply.result !== "success") {
    throw new Error(reply.message || "The sheet returned an error. Please try again later.");
  }
}

// ---------------------------------------------------------------
// STEP 4: the form: check it, send it, then GET the list again
// ---------------------------------------------------------------

async function postReview(event) {
  event.preventDefault();
  const review = {
    name: document.getElementById("name").value.trim(),
    rating: document.getElementById("rating").value,
    comment: document.getElementById("comment").value.trim(),
  };

  if (review.name === "" || review.comment === "") {
    showMessage("Please fill in your name and comment.", "error");
    return;
  }

  if (review.rating === "") {
    showMessage("Please select a rating.", "error");
    return;
  }

  submitButton.disabled = true;
  showMessage("Sending your review...", "");

  try {
    await sendReview(review);
    showMessage("Thanks, " + review.name + "! Your review has been submitted.", "success");
    form.reset();
    await startReviews();
  } catch (error) {
    console.error(error);
    showMessage("Something went wrong. Your review did not post. Please try again later.", "error");
  }
  submitButton.disabled = false;
}


// ---------------------------------------------------------------
// Start it up
// ---------------------------------------------------------------
startReviews();
form.addEventListener("submit", postReview);


// =============================================================
// NEW: navbar + interactive coffee cup
// =============================================================

// --- Navbar: shadow when scrolled, mobile menu toggle ---
const navbar = document.getElementById("navbar");
const navToggle = document.getElementById("nav-toggle");
const navLinks = document.getElementById("nav-links");

window.addEventListener("scroll", function () {
  navbar.classList.toggle("scrolled", window.scrollY > 20);
});

navToggle.addEventListener("click", function () {
  const open = navLinks.classList.toggle("open");
  navToggle.setAttribute("aria-expanded", open);
});

navLinks.querySelectorAll("a").forEach(function (link) {
  link.addEventListener("click", function () {
    navLinks.classList.remove("open");
    navToggle.setAttribute("aria-expanded", "false");
  });
});

// --- Coffee cup: tilts toward your mouse, click to sip, refills when empty ---
const cupStage = document.getElementById("cup-stage");
const coffee = document.getElementById("coffee");
const steam = document.getElementById("steam");
const cupHint = document.getElementById("cup-hint");

let sips = 0;
const MAX_SIPS = 3;
const SIP_DEPTH = 34;   // how far the coffee drops each sip
const hintLines = ["Mmm, delicious!", "So cozy…", "Almost empty!"];

cupStage.addEventListener("mousemove", function (event) {
  const box = cupStage.getBoundingClientRect();
  const x = (event.clientX - box.left) / box.width - 0.5;
  const y = (event.clientY - box.top) / box.height - 0.5;
  cupStage.style.transform =
    "perspective(700px) rotateY(" + (x * 18) + "deg) rotateX(" + (-y * 14) + "deg) scale(1.03)";
});

cupStage.addEventListener("mouseleave", function () {
  cupStage.style.transform = "";
});

cupStage.addEventListener("click", function () {
  // restart the little "sip" tilt animation
  cupStage.classList.remove("sip");
  void cupStage.offsetWidth;
  cupStage.classList.add("sip");

  if (sips < MAX_SIPS) {
    sips++;
    coffee.style.transform = "translateY(" + (sips * SIP_DEPTH) + "px)";
    cupHint.textContent = sips === MAX_SIPS ? "Empty! Tap to refill ☕" : hintLines[sips - 1];
    if (sips === MAX_SIPS) {
      steam.classList.add("off");
    }
  } else {
    sips = 0;
    coffee.style.transform = "translateY(0px)";
    steam.classList.remove("off");
    cupHint.textContent = "Fresh cup! Tap to sip ☕";
  }
});
