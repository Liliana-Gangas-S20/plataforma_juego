import { ref } from 'vue'

let contexto
let busMusica
let busEfectos
let relojMusica = null
let sonidoHabilitado = true
const audioEnMarcha = ref(false)
let temaActual = 'menu'
let indiceNota = 0
let siguienteNota = 0

const MELODIAS = {
  menu: {
    base: 261.63,
    notas: [0, 7, 12, 7, 3, 7, 10, 7, 5, 7, 12, 7, 3, 7, 10, 7, 0, 7, 12, 15, 12, 10, 7, 5, 3, 5, 7, 10, 7, 5, 3, 0],
  },
  bosque: {
    base: 293.66,
    notas: [0, 4, 7, 12, 7, 4, 9, 7, 2, 7, 11, 14, 11, 7, 9, 7, 0, 4, 7, 12, 14, 12, 9, 7, 2, 7, 11, 14, 12, 9, 7, 4],
  },
  hielo: {
    base: 246.94,
    notas: [0, 7, 12, 14, 12, 7, 5, 7, 3, 7, 10, 12, 10, 7, 5, 7, 0, 7, 12, 14, 17, 14, 12, 7, 3, 7, 10, 12, 14, 12, 7, 5],
  },
  volcan: {
    base: 220,
    notas: [0, 3, 7, 10, 7, 3, 12, 10, 0, 5, 8, 12, 8, 5, 10, 8, 0, 3, 7, 10, 15, 12, 10, 7, 0, 5, 8, 12, 10, 8, 5, 3],
  },
}

function prepararAudio() {
  if (contexto) return contexto
  const Contexto = window.AudioContext || window.webkitAudioContext
  if (!Contexto) return null

  contexto = new Contexto()
  busMusica = contexto.createGain()
  busEfectos = contexto.createGain()
  busMusica.gain.value = sonidoHabilitado ? 0.85 : 0
  busEfectos.gain.value = sonidoHabilitado ? 0.95 : 0
  busMusica.connect(contexto.destination)
  busEfectos.connect(contexto.destination)
  contexto.addEventListener('statechange', actualizarEstadoAudio)
  return contexto
}

function actualizarEstadoAudio() {
  audioEnMarcha.value = sonidoHabilitado && contexto?.state === 'running'
}

function tono(frecuencia, duracion, tipo, volumen) {
  if (!sonidoHabilitado || !contexto || contexto.state !== 'running') return
  const oscilador = contexto.createOscillator()
  const ganancia = contexto.createGain()
  oscilador.type = tipo
  oscilador.frequency.value = frecuencia
  ganancia.gain.setValueAtTime(volumen, contexto.currentTime)
  ganancia.gain.exponentialRampToValueAtTime(0.001, contexto.currentTime + duracion)
  oscilador.connect(ganancia)
  ganancia.connect(busEfectos)
  oscilador.start()
  oscilador.stop(contexto.currentTime + duracion)
}

function reproducirNota(frecuencia, cuando, duracion, tipo, volumen) {
  const oscilador = contexto.createOscillator()
  const ganancia = contexto.createGain()
  oscilador.type = tipo
  oscilador.frequency.setValueAtTime(frecuencia, cuando)
  ganancia.gain.setValueAtTime(0.0001, cuando)
  ganancia.gain.exponentialRampToValueAtTime(volumen, cuando + 0.012)
  ganancia.gain.exponentialRampToValueAtTime(0.0001, cuando + duracion)
  oscilador.connect(ganancia)
  ganancia.connect(busMusica)
  oscilador.start(cuando)
  oscilador.stop(cuando + duracion + 0.01)
}

