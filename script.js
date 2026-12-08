
// =============================================================
// MAMAN CAFÉ — GOOGLE SHEETS REVIEW SYSTEM
// =============================================================

const API = "https://script.google.com/macros/s/AKfycbyeBel6ADRnDH4pjRlO6IYWZhYJDO9vBR8o3iKrH2yek9iw-9GFW9dY9IjO6hGiipmDSQ/exec";


// =============================================================
// 1. GET HTML ELEMENTS
// =============================================================

const form = document.getElementById("review-form");
const submitButton = document.getElementById("submit-button");
const message = document.getElementById("message");
const reviewsBox = document.getElementById("reviews");
const summary = document.getElementById("summary");


// =============================================================
// 2. HELPER FUNCTIONS
// =============================================================

function clean(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function stars(rating) {
  const number = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));
  return "★".repeat(number) + "☆".repeat(5 - number);
}

function showMessage(text, type = "") {
  if (!message) return;

  message.textContent = text;
  message.className = "message " + type;
}


// =============================================================
// 3. GET REVIEWS FROM GOOGLE SHEETS
// =============================================================

async function loadReviews() {

  const response = await fetch(API + "?refresh=" + Date.now());

  if (!response.ok) {
    throw new Error("Google Sheets returned error " + response.status);
  }

  const reviews = await response.json();

  if (!Array.isArray(reviews)) {
    throw new Error("The Google Sheet did not return a list of reviews.");
  }

  return reviews;
}


// =============================================================
// 4. DISPLAY REVIEWS
// =============================================================

function showReviews(reviews) {

  if (!reviewsBox) return;

  if (!reviews.length) {
    if (summary) summary.textContent = "";

    reviewsBox.textContent =
      "No reviews yet. Be the first to leave one!";

    return;
  }

  let total = 0;
  let html = "";

  reviews.forEach(function(review) {

    const name = review.name ?? review.Name ?? "Guest";
    const rating = Number(review.rating ?? review.Rating ?? 0);
    const comment = review.comment ?? review.Comment ?? "";
    const source = review.source ?? review.Source ?? "";
    const date = review.date ?? review.Date ?? "";

    total += rating;

    html += `
      <article class="review">

        <h3>${clean(name)}</h3>

        <span class="stars" aria-label="${rating} out of 5 stars">
          ${stars(rating)}
        </span>

        <p>${clean(comment)}</p>

        ${String(source).trim() ? `
          <p class="source">
            <strong>How did you hear about us?</strong>
            <span>${clean(source)}</span>
          </p>
        ` : ""}

        <p class="date">${clean(date)}</p>

      </article>
    `;
  });

  const average = (total / reviews.length).toFixed(1);

  if (summary) {
    summary.textContent =
      average + " out of 5 | Out of " +
      reviews.length + " reviews";
  }

  reviewsBox.innerHTML = html;
}


// =============================================================
// 5. LOAD REVIEWS AND SHOW ERRORS ON THE WEBSITE
// =============================================================

async function startReviews() {

  if (!reviewsBox) return;

  reviewsBox.textContent = "Loading reviews...";

  try {

    const reviews = await loadReviews();

    showReviews(reviews);

  } catch (error) {

    console.error(error);

    if (summary) summary.textContent = "";

    reviewsBox.textContent =
      "We couldn't load your reviews. Error: " + error.message;

  }
}


// =============================================================
// 6. SEND REVIEW TO GOOGLE SHEETS
// =============================================================

async function sendReview(review) {

  const response = await fetch(API, {
    method: "POST",
    headers: {
      "Content-Type": "text/plain;charset=utf-8"
    },
    body: JSON.stringify(review)
  });

  if (!response.ok) {
    throw new Error("Submission error " + response.status);
  }

  const result = await response.json();

  if (result.result !== "success") {
    throw new Error(result.message || "Google Sheets could not save the review.");
  }
}


// =============================================================
// 7. REVIEW FORM
// =============================================================

if (form) {

  form.addEventListener("submit", async function(event) {

    event.preventDefault();

    const review = {
      name: document.getElementById("name").value.trim(),
      rating: document.getElementById("rating").value,
      source: document.getElementById("source").value,
      comment: document.getElementById("comment").value.trim()
    };

    // Validate name and comment.
    if (!review.name || !review.comment) {
      showMessage("Please fill in your name and comment.", "error");
      return;
    }

    // Validate rating.
    if (!review.rating) {
      showMessage("Please select a rating.", "error");
      return;
    }

    // Validate source.
    if (!review.source) {
      showMessage("Please tell us how you heard about us.", "error");
      return;
    }

    if (submitButton) {
      submitButton.disabled = true;
    }

    showMessage("Sending your review...", "");

    try {

      await sendReview(review);

      showMessage(
        "Thank you, " + review.name + "! Your review has been submitted.",
        "success"
      );

      form.reset();

      // Reload the guestbook, including the new review.
      await startReviews();

    } catch (error) {

      console.error(error);

      showMessage(
        "Your review could not be submitted: " + error.message,
        "error"
      );

    } finally {

      if (submitButton) {
        submitButton.disabled = false;
      }

    }

  });

} else {

  console.error("The review form was not found in the HTML.");

}


// =============================================================
// 8. START THE WEBSITE
// =============================================================

startReviews();
