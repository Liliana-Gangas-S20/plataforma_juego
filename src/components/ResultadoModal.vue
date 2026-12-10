<script setup>
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { eventBus, EVENTS } from '../events/eventBus'
import { obtenerNivel, obtenerNiveles, siguienteNivelId } from '../data/catalogoNiveles'
import { useGameStore } from '../stores/gameStore'

const props = defineProps({
  modo: { type: String, required: true },
})

const store = useGameStore()
const { nivelIdActual, monedas, vidas, mundoActual, nivelesCompletados } = storeToRefs(store)
const nivel = computed(() => obtenerNivel(nivelIdActual.value))
const siguiente = computed(() => siguienteNivelId(nivelIdActual.value))
const totalNiveles = obtenerNiveles().length
const esUltimoNivel = computed(() => siguiente.value === null)

function blur(evento) {
  evento.currentTarget.blur()
}

function siguienteNivel(evento) {
  blur(evento)
  if (!siguiente.value) return
  eventBus.emit(EVENTS.LEVEL_START, { nivelId: siguiente.value })
}

function reintentar(evento) {
  blur(evento)
  eventBus.emit(EVENTS.LEVEL_START, { nivelId: nivelIdActual.value })
}

function mapa(evento) {
  blur(evento)
  store.salirAlMapa()
}

function menu(evento) {
  blur(evento)
  store.volverAlMenu()
}
</script>

<template>
  <div class="velo">
    <section v-if="modo === 'completado'" class="tarjeta resultado victoria">
      <p class="etiqueta">MUNDO {{ mundoActual }} · NIVEL {{ nivelIdActual }} COMPLETADO</p>
      <h2 v-if="esUltimoNivel">¡LLEGASTE<br />A LA GRAN META!</h2>
      <h2 v-else>¡NIVEL<br />SUPERADO!</h2>
      <p class="resumen">
        {{ esUltimoNivel ? 'Tres mundos conquistados. Una aventura inolvidable.' : `${nivel?.nombreMundo} · ${nivel?.titulo}` }}
      </p>
      <div class="resultado-datos">
        <span>NIVELES<strong>{{ nivelesCompletados.length }} / {{ totalNiveles }}</strong></span>
        <span>VIDAS<strong>{{ vidas }} / 3</strong></span>
        <span>MONEDAS<strong>{{ monedas }}</strong></span>
      </div>
      <div class="fila">
        <button v-if="siguiente" type="button" class="boton principal" @click="siguienteNivel">Siguiente nivel →</button>
        <button type="button" class="boton secundario" @click="reintentar">Reiniciar nivel ↻</button>
        <button type="button" class="boton secundario" @click="mapa">Mapa de mundos</button>
        <button type="button" class="boton secundario" @click="menu">Menú principal</button>
      </div>
    </section>
    <section v-else class="tarjeta resultado gameover">
      <p class="marca">SALTO SALVAJE</p>
      <h2>GAME OVER</h2>
      <h3>UNA CAÍDA NO ES EL FINAL.</h3>
      <p class="resumen">Vuelve a intentarlo. La gran meta sigue esperándote.</p>
      <div class="resultado-datos">
        <span>VIDAS<strong>0 / 3</strong></span>
        <span>MONEDAS<strong>{{ monedas }}</strong></span>
        <span>COFRE DEL NIVEL<strong>SIN ABRIR</strong></span>
      </div>
      <div class="acciones-verticales">
        <button type="button" class="boton principal" @click="reintentar">Reintentar {{ nivelIdActual }} →</button>
        <button type="button" class="boton secundario" @click="mapa">Ir a mundos</button>
        <button type="button" class="boton secundario" @click="menu">Menú principal</button>
      </div>
    </section>
  </div>
</template>
