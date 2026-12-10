import { eventBus, EVENTS } from '../events/eventBus'

function cuandoEsteListo(game, accion) {
  if (game.isBooted) {
    accion()
    return
  }
  game.events.once('ready', accion)
}

function irAlNivel(game, nivelId) {
  if (!nivelId) return
  const level = game.scene.getScene('Level')
  if (level?.scene?.isActive()) {
    level.scene.restart({ nivelId })
    return
  }
  if (game.scene.isActive('Menu')) game.scene.stop('Menu')
  if (game.scene.isActive('GameOver')) game.scene.stop('GameOver')
  game.scene.start('Level', { nivelId })
}

function irAlMenu(game) {
  if (game.scene.isActive('Level')) game.scene.stop('Level')
  if (game.scene.isActive('GameOver')) game.scene.stop('GameOver')
  if (!game.scene.isActive('Menu')) game.scene.start('Menu')
}

// Boot se duerme y Menu/Level no conviven. Este puente queda vivo
// para que level-start y level-exit no se pierdan entre escenas.
export function enlazarEnrutador(game) {
  const alEmpezar = (datos) => {
    cuandoEsteListo(game, () => irAlNivel(game, datos?.nivelId))
  }
  const alSalir = () => {
    cuandoEsteListo(game, () => irAlMenu(game))
  }
  const alReintentar = (datos) => {
    cuandoEsteListo(game, () => {
      const level = game.scene.getScene('Level')
      if (level?.scene?.isActive()) {
        level.cameras.main.fadeOut(350, 10, 30, 55)
        level.time.delayedCall(350, () => irAlNivel(game, datos?.nivelId))
        return
      }
      irAlNivel(game, datos?.nivelId)
    })
  }

  eventBus.on(EVENTS.LEVEL_START, alEmpezar)
  eventBus.on(EVENTS.LEVEL_EXIT, alSalir)
  eventBus.on(EVENTS.LEVEL_RETRY, alReintentar)

  return () => {
    eventBus.off(EVENTS.LEVEL_START, alEmpezar)
    eventBus.off(EVENTS.LEVEL_EXIT, alSalir)
    eventBus.off(EVENTS.LEVEL_RETRY, alReintentar)
  }
}
