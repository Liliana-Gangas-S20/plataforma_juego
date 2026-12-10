import Phaser from 'phaser'

// Único puente entre Vue y Phaser. Los nombres van en inglés con guion.
export const eventBus = new Phaser.Events.EventEmitter()

export const EVENTS = {
  LEVEL_START: 'level-start',
  LEVEL_COMPLETE: 'level-complete',
  COIN_COLLECTED: 'coin-collected',
  PLAYER_DIED: 'player-died',
  // Pinia no puede leer vidas desde Phaser: avisa cuando llegan a 0.
  GAME_OVER: 'game-over',
  // Pinia tampoco puede reiniciar la escena: avisa si aún quedan vidas.
  LEVEL_RETRY: 'level-retry',
  // Sin este evento el juego seguiría corriendo detrás del modal.
  PAUSE_TOGGLED: 'pause-toggled',
  // La pausa puede volver al selector; Phaser tiene que cerrar el nivel.
  LEVEL_EXIT: 'level-exit',
}
