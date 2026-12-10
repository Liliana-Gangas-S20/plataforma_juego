<script setup>
import { computed, ref } from 'vue'
import { activarAudio, alternarAudio, audioActivado, audioPreparado, sfx } from '../game/sonidos'

const activado = computed(audioActivado)
const errorAudio = ref('')

async function cambiar(evento) {
  evento.currentTarget.blur()
  errorAudio.value = ''
  if (!audioPreparado()) {
    const resultado = await activarAudio()
    if (resultado) sfx.confirmar()
    else errorAudio.value = 'Audio no disponible en este navegador'
    return
  }
  const encendido = alternarAudio()
  if (encendido) sfx.confirmar()
}
</script>

<template>
  <button
    type="button"
    class="boton audio-toggle"
    :aria-pressed="activado"
    :aria-label="activado ? 'Silenciar' : 'Activar sonido'"
    :title="errorAudio || (activado ? 'Silenciar' : 'Activar sonido')"
    @pointerdown.stop
    @click="cambiar"
  >
    <span aria-hidden="true">{{ activado ? '🔊' : '🔇' }}</span>
  </button>
</template>