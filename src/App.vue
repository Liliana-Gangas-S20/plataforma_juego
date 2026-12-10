<script setup>
import { computed, onBeforeUnmount, onMounted, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useGameStore, activarPuente, desactivarPuente } from './stores/gameStore'
import { destroyGame, mountGame } from './game/phaserConfig'
import { desbloquearAudio, establecerMusica } from './game/sonidos'
import MenuPrincipal from './components/MenuPrincipal.vue'
import WorldSelector from './components/WorldSelector.vue'
import GameHud from './components/GameHud.vue'
import PauseModal from './components/PauseModal.vue'
import CreditsView from './components/CreditsView.vue'
import ResultadoModal from './components/ResultadoModal.vue'

const store = useGameStore()
const { pantalla, mundoActual } = storeToRefs(store)
const mostrarHud = computed(() =>
  ['jugando', 'pausa', 'completado'].includes(pantalla.value),
)

function alTeclado(evento) {
  if (evento.key !== 'Escape') return
  if (pantalla.value === 'jugando') {
    evento.preventDefault()
    store.solicitarPausa()
  } else if (pantalla.value === 'pausa') {
    evento.preventDefault()
    store.reanudar()
  }
}

watch(
  [pantalla, mundoActual],
  ([valor, mundo]) => {
    const estaEnJuego = ['jugando', 'pausa', 'completado', 'gameover'].includes(valor)
    const tema = estaEnJuego ? ['bosque', 'hielo', 'volcan'][mundo - 1] : 'menu'
    establecerMusica(tema)
    if (valor === 'jugando') document.activeElement?.blur?.()
  },
  { immediate: true },
)

onMounted(() => {
  activarPuente()
  mountGame(document.getElementById('phaser-container'))
  window.addEventListener('keydown', alTeclado)
  window.addEventListener('pointerdown', desbloquearAudio)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', alTeclado)
  window.removeEventListener('pointerdown', desbloquearAudio)
  desactivarPuente()
  destroyGame()
})
</script>

<template>
  <main class="marco">
    <div id="phaser-container"></div>
    <div class="interfaz">
      <MenuPrincipal v-if="pantalla === 'menu'" />
      <WorldSelector v-if="pantalla === 'selector'" />
      <CreditsView v-if="pantalla === 'creditos'" />
      <GameHud v-if="mostrarHud" :permitir-pausa="pantalla === 'jugando'" />
      <PauseModal v-if="pantalla === 'pausa'" />
      <ResultadoModal v-if="pantalla === 'completado'" modo="completado" />
      <ResultadoModal v-if="pantalla === 'gameover'" modo="gameover" />
    </div>
  </main>
</template>
