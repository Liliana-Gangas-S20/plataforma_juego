<script setup>
import { computed, onMounted } from 'vue'
import { eventBus, EVENTS } from '../events/eventBus'
import { obtenerNivel } from '../data/catalogoNiveles'
import { useGameStore } from '../stores/gameStore'

const store = useGameStore()
const nivel = computed(() => obtenerNivel(store.nivelIdActual))
const resumen = computed(() => nivel.value
  ? `${nivel.value.nombreMundo} · ${nivel.value.id} ${nivel.value.titulo}`
  : store.nivelIdActual)

// Al abrir la pausa, el foco va al botón principal para poder usar el teclado.
onMounted(() => {
  document.querySelector('.pausa-tarjeta .boton.principal')?.focus()
})

function continuar(evento) {
  evento.currentTarget.blur()
  store.reanudar()
}

function reiniciar(evento) {
  evento.currentTarget.blur()
  eventBus.emit(EVENTS.LEVEL_START, { nivelId: store.nivelIdActual })
}

function salir(evento) {
  evento.currentTarget.blur()
  store.salirAlMapa()
}
</script>

<template>
  <div class="velo">
    <section
      class="tarjeta pausa-tarjeta"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-pausa"
    >
      <p class="etiqueta">UN RESPIRO, EXPLORADOR</p>
      <h2 id="titulo-pausa">EN PAUSA</h2>
      <p class="resumen">{{ resumen }}</p>
      <div class="acciones-verticales">
        <button type="button" class="boton principal" @click="continuar">Continuar →</button>
        <button type="button" class="boton secundario" @click="reiniciar">Reiniciar nivel</button>
        <button type="button" class="boton secundario" @click="salir">Volver a mundos</button>
      </div>
      <small>ESC para volver · Tu progreso se conserva</small>
    </section>
  </div>
</template>