function programarMusica() {
  if (!sonidoHabilitado || !contexto || contexto.state !== 'running' || relojMusica) return
  const paso = 0.15
  siguienteNota = contexto.currentTime + 0.04

  relojMusica = window.setInterval(() => {
    const melodia = MELODIAS[temaActual] ?? MELODIAS.menu
    while (siguienteNota < contexto.currentTime + 0.12) {
      const nota = melodia.notas[indiceNota % melodia.notas.length]
      const frecuencia = melodia.base * (2 ** (nota / 12))
      reproducirNota(frecuencia, siguienteNota, paso * 0.72, 'square', 0.24)

      if (indiceNota % 4 === 0) {
        const acorde = [0, 5, 3, 7][Math.floor(indiceNota / 8) % 4]
        const bajo = melodia.base * (2 ** (acorde / 12)) / 2
        reproducirNota(bajo, siguienteNota, paso * 2.8, 'triangle', 0.3)
      }

      indiceNota += 1
      siguienteNota += paso
    }
  }, 25)
}

function detenerMusica() {
  if (relojMusica !== null) {
    window.clearInterval(relojMusica)
    relojMusica = null
  }
}

function ajustarVolumen() {
  if (!contexto) return
  const tiempo = contexto.currentTime
  busMusica.gain.setTargetAtTime(sonidoHabilitado ? 0.85 : 0, tiempo, 0.025)
  busEfectos.gain.setTargetAtTime(sonidoHabilitado ? 0.95 : 0, tiempo, 0.025)
}

export function desbloquearAudio() {
  if (!sonidoHabilitado) return Promise.resolve(false)
  const audio = prepararAudio()
  if (!audio) return Promise.resolve(false)
  if (audio.state === 'running') {
    programarMusica()
    actualizarEstadoAudio()
    return Promise.resolve(true)
  } else {
    return audio.resume().then(() => {
      programarMusica()
      actualizarEstadoAudio()
      return true
    }).catch((error) => {
      actualizarEstadoAudio()
      console.error('No se pudo activar el audio del juego.', error)
      return false
    })
  }
}

export function establecerMusica(tema) {
  if (tema === temaActual) return
  temaActual = MELODIAS[tema] ? tema : 'menu'
  indiceNota = 0
  detenerMusica()
  programarMusica()
}

export function audioActivado() {
  return audioEnMarcha.value
}

export function audioPreparado() {
  return !!contexto && contexto.state === 'running'
}

export function activarAudio() {
  sonidoHabilitado = true
  return desbloquearAudio()
}

export function alternarAudio() {
  sonidoHabilitado = !sonidoHabilitado
  if (sonidoHabilitado) {
    desbloquearAudio()
  } else {
    detenerMusica()
  }
  ajustarVolumen()
  return sonidoHabilitado
}

export const sfx = {
  salto: () => tono(520, 0.08, 'square', 0.03),
  moneda: () => tono(880, 0.09, 'sine', 0.05),
  muerte: () => tono(110, 0.28, 'sawtooth', 0.04),
  meta: () => tono(660, 0.16, 'triangle', 0.05),
  disparo: () => tono(250, 0.1, 'square', 0.035),
  confirmar: () => {
    tono(660, 0.1, 'square', 0.07)
    window.setTimeout(() => tono(880, 0.13, 'square', 0.07), 75)
  },
  golpe: () => {
    tono(300, 0.1, 'square', 0.05)
    window.setTimeout(() => tono(200, 0.1, 'sawtooth', 0.04), 50)
  },
  jefeGolpe: () => {
    tono(150, 0.15, 'sawtooth', 0.06)
    window.setTimeout(() => tono(100, 0.2, 'sawtooth', 0.05), 100)
  },
  jefeVencido: () => {
    for (let i = 0; i < 5; i++) {
      window.setTimeout(() => tono(440 + i * 100, 0.15, 'square', 0.05), i * 120)
    }
  },
  victoria: () => {
    const notas = [523, 659, 784, 1047]
    notas.forEach((f, i) => window.setTimeout(() => tono(f, 0.2, 'triangle', 0.06), i * 150))
  },
  powerup: () => {
    tono(600, 0.1, 'sine', 0.05)
    window.setTimeout(() => tono(900, 0.15, 'sine', 0.05), 100)
  },
  dialogo: () => tono(400, 0.05, 'square', 0.02),
}
