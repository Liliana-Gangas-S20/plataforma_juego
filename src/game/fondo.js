import Phaser from 'phaser'

const TEMAS = {
  pradera: {
    cieloSuperior: 0x123d58,
    cieloInferior: 0x68d4bf,
    colina: 0x174c48,
    colinaLejos: 0x86d8bc,
    luz: 0xffe6a1,
    vacio: 0x102e4c,
  },
  cueva: {
    cieloSuperior: 0x161b42,
    cieloInferior: 0x687fbc,
    colina: 0x30345f,
    colinaLejos: 0xb7d8f3,
    luz: 0x9fe5ff,
    vacio: 0x283656,
  },
  cielo: {
    cieloSuperior: 0x25183e,
    cieloInferior: 0x9f4350,
    colina: 0x371c36,
    colinaLejos: 0xc36a61,
    luz: 0xffa653,
    vacio: 0x421f36,
  },
}

function dibujarMontanas(scene, nivel, tema, ancho, alto) {
  const lejos = scene.add.graphics()
  if (nivel.tema === 'cueva') {
    for (let x = -80; x < ancho + 240; x += 260) {
      lejos.fillStyle(tema.colinaLejos, 0.72)
      lejos.fillTriangle(x, alto - 90, x + 120, alto - 350, x + 270, alto - 90)
      lejos.fillStyle(0xf5fbff, 0.9)
      lejos.fillTriangle(x + 78, alto - 260, x + 120, alto - 350, x + 165, alto - 275)
    }
  } else if (nivel.tema === 'cielo') {
    for (let x = -80; x < ancho + 240; x += 300) {
      lejos.fillStyle(tema.colinaLejos, 0.68)
      lejos.fillTriangle(x, alto - 70, x + 100, alto - 300, x + 220, alto - 70)
      lejos.fillStyle(0xffb347, 0.9)
      lejos.fillTriangle(x + 75, alto - 130, x + 100, alto - 215, x + 125, alto - 130)
    }
  } else {
    for (let x = 20; x < ancho + 200; x += 240) {
      lejos.fillStyle(tema.colinaLejos, 0.8)
      lejos.fillEllipse(x, alto - 70, 320, 200)
      lejos.fillStyle(0x164f4a, 0.9)
      lejos.fillTriangle(x - 70, alto - 80, x, alto - 250, x + 75, alto - 80)
      lejos.fillTriangle(x + 35, alto - 75, x + 115, alto - 230, x + 190, alto - 75)
    }
  }
  lejos.setScrollFactor(0.25)
  lejos.setDepth(-2)

  const cerca = scene.add.graphics()
  cerca.fillStyle(tema.colina, 0.88)
  for (let x = 80; x < ancho + 200; x += 200) {
    cerca.fillEllipse(x, alto + 10, 260, 170)
    if (nivel.tema === 'pradera') {
      cerca.fillTriangle(x - 76, alto - 7, x - 30, alto - 140, x + 8, alto - 7)
      cerca.fillTriangle(x + 15, alto - 7, x + 60, alto - 116, x + 104, alto - 7)
    }
  }
  cerca.setScrollFactor(0.45)
  cerca.setDepth(-1)
}

function dibujarDetallesLejanos(scene, nivel, tema, ancho) {
  const detalles = scene.add.graphics()
  let indice = 0
  for (let x = 84; x < ancho + 100; x += 148) {
    const y = 55 + (indice * 53) % 205
    const color = nivel.tema === 'cielo' ? 0xffa653 : nivel.tema === 'cueva' ? 0xdaf6ff : 0xe7fff0
    detalles.fillStyle(color, nivel.tema === 'cielo' ? 0.28 : 0.35)
    if (indice % 3 === 0) {
      detalles.fillTriangle(x, y - 6, x + 4, y, x, y + 6)
      detalles.fillTriangle(x, y - 6, x - 4, y, x, y + 6)
    } else {
      detalles.fillCircle(x, y, indice % 2 === 0 ? 2 : 1.5)
    }
    indice += 1
  }
  detalles.setScrollFactor(0.16)
  detalles.setDepth(-1)

  const brasa = scene.add.circle(
    Math.min(ancho - 100, 640),
    126,
    nivel.tema === 'cielo' ? 72 : 54,
    tema.luz,
    nivel.tema === 'pradera' ? 0.28 : 0.2,
  )
  brasa.setBlendMode(Phaser.BlendModes.ADD)
  brasa.setScrollFactor(0.08)
  brasa.setDepth(-2)

  const centroLuz = scene.add.circle(
    Math.min(ancho - 100, 640),
    126,
    nivel.tema === 'cielo' ? 23 : 31,
    nivel.tema === 'pradera' ? 0xffefb5 : tema.luz,
    0.78,
  )
  centroLuz.setScrollFactor(0.08)
  centroLuz.setDepth(-2)
}

