(() => {
  const state = {
    currentSegment: "home",
    coords: { lat: -12.0464, lng: -77.0428 },
    liveTracking: false,
    flashlightOn: false,
    fontScale: 1,
    pendingConfirmCallback: null
  };

  const segmentNames = {
    home: "Inicio",
    publico: "Ciudadano Transporte Público",
    ciclista: "Ciclista",
    peaton: "Persona de a Pie"
  };

  const views = {
    home: document.getElementById("view-home"),
    publico: document.getElementById("view-publico"),
    ciclista: document.getElementById("view-ciclista"),
    peaton: document.getElementById("view-peaton")
  };

  const activeModeBadge = document.getElementById("activeModeBadge");
  const sessionBadge = document.getElementById("sessionBadge");
  const aiContextLabel = document.getElementById("aiContextLabel");
  const navPills = document.querySelectorAll(".nav-pill");

  function switchSegment(segment) {
    if (!views[segment]) return;
    state.currentSegment = segment;

    Object.entries(views).forEach(([key, el]) => {
      el.classList.toggle("active", key === segment);
    });

    navPills.forEach((pill) => {
      pill.classList.toggle("active", pill.dataset.target === segment);
    });

    const label = segmentNames[segment];
    activeModeBadge.textContent = `Modo: ${label}`;
    aiContextLabel.textContent = `Contexto: ${label}`;

    if (segment === "publico" || segment === "peaton") {
      sessionBadge.textContent = "Acceso libre sin sesión";
    } else if (segment === "ciclista") {
      sessionBadge.textContent = "Modo Telemetría Activa";
    } else {
      sessionBadge.textContent = "Acceso libre sin sesión";
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  document.getElementById("btnHomeLogo").addEventListener("click", () => switchSegment("home"));

  document.querySelectorAll(".select-segment-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchSegment(btn.dataset.segment));
  });

  document.querySelectorAll(".back-home-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchSegment("home"));
  });

  navPills.forEach((pill) => {
    pill.addEventListener("click", () => switchSegment(pill.dataset.target));
  });

  document.getElementById("btnFontUp").addEventListener("click", () => {
    state.fontScale = Math.min(1.25, +(state.fontScale + 0.08).toFixed(2));
    document.documentElement.style.setProperty("--font-scale", state.fontScale);
  });

  document.getElementById("btnFontDown").addEventListener("click", () => {
    state.fontScale = Math.max(0.88, +(state.fontScale - 0.08).toFixed(2));
    document.documentElement.style.setProperty("--font-scale", state.fontScale);
  });

  document.getElementById("btnContrast").addEventListener("click", () => {
    document.body.classList.toggle("high-contrast");
  });

  const confirmModal = document.getElementById("confirmModal");
  const confirmModalTitle = document.getElementById("confirmModalTitle");
  const confirmModalMessage = document.getElementById("confirmModalMessage");

  function openConfirmModal(title, message, onAccept) {
    confirmModalTitle.textContent = title;
    confirmModalMessage.textContent = message;
    state.pendingConfirmCallback = onAccept;
    confirmModal.classList.remove("hidden");
  }

  function closeConfirmModal() {
    confirmModal.classList.add("hidden");
    state.pendingConfirmCallback = null;
  }

  document.getElementById("btnModalCancel").addEventListener("click", closeConfirmModal);
  document.getElementById("btnModalAccept").addEventListener("click", () => {
    if (typeof state.pendingConfirmCallback === "function") {
      state.pendingConfirmCallback();
    }
    closeConfirmModal();
  });

  const aiPanel = document.getElementById("aiChatPanel");
  const btnToggleAI = document.getElementById("btnToggleAI");
  const aiMessages = document.getElementById("aiMessages");
  const aiInput = document.getElementById("aiInput");

  function toggleAIPanel(forceState) {
    const show = typeof forceState === "boolean" ? forceState : aiPanel.classList.contains("hidden");
    aiPanel.classList.toggle("hidden", !show);
    btnToggleAI.setAttribute("aria-expanded", String(show));
    if (show) aiInput.focus();
  }

  btnToggleAI.addEventListener("click", () => toggleAIPanel());
  document.getElementById("btnCloseAI").addEventListener("click", () => toggleAIPanel(false));

  function appendChatMessage(text, sender) {
    const div = document.createElement("div");
    div.className = `msg ${sender === "user" ? "msg-user" : "msg-bot"}`;
    div.textContent = text;
    aiMessages.appendChild(div);
    aiMessages.scrollTop = aiMessages.scrollHeight;
  }

  function getAIResponse(query) {
    const q = query.toLowerCase();
    if (q.includes("sesión") || q.includes("sesion") || q.includes("registro")) {
      return "Para Ciudadano de Transporte Público y Persona de a Pie no necesitas iniciar sesión ni crear cuenta; todas sus herramientas funcionan de inmediato.";
    }
    if (q.includes("peatón") || q.includes("peaton") || q.includes("bus") || q.includes("convertir")) {
      return "En la interfaz Persona de a Pie pulsa el botón 'Convertirme a Ciudadano T.P.' y tu destino se transferirá automáticamente al planificador de buses.";
    }
    if (q.includes("ciclista") || q.includes("segura") || q.includes("linterna") || q.includes("sos")) {
      return "Como Ciclista puedes iniciar tu recorrido en vivo para calificar una ruta como segura o no, abrir Google Maps, usar la linterna protegida y activar SOS.";
    }
    if (q.includes("horario") || q.includes("ruta")) {
      return "En Transporte Público tienes tres botones superiores: Ruta, Horario y Ubicación del usuario, seguidos del formulario para confirmar o anular tu pase.";
    }
    return `Estás en el modo ${segmentNames[state.currentSegment]}. Puedes consultar rutas, horarios, geolocalización o cambiar de segmento desde la barra superior.`;
  }

  document.getElementById("aiForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const text = aiInput.value.trim();
    if (!text) return;
    appendChatMessage(text, "user");
    aiInput.value = "";
    setTimeout(() => {
      appendChatMessage(getAIResponse(text), "bot");
    }, 280);
  });

  document.querySelectorAll("#aiQuickActions button").forEach((btn) => {
    btn.addEventListener("click", () => {
      const q = btn.dataset.q;
      appendChatMessage(q, "user");
      setTimeout(() => appendChatMessage(getAIResponse(q), "bot"), 250);
    });
  });

  const tpToolButtons = document.querySelectorAll("#view-publico .tool-btn");
  const tpPanels = document.querySelectorAll("#view-publico .tp-panels .panel-card");
  const tpLoader = document.getElementById("tpLoader");
  const tpLoaderText = document.getElementById("tpLoaderText");

  function showTpLoader(message, callback) {
    tpLoaderText.textContent = message;
    tpLoader.classList.remove("hidden");
    setTimeout(() => {
      tpLoader.classList.add("hidden");
      if (callback) callback();
    }, 450);
  }

  tpToolButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      tpToolButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");

      const targetId = btn.dataset.panel;
      showTpLoader(`Cargando ${btn.textContent.trim()}...`, () => {
        tpPanels.forEach((panel) => {
          panel.classList.toggle("hidden", panel.id !== targetId);
        });
      });
    });
  });

  document.getElementById("btnCalcularRutaTp").addEventListener("click", () => {
    const origen = document.getElementById("tpOrigen").value.trim() || "Paradero Origen";
    const destino = document.getElementById("tpDestino").value.trim() || "Destino Seleccionado";
    showTpLoader("Calculando ruta troncal más rápida...", () => {
      document.getElementById("tpRutaResultado").innerHTML =
        `Ruta recomendada de <strong>${origen}</strong> hacia <strong>${destino}</strong>: Línea Troncal Azul E-104 · <strong>19 min</strong> · Sin transbordos.`;
    });
  });

  function updateCoordinates(callback) {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          state.coords.lat = +pos.coords.latitude.toFixed(4);
          state.coords.lng = +pos.coords.longitude.toFixed(4);
          if (callback) callback(true);
        },
        () => {
          if (callback) callback(false);
        },
        { timeout: 3000 }
      );
    } else if (callback) {
      callback(false);
    }
  }

  document.getElementById("btnActualizarGpsTp").addEventListener("click", () => {
    showTpLoader("Sincronizando GPS del usuario...", () => {
      updateCoordinates(() => {
        document.getElementById("tpCoordsText").innerHTML =
          `Coordenadas actualizadas: <strong>${state.coords.lat}, ${state.coords.lng}</strong> (Paradero cercano: Estación Central a 95 m).`;
      });
    });
  });

  const tpPersonalForm = document.getElementById("tpPersonalForm");
  const tpConfirmFeedback = document.getElementById("tpConfirmFeedback");

  function clearFormErrors() {
    document.getElementById("errNombre").textContent = "";
    document.getElementById("errDocumento").textContent = "";
    document.getElementById("errTelefono").textContent = "";
  }

  tpPersonalForm.addEventListener("submit", (e) => {
    e.preventDefault();
    clearFormErrors();

    const nombre = document.getElementById("tpNombre").value.trim();
    const documento = document.getElementById("tpDocumento").value.trim();
    const telefono = document.getElementById("tpTelefono").value.trim();
    let valid = true;

    if (nombre.length < 3) {
      document.getElementById("errNombre").textContent = "Ingresa tu nombre completo (mínimo 3 caracteres).";
      valid = false;
    }
    if (!/^[a-zA-Z0-9]{6,12}$/.test(documento)) {
      document.getElementById("errDocumento").textContent = "Ingresa un documento válido (6 a 12 caracteres).";
      valid = false;
    }
    if (!/^\d{7,15}$/.test(telefono)) {
      document.getElementById("errTelefono").textContent = "Ingresa un teléfono numérico válido (7 a 15 dígitos).";
      valid = false;
    }

    if (!valid) return;

    const destino = document.getElementById("tpDestino").value.trim() || "Destino asignado";
    tpConfirmFeedback.className = "feedback-banner success";
    tpConfirmFeedback.textContent = `Viaje confirmado para ${nombre} (Doc: ${documento}) hacia "${destino}". Código de abordaje: GTMS-${Math.floor(1000 + Math.random() * 9000)}.`;
    tpConfirmFeedback.classList.remove("hidden");
  });

  document.getElementById("btnTpVolver").addEventListener("click", () => {
    switchSegment("home");
  });

  document.getElementById("btnTpAnular").addEventListener("click", () => {
    openConfirmModal(
      "Anular registro de viaje",
      "¿Deseas borrar tus datos personales y anular la solicitud actual?",
      () => {
        tpPersonalForm.reset();
        clearFormErrors();
        tpConfirmFeedback.className = "feedback-banner";
        tpConfirmFeedback.textContent = "Registro anulado. Los datos personales fueron eliminados de la pantalla.";
        tpConfirmFeedback.classList.remove("hidden");
      }
    );
  });

  const liveTrackIndicator = document.getElementById("liveTrackIndicator");
  const btnToggleLiveTrack = document.getElementById("btnToggleLiveTrack");

  btnToggleLiveTrack.addEventListener("click", () => {
    state.liveTracking = !state.liveTracking;
    if (state.liveTracking) {
      updateCoordinates();
      liveTrackIndicator.className = "status-dot on";
      liveTrackIndicator.textContent = `Ubicación en vivo: Activa (${state.coords.lat}, ${state.coords.lng})`;
      btnToggleLiveTrack.textContent = "Detener recorrido en vivo";
    } else {
      liveTrackIndicator.className = "status-dot off";
      liveTrackIndicator.textContent = "Ubicación en vivo: Detenida";
      btnToggleLiveTrack.textContent = "Iniciar recorrido en vivo";
    }
  });

  document.getElementById("btnGuardarRutaSegura").addEventListener("click", () => {
    const tramo = document.getElementById("ciclistaTramo").value.trim();
    const comentario = document.getElementById("ciclistaComentario").value.trim();
    const evaluacion = document.getElementById("ciclistaEvaluacion").value;

    if (!tramo || !comentario) {
      openConfirmModal(
        "Faltan datos del tramo",
        "Por favor ingresa el nombre del tramo y tu comentario para determinar si la ruta es segura o no.",
        () => {}
      );
      return;
    }

    const li = document.createElement("li");
    li.className = "feed-item";
    const isSafe = evaluacion === "segura";
    li.innerHTML = `
      <strong>${tramo}</strong> ·
      <span class="${isSafe ? "badge-safe" : "badge-unsafe"}">${isSafe ? "RUTA SEGURA" : "NO SEGURA"}</span>
      <small>(GPS: ${state.coords.lat}, ${state.coords.lng})</small>
      <p>"${comentario}"</p>
    `;

    const lista = document.getElementById("listaRutasSeguras");
    lista.prepend(li);
    document.getElementById("ciclistaComentario").value = "";
  });

  document.getElementById("btnOpenGoogleMaps").addEventListener("click", () => {
    updateCoordinates(() => {
      const url = `https://www.google.com/maps?q=${state.coords.lat},${state.coords.lng}`;
      window.open(url, "_blank", "noopener,noreferrer");
    });
  });

  const flashlightOverlay = document.getElementById("flashlightOverlay");
  const flashlightStatus = document.getElementById("flashlightStatus");

  document.getElementById("btnLinterna").addEventListener("click", () => {
    state.flashlightOn = true;
    flashlightStatus.innerHTML = "Estado: <strong>Encendida</strong>";
    flashlightOverlay.classList.remove("hidden");
  });

  document.getElementById("btnSolicitarApagarLinterna").addEventListener("click", () => {
    openConfirmModal(
      "Confirmar apagado de linterna",
      "¿Confirmas que deseas apagar la linterna nocturna? Asegúrate de encontrarte en una zona iluminada.",
      () => {
        state.flashlightOn = false;
        flashlightOverlay.classList.add("hidden");
        flashlightStatus.innerHTML = "Estado: <strong>Apagada</strong>";
      }
    );
  });

  const costoDetalleBox = document.getElementById("costoDetalleBox");
  document.getElementById("btnCalcularCosto").addEventListener("click", () => {
    costoDetalleBox.classList.toggle("hidden");
  });

  const horariosCiclista = [
    ["18:00 - 20:30 (Onda Verde Activa)", "Corredor Azul-Bici Norte (8.2 km · 26 min)", "3 puntos con inflador y vigilancia GTMS"],
    ["06:30 - 09:00 (Hora Punta Segura)", "Ciclovía Troncal Central (5.4 km · 17 min)", "2 estaciones intermodales con guarda-bici"]
  ];
  let horarioIdx = 0;

  document.getElementById("btnToggleModoCiclista").addEventListener("click", () => {
    horarioIdx = (horarioIdx + 1) % horariosCiclista.length;
    const [franja, ruta, apoyo] = horariosCiclista[horarioIdx];
    document.getElementById("ciclistaHorarioRutaBox").innerHTML = `
      <div class="schedule-item"><span class="label">Franja Horaria Óptima</span><strong>${franja}</strong></div>
      <div class="schedule-item"><span class="label">Ruta Asignada</span><strong>${ruta}</strong></div>
      <div class="schedule-item"><span class="label">Estaciones de Apoyo</span><strong>${apoyo}</strong></div>
    `;
  });

  const sosAlertBox = document.getElementById("sosAlertBox");
  document.getElementById("btnSosCiclista").addEventListener("click", () => {
    updateCoordinates(() => {
      document.getElementById("sosDetails").textContent =
        `Llamando a línea de auxilio vial (105) y compartiendo ubicación GPS en tiempo real (${state.coords.lat}, ${state.coords.lng}).`;
      sosAlertBox.classList.remove("hidden");
    });
  });

  document.getElementById("btnCancelarSos").addEventListener("click", () => {
    openConfirmModal(
      "Finalizar alerta de emergencia",
      "¿Confirmas que te encuentras a salvo y deseas detener la alerta SOS?",
      () => {
        sosAlertBox.classList.add("hidden");
      }
    );
  });

  const peatonDestinoInput = document.getElementById("peatonDestino");
  const audioTranscriptText = document.getElementById("audioTranscriptText");
  const peatonMapDestLabel = document.getElementById("peatonMapDestLabel");

  peatonDestinoInput.addEventListener("input", () => {
    const val = peatonDestinoInput.value.trim() || "Destino peatonal";
    peatonMapDestLabel.textContent = `Destino: ${val}`;
  });

  function narrarRutaPeatonal() {
    const destino = peatonDestinoInput.value.trim();
    if (!destino) {
      audioTranscriptText.textContent = "Por favor escribe una dirección de destino antes de iniciar el modo audio.";
      return;
    }

    const mensaje = `Iniciando guía peatonal hacia ${destino}. Avanza 150 metros recto por la vereda accesible, cruza el paso peatonal semaforizado y gira a la derecha. Llegarás a ${destino} en aproximadamente 8 minutos.`;
    audioTranscriptText.textContent = mensaje;

    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(mensaje);
      utterance.lang = "es-ES";
      utterance.rate = 0.98;
      window.speechSynthesis.speak(utterance);
    }
  }

  document.getElementById("btnModoAudio").addEventListener("click", narrarRutaPeatonal);

  document.getElementById("btnDetenerAudio").addEventListener("click", () => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    audioTranscriptText.textContent = "Narración de voz detenida.";
  });

  document.getElementById("btnConvertirATp").addEventListener("click", () => {
    const destinoActual = peatonDestinoInput.value.trim() || "Biblioteca Municipal Central";
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    switchSegment("publico");

    const tpDestino = document.getElementById("tpDestino");
    tpDestino.value = destinoActual;

    const transferBanner = document.getElementById("transferBanner");
    transferBanner.textContent = `Conexión intermodal realizada: Cambiaste de Persona de a Pie a Ciudadano de Transporte Público con destino "${destinoActual}".`;
    transferBanner.classList.remove("hidden");

    document.getElementById("tpRutaResultado").innerHTML =
      `Ruta intermodal sugerida hacia <strong>${destinoActual}</strong>: Camina 120 m al Paradero Central y aborda la <strong>Línea Azul E-104</strong> (15 min).`;
  });
})();
