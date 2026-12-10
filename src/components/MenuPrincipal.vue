<script setup>
import { computed, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { eventBus, EVENTS } from '../events/eventBus'
import { obtenerNiveles } from '../data/catalogoNiveles'
import { proyecto } from '../data/proyecto'
import { useGameStore } from '../stores/gameStore'
import AudioToggle from './AudioToggle.vue'

const store = useGameStore()
const { nivelesDesbloqueados, nivelesCompletados } = storeToRefs(store)
const totalNiveles = obtenerNiveles().length
// Hay partida guardada si ya se desbloqueó algún nivel además del primero.
const hayProgreso = computed(() => nivelesDesbloqueados.value.length > 1)
// Las cuentas todavía no tienen servicio conectado: el aviso lo deja claro.
const aviso = ref('')

function jugar(evento) {
  evento.currentTarget.blur()
  store.nuevaPartida()
}

function continuar(evento) {
  evento.currentTarget.blur()
  // Va al primer nivel desbloqueado que falte por superar; si no hay, al último desbloqueado.
  const ids = obtenerNiveles().map((nivel) => nivel.id)
  const desbloqueados = ids.filter((id) => nivelesDesbloqueados.value.includes(id))
  const pendiente = desbloqueados.find((id) => !nivelesCompletados.value.includes(id))
    ?? desbloqueados[desbloqueados.length - 1]
  store.nuevaPartida()
  eventBus.emit(EVENTS.LEVEL_START, { nivelId: pendiente })
}

function creditos(evento) {
  evento.currentTarget.blur()
  store.abrirCreditos()
}

function iniciarSesion(evento) {
  evento.currentTarget.blur()
  aviso.value = 'Inicio de sesión: próximamente.'
}

function registrarse(evento) {
  evento.currentTarget.blur()
  aviso.value = 'Registro de cuentas: próximamente.'
}
</script>

<template>
  <section class="pantalla portada">
    <div class="marca">SALTO SALVAJE</div>
    <AudioToggle class="portada-audio" />
    <div class="portada-contenido">
      <div class="portada-badge">NUEVA AVENTURA 2026</div>
      <p class="etiqueta">AVENTURA DE PLATAFORMAS · RETRO MODERNO</p>
      <h1>TRES MUNDOS.<br />UNA LEYENDA.</h1>
      <p class="portada-lema">Salta, golpea, esquiva y desafía a los Guardianes.</p>
      <p class="portada-nota">Cada mundo guarda un secreto. Cada jefe guarda una verdad.</p>
      <div class="fila">
        <button v-if="hayProgreso" type="button" class="boton principal" @click="continuar">Continuar →</button>
        <button
          type="button"
          :class="hayProgreso ? 'boton secundario' : 'boton principal'"
          @click="jugar"
        >Empezar aventura <span v-if="!hayProgreso">→</span></button>
        <button type="button" class="boton secundario" @click="iniciarSesion">Iniciar sesión</button>
        <button type="button" class="boton secundario" @click="registrarse">Registrarse</button>
        <button type="button" class="boton secundario" @click="creditos">Créditos</button>
      </div>
      <p v-if="aviso" class="portada-aviso" role="status">{{ aviso }}</p>
    </div>
    <div class="portada-decoracion">
      <div class="portada-sol" />
      <div class="portada-colina-1" />
      <div class="portada-colina-2" />
      <img class="portada-personaje" src="/assets/quieto.png" alt="" />
      <img class="portada-cofre" src="/assets/cofre.png" alt="" />
    </div>
    <footer class="portada-pie">
      <span>{{ totalNiveles }} NIVELES / 3 MUNDOS / 3 JEFES</span>
      <span>WEB · PLAYABLE EN NAVEGADOR</span>
    </footer>
  </section>
</template>

<style scoped>
.portada-badge {
  display: inline-block;
  margin-bottom: 12px;
  padding: 6px 16px;
  border-radius: 20px;
  background: rgba(255, 211, 77, 0.15);
  border: 1px solid var(--yellow);
  color: var(--yellow);
  font-size: clamp(11px, 1.4cqi, 14px);
  font-weight: 800;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  animation: pulsar 3s ease-in-out infinite;
}

.portada-aviso {
  margin-top: 12px;
  color: var(--cyan);
  font-size: clamp(12px, 1.6cqi, 17px);
}

.portada-decoracion {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}

.portada-sol {
  position: absolute;
  top: -60px;
  right: -60px;
  width: 200px;
  height: 200px;
  background: radial-gradient(circle, #ffd34d 0%, transparent 70%);
  opacity: 0.35;
  filter: blur(20px);
  animation: flotar 6s ease-in-out infinite;
}

.portada-colina-1 {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  height: 120px;
  background: linear-gradient(to bottom, transparent 0%, #071126 100%);
  opacity: 0.9;
}

.portada-colina-2 {
  position: absolute;
  bottom: 20px;
  right: 0;
  width: 300px;
  height: 80px;
  background: radial-gradient(ellipse at bottom, #164f4a 0%, transparent 70%);
  opacity: 0.4;
}

.portada-personaje {
  position: absolute;
  z-index: 2;
  right: 12%;
  bottom: 18%;
  width: 14%;
  image-rendering: pixelated;
  animation: flotar 4s ease-in-out infinite;
}

.portada-cofre {
  position: absolute;
  z-index: 2;
  right: 7%;
  bottom: 12%;
  width: 15%;
  image-rendering: pixelated;
  animation: flotar 5s ease-in-out infinite reverse;
}

@keyframes flotar {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-20px); }
}

@keyframes pulsar {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.7; transform: scale(1.05); }
}
</style>