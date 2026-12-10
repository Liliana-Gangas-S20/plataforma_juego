<script setup>
import { proyecto } from '../data/proyecto'
import { obtenerNiveles } from '../data/catalogoNiveles'
import { useGameStore } from '../stores/gameStore'

const store = useGameStore()
const totalNiveles = obtenerNiveles().length

function volver(evento) {
  evento.currentTarget.blur()
  store.volverAlMenu()
}
</script>

<template>
  <section class="pantalla creditos-pantalla">
    <div class="marca">SALTO SALVAJE</div>
    <div class="creditos-intro">
      <h2>HECHO PARA<br />SEGUIR SALTANDO.</h2>
      <p>Una aventura de plataformas en tres mundos.</p>
      <strong>Gracias por llegar hasta el final.</strong>
      <button type="button" class="boton principal" @click="volver">Volver al menú →</button>
    </div>
    <section class="creditos-tarjeta">
      <h3>CRÉDITOS</h3>
      <dl>
        <dt>CONCEPTO Y DISEÑO</dt><dd>Equipo del proyecto</dd>
        <dt>DESARROLLO</dt><dd>Programación y sistemas de juego</dd>
        <dt>ARTE Y DIRECCIÓN VISUAL</dt><dd>Mundos y personajes cartoon</dd>
        <dt>AUDIO Y PRUEBAS</dt><dd>Sonido, música y control de calidad</dd>
      </dl>
    </section>
    <footer>{{ totalNiveles }} niveles. 3 mundos. Todos tus saltos cuentan.</footer>
  </section>
</template>