function crearMotitas(scene, nivel, ancho, alto) {
  const color = nivel.tema === 'cielo' ? 0xffa653 : nivel.tema === 'cueva' ? 0xc9f0ff : 0xeaffb0
  for (let indice = 0; indice < 18; indice += 1) {
    const x = 100 + (indice * 211) % Math.max(1, ancho - 180)
    const y = 140 + (indice * 79) % Math.max(1, alto - 220)
    const motita = scene.add.circle(x, y, indice % 4 === 0 ? 3 : 2, color, 0.62)
    motita.setBlendMode(Phaser.BlendModes.ADD)
    motita.setScrollFactor(0.42)
    motita.setDepth(4)
    scene.tweens.add({
      targets: motita,
      alpha: { from: 0.18, to: 0.85 },
      scale: { from: 0.75, to: 1.4 },
      y: y - 12,
      duration: 1800 + (indice % 5) * 280,
      yoyo: true,
      repeat: -1,
      delay: indice * 75,
      ease: 'Sine.easeInOut',
    })
  }
}

export function dibujarFondo(scene, nivel) {
  const tema = TEMAS[nivel.tema] ?? TEMAS.pradera
  const ancho = nivel.anchoMundo
  const alto = nivel.altoMundo

  scene.cameras.main.setBackgroundColor(tema.cieloSuperior)
  const cielo = scene.add.graphics()
  cielo.fillGradientStyle(
    tema.cieloSuperior,
    tema.cieloSuperior,
    tema.cieloInferior,
    tema.cieloInferior,
  )
  cielo.fillRect(0, 0, 800, 600)
  cielo.setScrollFactor(0)
  cielo.setDepth(-4)

  dibujarMontanas(scene, nivel, tema, ancho, alto)
  dibujarDetallesLejanos(scene, nivel, tema, ancho)
  crearMotitas(scene, nivel, ancho, alto)

  if (nivel.tema === 'cueva') {
    const cristales = scene.add.graphics()
    cristales.fillStyle(0xe4f6ff, 0.68)
    for (let x = 120; x < ancho; x += 340) {
      cristales.fillTriangle(x, 200, x + 28, 90, x + 56, 200)
      cristales.fillStyle(0x8bdcf5, 0.58)
      cristales.fillTriangle(x + 40, 200, x + 62, 120, x + 82, 200)
      cristales.fillStyle(0xe4f6ff, 0.68)
    }
    cristales.setScrollFactor(0.2)
    cristales.setDepth(2)
  } else if (nivel.tema === 'cielo') {
    const volcanes = scene.add.graphics()
    volcanes.lineStyle(5, 0xff823a, 0.76)
    for (let x = 140; x < ancho; x += 430) {
      volcanes.beginPath()
      volcanes.moveTo(x, alto - 100)
      volcanes.lineTo(x + 80, alto - 230)
      volcanes.lineTo(x + 130, alto - 185)
      volcanes.lineTo(x + 205, alto - 300)
      volcanes.lineTo(x + 290, alto - 100)
      volcanes.strokePath()
    }
    volcanes.setScrollFactor(0.2)
    volcanes.setDepth(2)
  } else {
    const nubes = Math.max(4, Math.round(ancho / 420))
    for (let i = 0; i < nubes; i += 1) {
      const nube = scene.add.image(160 + i * 420, 78 + (i % 3) * 34, 'nube')
      nube.setScrollFactor(0.12)
      nube.setScale(0.75 + (i % 3) * 0.18)
      nube.setAlpha(0.72)
      nube.setDepth(2)
    }
  }

  const vacio = scene.add.rectangle(ancho / 2, alto - 28, ancho + 400, 120, tema.vacio)
  vacio.setDepth(3)
}

