/* Varun Autoz Spa - vehicle-condition workbench, local-only summary */
(function () {
  "use strict";

  var form = document.getElementById("condition-form");
  if (!form) return;

  var dateInput = document.getElementById("visit-date");
  var dateError = document.getElementById("date-error");
  var vehicleInput = document.getElementById("vehicle");
  var stageNote = document.querySelector("[data-stage-note]");
  var summaryNote = document.querySelector("[data-summary-note]");
  var summaryCard = document.querySelector(".summary");
  var resetButton = document.querySelector("[data-reset]");
  var submitButton = form.querySelector('button[type="submit"]');
  var fallbackNote = document.querySelector("[data-js-fallback]");

  var summary = {
    mode: document.querySelector('[data-summary="mode"]'),
    areas: document.querySelector('[data-summary="areas"]'),
    severity: document.querySelector('[data-summary="severity"]'),
    vehicle: document.querySelector('[data-summary="vehicle"]'),
    date: document.querySelector('[data-summary="date"]')
  };

  var groups = {
    Interior: {
      name: "interiorArea",
      error: document.getElementById("interior-error"),
      empty: "Choose at least one interior area to assess.",
      stage: "Cabin areas light up on the diagram as you choose them."
    },
    Exterior: {
      name: "exteriorArea",
      error: document.getElementById("exterior-error"),
      empty: "Choose at least one exterior area to assess.",
      stage: "Exterior areas light up on the diagram as you choose them."
    },
    Paint: {
      name: "paintPanel",
      error: document.getElementById("paint-error"),
      empty: "Choose at least one paint panel to assess.",
      stage: "Paint panels light up on the diagram as you choose them."
    }
  };

  var today = startOfDay(new Date());
  var maxDate = new Date(today.getFullYear() + 2, today.getMonth(), today.getDate());
  dateInput.min = toISODate(today);
  dateInput.max = toISODate(maxDate);

  document.querySelectorAll(".error").forEach(function (node) {
    node.setAttribute("role", "alert");
  });

  function startOfDay(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  function toISODate(date) {
    return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
  }

  function parseISODate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    var parts = value.split("-").map(Number);
    var date = new Date(parts[0], parts[1] - 1, parts[2]);
    if (date.getFullYear() !== parts[0] || date.getMonth() !== parts[1] - 1 || date.getDate() !== parts[2]) return null;
    return startOfDay(date);
  }

  function formatDate(date) {
    var weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    var months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return weekdays[date.getDay()] + ", " + date.getDate() + " " + months[date.getMonth()] + " " + date.getFullYear();
  }

  function modeValue() {
    var checked = form.querySelector('input[name="mode"]:checked');
    return checked ? checked.value : "Exterior";
  }

  function severityValue() {
    var checked = form.querySelector('input[name="severity"]:checked');
    return checked ? checked.value : "Not sure yet";
  }

  function areaInputs(mode) {
    return Array.prototype.slice.call(form.querySelectorAll('input[name="' + groups[mode].name + '"]'));
  }

  function selectedAreas(mode) {
    return areaInputs(mode).filter(function (input) { return input.checked; }).map(function (input) { return input.value; });
  }

  function setError(errorNode, message, inputs) {
    inputs.forEach(function (input) {
      if (message) input.setAttribute("aria-invalid", "true");
      else input.removeAttribute("aria-invalid");
    });
    if (message) {
      errorNode.textContent = message;
      errorNode.hidden = false;
    } else {
      errorNode.textContent = "";
      errorNode.hidden = true;
    }
  }

  function setDateError(message) {
    if (message) {
      dateError.textContent = message;
      dateError.hidden = false;
      dateInput.setAttribute("aria-invalid", "true");
    } else {
      dateError.textContent = "";
      dateError.hidden = true;
      dateInput.removeAttribute("aria-invalid");
    }
  }

  function validateDate(report) {
    if (!dateInput.value) {
      if (report) setDateError("");
      return true;
    }
    var parsed = parseISODate(dateInput.value);
    var message = "";
    if (!parsed) message = "Enter a valid calendar date.";
    else if (parsed < today) message = "Choose today or a later date.";
    else if (parsed > maxDate) message = "Choose a date within the next two years.";
    if (report || message) setDateError(message);
    return !message;
  }

  function applyMode(mode, focusArea) {
    Object.keys(groups).forEach(function (key) {
      var active = key === mode;
      var fieldset = form.querySelector('[data-area-group="' + key + '"]');
      fieldset.hidden = !active;
      areaInputs(key).forEach(function (input) {
        input.disabled = !active;
      });
      setError(groups[key].error, "", areaInputs(key));
    });
    stageNote.textContent = groups[mode].stage;
    updateSummary();
    if (focusArea) {
      var first = areaInputs(mode)[0];
      if (first) first.focus();
    }
  }

  function updateDiagram() {
    document.querySelectorAll("[data-panel]").forEach(function (panel) {
      panel.classList.remove("is-on");
    });
    areaInputs(modeValue()).forEach(function (input) {
      if (!input.checked) return;
      document.querySelectorAll('[data-panel="' + input.value + '"]').forEach(function (panel) {
        panel.classList.add("is-on");
      });
    });
  }

  function updateSummary() {
    var mode = modeValue();
    summary.mode.textContent = mode;

    var areas = selectedAreas(mode);
    if (areas.length) {
      summary.areas.textContent = areas.join(", ");
      summary.areas.classList.remove("is-empty");
    } else {
      summary.areas.textContent = "Nothing marked";
      summary.areas.classList.add("is-empty");
    }

    summary.severity.textContent = severityValue();

    if (vehicleInput.value.trim()) {
      summary.vehicle.textContent = vehicleInput.value.trim();
      summary.vehicle.classList.remove("is-empty");
    } else {
      summary.vehicle.textContent = "Not given";
      summary.vehicle.classList.add("is-empty");
    }

    var parsed = parseISODate(dateInput.value);
    if (parsed) {
      summary.date.textContent = formatDate(parsed);
      summary.date.classList.remove("is-empty");
    } else {
      summary.date.textContent = "Not given";
      summary.date.classList.add("is-empty");
    }
  }

  form.querySelectorAll('input[name="mode"]').forEach(function (radio) {
    radio.addEventListener("change", function () {
      applyMode(radio.value);
      summaryNote.textContent = "Choose an assessment and mark the condition to build a sample.";
      summaryCard.removeAttribute("data-state");
    });
  });

  form.querySelectorAll('[data-area-group] input[type="checkbox"]').forEach(function (input) {
    input.addEventListener("change", function () {
      var mode = modeValue();
      setError(groups[mode].error, "", areaInputs(mode));
      updateDiagram();
      updateSummary();
    });
  });

  form.querySelectorAll('input[name="severity"]').forEach(function (radio) {
    radio.addEventListener("change", updateSummary);
  });

  vehicleInput.addEventListener("input", updateSummary);

  dateInput.addEventListener("input", function () {
    validateDate(true);
    updateSummary();
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var mode = modeValue();
    var areas = selectedAreas(mode);
    var areasOK = areas.length > 0;
    if (!areasOK) setError(groups[mode].error, groups[mode].empty, areaInputs(mode));
    var dateOK = validateDate(true);

    if (!areasOK) {
      var first = areaInputs(mode)[0];
      if (first) first.focus();
      return;
    }
    if (!dateOK) {
      dateInput.focus();
      return;
    }

    summaryNote.textContent =
      "Sample summary prepared locally. Not a quote. Nothing was sent, booked or priced. The studio confirms inspection, treatment and visit details.";
    summaryCard.setAttribute("data-state", "complete");
  });

  if (resetButton) {
    resetButton.addEventListener("click", function () {
      form.reset();
      Object.keys(groups).forEach(function (key) {
        setError(groups[key].error, "", areaInputs(key));
      });
      setDateError("");
      updateDiagram();
      applyMode("Exterior");
      summaryNote.textContent = "Choose an assessment and mark the condition to build a sample.";
      summaryCard.removeAttribute("data-state");
      document.getElementById("mode-exterior").focus();
    });
  }

  applyMode("Exterior");
  updateDiagram();

  submitButton.disabled = false;
  if (fallbackNote) fallbackNote.hidden = true;
})();
