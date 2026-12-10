<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { eventBus, EVENTS } from '../events/eventBus'
import { obtenerNivel } from '../data/catalogoNiveles'
import { obtenerMonedasNivel } from '../data/monedasNivel'
import { useGameStore } from '../stores/gameStore'
import AudioToggle from './AudioToggle.vue'

defineProps({
  permitirPausa: { type: Boolean, default: true },
})

const store = useGameStore()
const { vidas, monedas, mundoActual, nivelActual, nivelIdActual } = storeToRefs(store)
const nivel = computed(() => obtenerNivel(nivelIdActual.value))
const monedasNivel = ref(0)
const totalMonedasNivel = computed(() => nivel.value ? obtenerMonedasNivel(nivel.value).length : 0)

function sumarMonedaNivel() {
  monedasNivel.value += 1
}

function reiniciarMonedasNivel() {
  monedasNivel.value = 0
}

watch(nivelIdActual, reiniciarMonedasNivel)

onMounted(() => {
  eventBus.on(EVENTS.COIN_COLLECTED, sumarMonedaNivel)
  eventBus.on(EVENTS.LEVEL_RETRY, reiniciarMonedasNivel)
})

onBeforeUnmount(() => {
  eventBus.off(EVENTS.COIN_COLLECTED, sumarMonedaNivel)
  eventBus.off(EVENTS.LEVEL_RETRY, reiniciarMonedasNivel)
})

function pausar(evento) {
  evento.currentTarget.blur()
  store.solicitarPausa()
}
</script>

<template>
  <div class="hud referencia-hud">
    <div class="hud-identidad">
      <small>{{ nivel?.nombreMundo?.toUpperCase() }}</small>
      <strong>{{ nivel ? `${nivel.id} ${nivel.titulo}`.toUpperCase() : nivelIdActual }}</strong>
    </div>
    <p class="hud-vidas" aria-label="Vidas">
      <span
        v-for="n in 3"
        :key="n"
        class="corazon"
        :class="{ vacio: n > vidas }"
      >♥</span>
    </p>
    <p class="hud-monedas">
      <span class="moneda-grande" aria-hidden="true">✦</span>
      <strong>{{ monedasNivel }} / {{ totalMonedasNivel }}</strong>
    </p>
    <p class="hud-cofre"><span aria-hidden="true">✧</span> <b>{{ monedas }} TOTAL</b></p>
    <AudioToggle />
    <button v-if="permitirPausa" type="button" class="boton hud-pausa" @click="pausar">
     Ⅱ
    </button>
  </div>
</template>
