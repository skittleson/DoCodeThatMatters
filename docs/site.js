let contactInFlight = false;
let contactEmail = "";
let contactMessage = "";

async function fetchContactRelay(form) {
  const honeypot = form.querySelector('input[name="company"]');
  if (honeypot && honeypot.value) return;
  if (contactInFlight) return;
  const dialog = document.getElementById("contactConfirm");
  if (dialog.open) return;
  contactEmail = form.querySelector("#emailFormControlInput").value;
  contactMessage = form.querySelector("#messageFormControlInput").value;
  document.getElementById("contactConfirmEmail").textContent = contactEmail;
  document.getElementById("contactConfirmPreview").textContent = contactMessage;
  dialog.showModal();
}

async function sendContact() {
  const formElement = document.querySelector("#messageForm");
  const submitButton = formElement.querySelector("input[type=submit]");
  const thankYouElement = document.querySelector("#contactThankYou");
  const errorElement = document.querySelector("#contactError");
  const errorDetailElement = document.querySelector("#contactErrorDetail");
  const yesBtn = document.getElementById("contactConfirmYes");
  const noBtn = document.getElementById("contactConfirmNo");
  if (contactInFlight) return;
  contactInFlight = true;
  yesBtn.disabled = true;
  noBtn.disabled = true;
  submitButton.disabled = true;
  document.getElementById("contactConfirm").close();
  errorElement?.classList.add("hidden");
  try {
    const response = await postToForms("contact", { email: contactEmail, message: contactMessage });
    if (response.success) {
      formElement.hidden = true;
      thankYouElement?.classList.remove("hidden");
      return;
    }
    if (errorDetailElement) errorDetailElement.textContent = response.errorMsg;
    errorElement?.classList.remove("hidden");
  } catch (error) {
    if (errorDetailElement) errorDetailElement.textContent = "Unable to send message.";
    errorElement?.classList.remove("hidden");
    console.log(error);
  } finally {
    contactInFlight = false;
    submitButton.disabled = false;
    yesBtn.disabled = false;
    noBtn.disabled = false;
  }
}

document.getElementById("contactConfirmYes").addEventListener("click", sendContact);
document.getElementById("contactConfirmNo").addEventListener("click", function () {
  document.getElementById("contactConfirm").close();
});
