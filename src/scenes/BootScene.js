import Phaser from 'phaser'
import { crearTexturas, crearAnimaciones } from '../game/texturas'

export default class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot')
  }

  preload() {
    this.load.image('jugador-quieto', '/assets/quieto.png')
    for (let frame = 1; frame <= 6; frame++) {
      this.load.image(`jugador-paso${frame}`, `/assets/paso${frame}.png`)
    }
  }

  create() {
    crearTexturas(this)
    crearAnimaciones(this)
    this.cameras.main.setVisible(false)
    this.scene.launch('Menu')
    this.scene.sendToBack('Boot')
  }
}
