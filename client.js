const inquiryForm = document.querySelector("#inquiry-form");
if (inquiryForm) {
  inquiryForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const isZh = document.body.dataset.lang === "zh";
    const formData = new FormData(inquiryForm);
    const payload = Object.fromEntries(formData.entries());
    if (payload.direction) {
      const prefix = isZh ? `来源方向：${payload.direction}` : `Source direction: ${payload.direction}`;
      payload.message = payload.message ? `${prefix}\n\n${payload.message}` : prefix;
    }
    const error = document.querySelector("#form-error");
    const result = document.querySelector("#proposal-result");
    error.textContent = "";

    const response = await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      error.textContent = isZh ? "提交失败，请检查必填信息。" : "Submission failed. Please check the required fields.";
      return;
    }

    const data = await response.json();
    result.innerHTML = `<pre>${escapeHtml(data.lead.proposal)}</pre>`;
    inquiryForm.reset();
  });
}

document.querySelectorAll(".lead-card").forEach((card) => {
  const select = card.querySelector(".stage-select");
  select.addEventListener("change", async () => {
    await fetch(`/api/leads/${card.dataset.leadId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage: select.value })
    });
  });
});

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
