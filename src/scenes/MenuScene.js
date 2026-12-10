import Phaser from 'phaser'

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu')
  }

  create() {
    this.cameras.main.setBackgroundColor('#8ecae6')

    const cielo = this.add.graphics()
    cielo.fillStyle(0xcaf0f8, 1)
    cielo.fillRect(0, 0, 800, 280)

    const lejos = this.add.graphics()
    lejos.fillStyle(0x95d5b2, 1)
    lejos.fillEllipse(160, 470, 420, 220)
    lejos.fillEllipse(560, 490, 480, 240)

    const cerca = this.add.graphics()
    cerca.fillStyle(0x2d6a4f, 1)
    cerca.fillEllipse(400, 620, 980, 320)

    this.add.image(180, 520, 'suelo-pradera').setScale(2.4)
    this.add.image(620, 500, 'suelo-pradera').setScale(2)
    this.add.image(250, 430, 'jugador').setOrigin(0.5, 1)
    this.add.image(560, 455, 'enemigo-pradera').setOrigin(0.5, 1)
    this.add.image(430, 360, 'moneda').setScale(1.6)
    this.add.image(690, 470, 'cofre').setOrigin(0.5, 1).setScale(0.35)

    this.nubes = [
      this.add.image(80, 90, 'nube'),
      this.add.image(360, 50, 'nube').setScale(0.8),
      this.add.image(680, 120, 'nube').setScale(1.1),
    ]
  }

  update(_tiempo, delta) {
    for (const nube of this.nubes) {
      nube.x -= 0.02 * delta
      if (nube.x < -90) nube.x = 880
    }
  }
}
