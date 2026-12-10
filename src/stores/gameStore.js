import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { eventBus, EVENTS } from '../events/eventBus'
import { obtenerNivel, obtenerNiveles, siguienteNivelId } from '../data/catalogoNiveles'

const CLAVE_PROGRESO = 'tres-mundos-progreso'
const VIDAS_INICIALES = 3

// No forma parte del estado de Pinia: solo evita que una muerte
// devuelva monedas de niveles ya superados o las duplique al reiniciar.
let monedasAlEmpezar = 0
let pausaBloqueadaHasta = 0
let puente = null

function leerProgreso() {
  try {
    const datos = JSON.parse(localStorage.getItem(CLAVE_PROGRESO) || 'null')
    if (!datos || !Array.isArray(datos.nivelesDesbloqueados)) return null
    if (!datos.nivelesDesbloqueados.includes('1-1')) return null
    return datos
  } catch {
    return null
  }
}

// Devuelve el primer nivel (nivel === 1) del mundo indicado, o null si no existe.
function obtenerPrimerNivelDelMundo(mundo) {
  const niveles = obtenerNiveles()
  return niveles.find((n) => n.mundo === mundo && n.nivel === 1) ?? null
}

export const useGameStore = defineStore('game', () => {
  const guardado = leerProgreso()

  const mundoActual = ref(1)
  const nivelActual = ref(1)
  const nivelesDesbloqueados = ref(guardado?.nivelesDesbloqueados ?? ['1-1'])
  // El selector pinta una palomita en los niveles ya superados.
  const nivelesCompletados = ref(
    Array.isArray(guardado?.nivelesCompletados) ? guardado.nivelesCompletados : [],
  )
  const vidas = ref(VIDAS_INICIALES)
  const monedas = ref(0)
  // Lo dibuja App.vue: decide qué pantalla de Vue está visible.
  const pantalla = ref('menu')

  const nivelIdActual = computed(() => `${mundoActual.value}-${nivelActual.value}`)

  function guardar() {
    localStorage.setItem(
      CLAVE_PROGRESO,
      JSON.stringify({
        nivelesDesbloqueados: nivelesDesbloqueados.value,
        nivelesCompletados: nivelesCompletados.value,
      }),
    )
  }

  function nuevaPartida() {
    vidas.value = VIDAS_INICIALES
    monedas.value = 0
    monedasAlEmpezar = 0
    pantalla.value = 'selector'
  }

  function abrirCreditos() {
    pantalla.value = 'creditos'
  }

  function volverAlMenu() {
    pantalla.value = 'menu'
    eventBus.emit(EVENTS.LEVEL_EXIT)
  }

  function solicitarPausa() {
    if (pantalla.value !== 'jugando') return
    if (Date.now() < pausaBloqueadaHasta) return
    pantalla.value = 'pausa'
    eventBus.emit(EVENTS.PAUSE_TOGGLED, { pausado: true })
  }

  function reanudar() {
    if (pantalla.value !== 'pausa') return
    pantalla.value = 'jugando'
    eventBus.emit(EVENTS.PAUSE_TOGGLED, { pausado: false })
  }

  function salirAlMapa() {
    if (vidas.value <= 0) vidas.value = VIDAS_INICIALES
    pantalla.value = 'selector'
    eventBus.emit(EVENTS.LEVEL_EXIT)
  }

  function reiniciarProgreso() {
    nivelesDesbloqueados.value = ['1-1']
    nivelesCompletados.value = []
    vidas.value = VIDAS_INICIALES
    monedas.value = 0
    monedasAlEmpezar = 0
    guardar()
  }

  function registrarInicio(nivelId) {
    const nivel = obtenerNivel(nivelId)
    if (!nivel) return
    if (vidas.value <= 0) vidas.value = VIDAS_INICIALES
    mundoActual.value = nivel.mundo
    nivelActual.value = nivel.nivel
    monedasAlEmpezar = monedas.value
    pantalla.value = 'jugando'
  }

  function sumarMonedas(cantidad) {
    if (pantalla.value !== 'jugando') return
    monedas.value += cantidad
  }

  function registrarMuerte() {
    if (pantalla.value !== 'jugando') return
    monedas.value = monedasAlEmpezar
    vidas.value = Math.max(0, vidas.value - 1)
    pausaBloqueadaHasta = Date.now() + 900
    if (vidas.value <= 0) {
      pantalla.value = 'gameover'
      eventBus.emit(EVENTS.GAME_OVER)
      return
    }
    eventBus.emit(EVENTS.LEVEL_RETRY, { nivelId: nivelIdActual.value })
  }

  function registrarVictoria(nivelId) {
    if (pantalla.value !== 'jugando') return
    if (!nivelesCompletados.value.includes(nivelId)) {
      nivelesCompletados.value.push(nivelId)
    }
    const siguiente = siguienteNivelId(nivelId)
    if (siguiente && !nivelesDesbloqueados.value.includes(siguiente)) {
      nivelesDesbloqueados.value.push(siguiente)
    }
    pantalla.value = 'completado'
    guardar()
  }

  return {
    mundoActual,
    nivelActual,
    nivelIdActual,
    nivelesDesbloqueados,
    nivelesCompletados,
    vidas,
    monedas,
    pantalla,
    nuevaPartida,
    abrirCreditos,
    volverAlMenu,
    solicitarPausa,
    reanudar,
    salirAlMapa,
    reiniciarProgreso,
    registrarInicio,
    sumarMonedas,
    registrarMuerte,
    registrarVictoria,
  }
})

// App.vue enciende el puente al montar y lo apaga al desmontar,
// para que el recargado en caliente no sume dos veces la misma moneda.
export function activarPuente() {
  desactivarPuente()
  const store = useGameStore()
  puente = {
    inicio: (datos) => store.registrarInicio(datos?.nivelId),
    moneda: (datos) => store.sumarMonedas(datos?.cantidad ?? 1),
    muerte: () => store.registrarMuerte(),
    victoria: (datos) => store.registrarVictoria(datos?.nivelId),
  }
  eventBus.on(EVENTS.LEVEL_START, puente.inicio)
  eventBus.on(EVENTS.COIN_COLLECTED, puente.moneda)
  eventBus.on(EVENTS.PLAYER_DIED, puente.muerte)
  eventBus.on(EVENTS.LEVEL_COMPLETE, puente.victoria)
}

export function desactivarPuente() {
  if (!puente) return
  eventBus.off(EVENTS.LEVEL_START, puente.inicio)
  eventBus.off(EVENTS.COIN_COLLECTED, puente.moneda)
  eventBus.off(EVENTS.PLAYER_DIED, puente.muerte)
  eventBus.off(EVENTS.LEVEL_COMPLETE, puente.victoria)
  puente = null
}
