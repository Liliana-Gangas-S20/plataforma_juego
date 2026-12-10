import Phaser from 'phaser'
import BootScene from '../scenes/BootScene'
import MenuScene from '../scenes/MenuScene'
import LevelScene from '../scenes/LevelScene'
import GameOverScene from '../scenes/GameOverScene'
import { enlazarEnrutador } from './enrutador'

// Phaser 3: Arcade Physics y las escenas de esta versión son las que usa el diseño.
export function crearConfig(parent) {
  return {
    type: Phaser.AUTO,
    parent,
    width: 800,
    height: 600,
    backgroundColor: '#8ecae6',
    banner: false,
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { y: 1250 },
        debug: false,
      },
    },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [BootScene, MenuScene, LevelScene, GameOverScene],
  }
}

let juego = null
let soltarEnrutador = null

export function mountGame(parent) {
  if (juego) return juego
  juego = new Phaser.Game(crearConfig(parent))
  soltarEnrutador = enlazarEnrutador(juego)
  requestAnimationFrame(() => juego.scale.refresh())
  return juego
}

export function destroyGame() {
  soltarEnrutador?.()
  soltarEnrutador = null
  juego?.destroy(true)
  juego = null
}
