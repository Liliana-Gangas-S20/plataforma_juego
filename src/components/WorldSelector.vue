<script setup>
import { computed, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { eventBus, EVENTS } from '../events/eventBus'
import { mundosConNiveles, obtenerNiveles } from '../data/catalogoNiveles'
import { LORE_MUNDOS } from '../data/loreMundos'
import { useGameStore } from '../stores/gameStore'
import AudioToggle from './AudioToggle.vue'

const store = useGameStore()
const { nivelesDesbloqueados, nivelesCompletados } = storeToRefs(store)

const mundos = mundosConNiveles()
const total = obtenerNiveles().length
const completados = computed(() => nivelesCompletados.value.length)
const juegoListo = computed(() => total > 0 && completados.value === total)
const loreAbierto = ref(null)
const confirmandoReinicio = ref(false)

function desbloqueado(id) {
  return nivelesDesbloqueados.value.includes(id)
}

function completado(id) {
  return nivelesCompletados.value.includes(id)
}

function mundoDisponible(mundo) {
  return mundo.niveles.some((nivel) => desbloqueado(nivel.id))
}

function mundoCompletado(mundo) {
  return mundo.niveles.every((nivel) => completado(nivel.id))
}

function nombreEstado(mundo) {
  if (mundoCompletado(mundo)) return 'COMPLETADO'
  return mundoDisponible(mundo) ? 'EN CURSO' : 'BLOQUEADO'
}

function continuarMundo(mundo, evento) {
  const nivel = mundo.niveles.find((item) => desbloqueado(item.id))
  if (nivel) jugar(nivel, evento)
}

function abrirLore(mundo, evento) {
  evento.currentTarget.blur()
  loreAbierto.value = mundo
}

function cerrarLore() {
  loreAbierto.value = null
}

function jugar(nivel, evento) {
  evento?.currentTarget?.blur()
  loreAbierto.value = null
  eventBus.emit(EVENTS.LEVEL_START, { nivelId: nivel.id })
}

function volver(evento) {
  evento.currentTarget.blur()
  store.volverAlMenu()
}

function reiniciar(evento) {
  evento.currentTarget.blur()
  confirmandoReinicio.value = true
}

function confirmarReinicio() {
  confirmandoReinicio.value = false
  store.reiniciarProgreso()
}

function cancelarReinicio() {
  confirmandoReinicio.value = false
}

function textoLore(mundo) {
  return LORE_MUNDOS[mundo.mundo]?.resumen || ''
}
</script>

<template>
  <section class="pantalla mundos-pantalla">
    <header class="barra-superior selector-barra">
      <div class="selector-marca">
        <button type="button" class="boton volver-menu" @click="volver">← Menú</button>
        <div class="marca">SALTO SALVAJE</div>
      </div>
      <div class="selector-controles">
        <AudioToggle />
        <button type="button" class="boton reiniciar-progreso" @click="reiniciar">Reiniciar progreso</button>
      </div>
      <div class="estadistica"><span>♥ {{ store.vidas }} VIDAS</span><b>•</b><span>{{ store.monedas }} MONEDAS</span></div>
    </header>
    <div class="mundos-titulo">
      <div>
        <h2>ELIGE TU MUNDO</h2>
        <p>Tu destino: superar el nivel 3-10. Cada salto te acerca.</p>
      </div>
      <strong>PROGRESO {{ completados }} / {{ total }}</strong>
    </div>
    <p v-if="juegoListo" class="cinta">Completaste los tres mundos.</p>
    <div class="mundos">
      <article
        v-for="mundo in mundos"
        :key="mundo.mundo"
        class="mundo"
        :class="`tema-${mundo.tema}`"
      >
        <div class="mundo-ilustracion">
          <span class="estado" :class="{ 'estado-bloqueado': !mundoDisponible(mundo) }">
            {{ nombreEstado(mundo) }}
          </span>
          <span class="numero-mundo">MUNDO 0{{ mundo.mundo }}</span>
          <div class="acciones-mundo">
            <button
              type="button"
              class="mundo-selector"
              :disabled="!mundoDisponible(mundo)"
              @click="continuarMundo(mundo, $event)"
            >{{ mundoDisponible(mundo) ? 'Entrar →' : 'Bloqueado' }}</button>
            <button type="button" class="mundo-lore" @click="abrirLore(mundo, $event)">Historia</button>
          </div>
        </div>
        <div class="mundo-info">
          <h3>{{ mundo.nombre }}</h3>
          <div class="lore">{{ textoLore(mundo) }}</div>
          <div class="jefe-info">
            <span class="etiqueta-jefe">JEFE:</span>
            <span class="nombre-jefe">{{ LORE_MUNDOS[mundo.mundo]?.jefe || '?' }}</span>
          </div>
          <p class="pista-mundo">{{ LORE_MUNDOS[mundo.mundo]?.pista }}</p>
          <strong>🧰 {{ mundo.niveles.length }} niveles · {{ mundo.niveles.length }} cofres</strong>
          <div class="niveles">
            <button
              v-for="nivel in mundo.niveles"
              :key="nivel.id"
              type="button"
              class="nivel-boton"
              :class="{ completado: completado(nivel.id) }"
              :disabled="!desbloqueado(nivel.id)"
              @click="jugar(nivel, $event)"
            >
              <span>{{ nivel.id }} <i v-if="desbloqueado(nivel.id)">JUGAR →</i></span>
              <small>{{ nivel.titulo }}</small>
              <b v-if="completado(nivel.id)">✓</b>
            </button>
          </div>
          <span v-if="!mundoDisponible(mundo)" class="bloqueado">Completa el mundo anterior</span>
        </div>
      </article>
    </div>
    <div class="objetivo">
      <b>OBJETIVO FINAL</b><span> {{ mundos.map((mundo) => `${mundo.mundo}-${mundo.niveles.length}`).join('  →  ') }}</span><em>{{ total }} niveles por superar</em>
    </div>
    <div v-if="confirmandoReinicio" class="velo" @click.self="cancelarReinicio">
      <section class="tarjeta" role="alertdialog" aria-modal="true" aria-labelledby="titulo-reinicio">
        <p class="etiqueta">ATENCIÓN</p>
        <h2 id="titulo-reinicio">¿BORRAR TU PROGRESO?</h2>
        <p class="resumen">Se volverán a bloquear los niveles y se perderán las palomitas de los niveles superados.</p>
        <div class="acciones-verticales">
          <button type="button" class="boton principal" @click="cancelarReinicio">Cancelar</button>
          <button type="button" class="boton secundario" @click="confirmarReinicio">Sí, borrar progreso</button>
        </div>
      </section>
    </div>
    <div v-if="loreAbierto" class="velo lore-velo" @click.self="cerrarLore">
      <section class="tarjeta lore-tarjeta" role="dialog" aria-modal="true" :class="`lore-tema-${loreAbierto.tema}`">
        <p class="etiqueta">CAPÍTULO 0{{ loreAbierto.mundo }}</p>
        <h2>{{ loreAbierto.nombre }}</h2>
        <p class="lore-resumen">{{ LORE_MUNDOS[loreAbierto.mundo]?.resumen }}</p>
        <dl>
          <div>
            <dt>GUARDIÁN</dt>
            <dd>{{ LORE_MUNDOS[loreAbierto.mundo]?.jefe }}</dd>
          </div>
          <div>
            <dt>CONSEJO</dt>
            <dd>{{ LORE_MUNDOS[loreAbierto.mundo]?.pista }}</dd>
          </div>
        </dl>
        <div class="lore-acciones">
          <button
            v-if="mundoDisponible(loreAbierto)"
            type="button"
            class="boton principal"
            @click="jugar(loreAbierto.niveles.find((nivel) => desbloqueado(nivel.id)))"
          >Comenzar aventura →</button>
          <button type="button" class="boton secundario" @click="cerrarLore">Volver a mundos</button>
        </div>
      </section>
    </div>
  </section>
</template>