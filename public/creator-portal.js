(() => {
  "use strict";

  const endpoint = "https://pivbzqbuukhgiujydyul.supabase.co/functions/v1/creator-portal";
  const loading = document.getElementById("creator-loading");
  const errorNode = document.getElementById("creator-error");
  const brief = document.getElementById("creator-brief");
  const form = document.getElementById("creator-form");
  const success = document.getElementById("creator-success");
  const submitButton = document.getElementById("creator-submit");

  function showError(message) {
    loading.hidden = true;
    errorNode.textContent = message;
    errorNode.hidden = false;
  }

  async function callApi(body) {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "The creator portal request failed.");
    return result;
  }

  function addSpec(parent, label, value) {
    if (value === null || value === undefined || value === "") return;
    const item = document.createElement("div");
    const term = document.createElement("dt");
    const detail = document.createElement("dd");
    term.textContent = label;
    detail.textContent = String(value);
    item.append(term, detail);
    parent.append(item);
  }

  async function start() {
    const token = window.location.hash.slice(1);
    // The token remains in the URL fragment only long enough to read it. It is
    // never sent in a request URL or Referer and is removed from browser history.
    window.history.replaceState(null, "", window.location.pathname);
    if (!/^[a-f0-9]{64}$/.test(token)) {
      showError("This creator invitation is missing or invalid. Ask the campaign owner for a new link.");
      return;
    }

    try {
      const data = await callApi({ action: "preview", token });
      document.getElementById("campaign-name").textContent = data.campaignName || "Campaign";
      document.getElementById("slot-name").textContent = data.slot?.name || "Requested deliverable";
      const specs = document.getElementById("slot-specs");
      addSpec(specs, "MEDIA KIND", data.slot?.kind);
      addSpec(specs, "REQUIRED FILES", data.slot?.requiredCount);
      addSpec(specs, "ASPECT RATIO", data.slot?.aspectRatio);
      if (data.slot?.minWidth && data.slot?.minHeight) {
        addSpec(specs, "MINIMUM DIMENSIONS", data.slot.minWidth + " × " + data.slot.minHeight);
      }
      if (data.slot?.minDurationSeconds !== null || data.slot?.maxDurationSeconds !== null) {
        const min = data.slot?.minDurationSeconds ?? "—";
        const max = data.slot?.maxDurationSeconds ?? "—";
        addSpec(specs, "DURATION RANGE", min + "–" + max + " seconds");
      }
      if (data.slot?.targetIntegratedLufs !== null && data.slot?.targetIntegratedLufs !== undefined) {
        addSpec(specs, "TARGET LOUDNESS", data.slot.targetIntegratedLufs + " LUFS");
      }
      if (data.slot?.maxSamplePeakDbfs !== null && data.slot?.maxSamplePeakDbfs !== undefined) {
        addSpec(specs, "MAX SAMPLE PEAK", data.slot.maxSamplePeakDbfs + " dBFS");
      }
      loading.hidden = true;
      brief.hidden = false;

      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (!form.reportValidity()) return;
        submitButton.disabled = true;
        submitButton.textContent = "Sending…";
        errorNode.hidden = true;
        const values = new FormData(form);
        const payload = {
          action: "submit",
          token,
          creatorName: String(values.get("creatorName") || ""),
          fileUrl: String(values.get("fileUrl") || ""),
          sourceProvider: String(values.get("sourceProvider") || ""),
          notes: String(values.get("notes") || ""),
          rightsAcknowledged: values.get("rightsAcknowledged") === "on",
        };
        try {
          const result = await callApi(payload);
          brief.hidden = true;
          success.hidden = false;
          document.getElementById("creator-success-message").textContent =
            result.message || "Your deliverable has been received.";
          document.getElementById("creator-receipt").textContent =
            "Receipt " + String(result.submissionId || "").slice(0, 8).toUpperCase();
        } catch (submissionError) {
          showError(submissionError instanceof Error ? submissionError.message : "Submission failed.");
          submitButton.disabled = false;
          submitButton.innerHTML = 'Send deliverable <span aria-hidden="true">↗</span>';
        }
      });
    } catch (previewError) {
      showError(previewError instanceof Error ? previewError.message : "This invitation could not be checked.");
    }
  }

  void start();
})();
