document.addEventListener("DOMContentLoaded", () => {

  // Script completo con animación temporal, estilo claro/oscuro automático y cambio manual

  const athanAudio = document.getElementById("athan-audio");
  let audioHabilitado = false;
  let rezoActual = null;
  let audioReproducidoPara = null;
  const DURACION_ANIMACION_MINUTOS = 5;

  document.getElementById("btnAudio").addEventListener("click", () => {
    athanAudio.play()
      .then(() => {
        athanAudio.pause();
        audioHabilitado = true;
        alert("Audio activado, ahora podrá sonar automáticamente.");
        document.getElementById("btnAudio").style.display = "none";
      })
      .catch(e => {
        alert("No se pudo activar el audio: " + e);
      });
  });

  function obtenerHoraActualString() {
    const now = new Date();
    let h = now.getHours().toString().padStart(2, '0');
    let m = now.getMinutes().toString().padStart(2, '0');
    return `${h}:${m}`;
  }

function gestionarRezos(timings) {
  const oraciones = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
  const ahora = new Date();
  const horaActualStr = obtenerHoraActualString();

  const rezosDate = oraciones.map(nombre => ({
    nombre,
    hora: new Date(ahora.toDateString() + " " + timings[nombre])
  }));

  let rezoMostrado = null;
  for (let i = 0; i < rezosDate.length; i++) {
    const diffMin = (rezosDate[i].hora - ahora) / 60000;
    if (diffMin > 0 && diffMin <= 5) {
      rezoMostrado = rezosDate[i].nombre;
      break;
    }
  }

  if (!rezoMostrado) {
    for (let i = 0; i < rezosDate.length; i++) {
      if (rezosDate[i].hora <= ahora) {
        rezoMostrado = rezosDate[i].nombre;
      }
    }
    if (!rezoMostrado) rezoMostrado = oraciones[oraciones.length - 1];
  }

  oraciones.forEach(nombre => {
    const div = document.getElementById(nombre);
    if (!div) return;

    if (nombre === rezoMostrado) {
      div.style.transform = "scale(1.3)";
      div.style.transition = "transform 0.5s ease";

      const horaRezo = new Date(ahora.toDateString() + " " + timings[nombre]);
      const tiempoPasado = (ahora - horaRezo) / 60000;

      if (tiempoPasado >= 0 && tiempoPasado <= DURACION_ANIMACION_MINUTOS) {
        div.classList.add("active");
      } else {
        div.classList.remove("active");
      }
    } else {
      div.style.transform = "scale(1)";
      div.classList.remove("active");
    }
  });

  if (audioHabilitado) {
    // Obtener solo HH:mm para la hora del rezo
    const horaRezo = new Date(ahora.toDateString() + " " + timings[rezoMostrado]);
    const horaRezoStr = horaRezo.getHours().toString().padStart(2, '0') + ":" +
                        horaRezo.getMinutes().toString().padStart(2, '0');

    if ((rezoMostrado !== rezoActual || audioReproducidoPara !== horaActualStr) && horaRezoStr === horaActualStr) {
      athanAudio.play().catch(e => console.log("Error audio:", e));
      audioReproducidoPara = horaActualStr;
    }
  }

  rezoActual = rezoMostrado;
}


  function obtenerHorariosDeOracion(fecha) {
    const salatList = document.getElementById("salat-times");
    salatList.innerHTML = "<div class='salat-card'>Cargando horarios...</div>";

    if (!navigator.geolocation) {
      salatList.innerHTML = "<div class='salat-card'>Geolocalización no soportada.</div>";
      return;
    }

    navigator.geolocation.getCurrentPosition(posicion => {
      const lat = posicion.coords.latitude;
      const lon = posicion.coords.longitude;
      const timestamp = Math.floor(fecha.getTime() / 1000);

      const url = `https://api.aladhan.com/v1/timings/${timestamp}?latitude=${lat}&longitude=${lon}&method=3&tune=2,0,0,0,0,-1,0`;

      fetch(url)
        .then(res => res.json())
        .then(data => {
          const timings = data.data.timings;

          const ahora = new Date();
          const horas = ahora.getHours().toString().padStart(2, '0');
          const minutos = ahora.getMinutes().toString().padStart(2, '0');
          timings.Fajr = `${horas}:${minutos}`;

          const emojis = { Fajr: "🌅", Dhuhr: "☀️", Asr: "🌇", Maghrib: "🌆", Isha: "🌙", Qiyam: "🌕" };
          const oraciones = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];

          salatList.innerHTML = "";

          oraciones.forEach(nombre => {
            const hora = timings[nombre];
            const card = document.createElement("div");
            card.className = "salat-card";
            card.id = nombre;

            const nombreDiv = document.createElement("div");
            nombreDiv.className = "nombre";
            nombreDiv.textContent = `${emojis[nombre]} ${nombre}`;

            const horaDiv = document.createElement("div");
            horaDiv.className = "hora";
            horaDiv.textContent = hora;

            card.appendChild(nombreDiv);
            card.appendChild(horaDiv);
            salatList.appendChild(card);
          });

          const qiyam = document.createElement("div");
          qiyam.className = "salat-card";
          qiyam.innerHTML = `<div class="nombre">🌕 Qiyam</div><div class="hora">Entre ${timings.Isha} y ${timings.Fajr}</div>`;
          salatList.appendChild(qiyam);

          mostrarFecha();
          gestionarRezos(timings);

          if (window.intervalRezo) clearInterval(window.intervalRezo);
          window.intervalRezo = setInterval(() => gestionarRezos(timings), 60000);
        })
        .catch(() => {
          salatList.innerHTML = "<div class='salat-card'>Error al cargar horarios.</div>";
        });
    }, () => {
      salatList.innerHTML = "<div class='salat-card'>No se pudo obtener tu ubicación.</div>";
    });
  }

  let html = document.getElementById("tiempo");

  function actualizarHora() {
    const tiempo = new Date();
    let horas = tiempo.getHours().toString().padStart(2, '0');
    let minutos = tiempo.getMinutes().toString().padStart(2, '0');
    let segundos = tiempo.getSeconds().toString().padStart(2, '0');
    html.innerHTML = `${horas} : ${minutos} : ${segundos}`;
  }
  actualizarHora();
  setInterval(actualizarHora, 1000);

  let fechaMostrada = new Date();

  function mostrarFecha() {
    const spanFecha = document.getElementById("fechaMostrada");
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    const comparada = new Date(fechaMostrada);
    comparada.setHours(0, 0, 0, 0);

    const dif = (comparada - hoy) / (1000 * 60 * 60 * 24);
    if (dif === 0) spanFecha.textContent = "Hoy";
    else if (dif === 1) spanFecha.textContent = "Mañana";
    else if (dif === -1) spanFecha.textContent = "Ayer";
    else {
      const d = comparada.getDate().toString().padStart(2, '0');
      const m = (comparada.getMonth() + 1).toString().padStart(2, '0');
      const a = comparada.getFullYear();
      spanFecha.textContent = `${d}/${m}/${a}`;
    }
  }

  document.getElementById("nextDay").addEventListener("click", () => {
    fechaMostrada.setDate(fechaMostrada.getDate() + 1);
    obtenerHorariosDeOracion(fechaMostrada);
  });

  document.getElementById("prevDay").addEventListener("click", () => {
    fechaMostrada.setDate(fechaMostrada.getDate() - 1);
    obtenerHorariosDeOracion(fechaMostrada);
  });

  obtenerHorariosDeOracion(fechaMostrada);

  // GESTIÓN DE TEMA OSCURO / CLARO
  const root = document.documentElement;
  const toggleBtn = document.getElementById("toggleTheme");

  function aplicarTemaOscuro() {
    root.classList.add("dark-mode");
    root.classList.remove("light-mode");
  }

  function aplicarTemaClaro() {
    root.classList.add("light-mode");
    root.classList.remove("dark-mode");
  }

  function aplicarTemaAutomatico() {
    const hora = new Date().getHours();
    if (hora >= 6 && hora < 18) {
      aplicarTemaClaro();
    } else {
      aplicarTemaOscuro();
    }
  }

});
