import Phaser from 'phaser'

export default class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOver')
  }

  create() {
    this.cameras.main.setBackgroundColor('#3d0c11')

    const fondo = this.add.graphics()
    fondo.fillStyle(0x6a040f, 1)
    fondo.fillEllipse(200, 520, 460, 240)
    fondo.fillEllipse(620, 540, 500, 260)
    fondo.fillStyle(0x9b2226, 1)
    fondo.fillRect(0, 500, 800, 100)

    const jugador = this.add.image(400, 500, 'jugador').setOrigin(0.5, 1).setAngle(78)
    this.tweens.add({
      targets: jugador,
      angle: 92,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    })
  }
}
