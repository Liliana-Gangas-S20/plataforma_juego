// ============================================================
// Genera texturas de enemigos, jefes y escenarios.
// ============================================================

const ANIM_FRAME_RATE = 12

function crearHojaJugador(g) {
  const W = 48
  const H = 64
  const filas = 4
  const cols = 6
  g.clear()

  const dibujarCuerpo = (ox, oy, estado, dir) => {
    g.fillStyle(0x000000, 0.15)
    g.fillEllipse(ox + 24, oy + 58, 18, 6)

    g.fillStyle(0x4a3f58, 1)
    if (estado === 'idle') {
      g.fillRoundedRect(ox + 14, oy + 38, 8, 18, 3)
      g.fillRoundedRect(ox + 26, oy + 38, 8, 18, 3)
    } else if (estado === 'run') {
      const pierna = dir > 0 ? 8 : 16
      g.fillRoundedRect(ox + 14, oy + 38, 8, 18 - pierna, 3)
      g.fillRoundedRect(ox + 26, oy + 38 + pierna, 8, 18 - pierna, 3)
    } else if (estado === 'jump') {
      g.fillRoundedRect(ox + 16, oy + 34, 8, 14, 3)
      g.fillRoundedRect(ox + 24, oy + 34, 8, 14, 3)
    } else if (estado === 'attack') {
      g.fillRoundedRect(ox + 14, oy + 38, 8, 18, 3)
      g.fillRoundedRect(ox + 26, oy + 38, 8, 18, 3)
    }

    g.fillStyle(0x6c5ce7, 1)
    g.fillRoundedRect(ox + 12, oy + 20, 24, 20, 5)

    g.fillStyle(0xa29bfe, 1)
    if (estado === 'idle' || estado === 'jump') {
      g.fillRoundedRect(ox + 6, oy + 22, 8, 14, 3)
      g.fillRoundedRect(ox + 34, oy + 22, 8, 14, 3)
    } else if (estado === 'run') {
      g.fillRoundedRect(ox + 4, oy + 20 + (dir > 0 ? 4 : 0), 8, 14, 3)
      g.fillRoundedRect(ox + 36, oy + 20 + (dir > 0 ? 0 : 4), 8, 14, 3)
    } else if (estado === 'attack') {
      g.fillRoundedRect(ox + 6, oy + 22, 8, 14, 3)
      g.fillRect(ox + 34, oy + 22, 16, 8, 3)
    }

    g.fillStyle(0xffd6a5, 1)
    g.fillCircle(ox + 24, oy + 14, 10)
    g.fillStyle(0x6f4e37, 1)
    g.fillCircle(ox + 24, oy + 10, 9)
    g.fillRect(ox + 18, oy + 10, 12, 4)
    g.fillStyle(0x1d1a2f, 1)
    g.fillCircle(ox + 20, oy + 13, 1.5)
    g.fillCircle(ox + 28, oy + 13, 1.5)
    g.fillStyle(0xff6b6b, 1)
    g.fillRect(ox + 22, oy + 16, 4, 1)

    g.fillStyle(0xffd6a5, 1)
    g.fillRect(ox + 14, oy + 36, 20, 3)

    if (estado === 'attack' && dir > 0) {
      g.fillStyle(0xff4d9d, 1)
      g.fillCircle(ox + 46, oy + 32, 6)
    }
  }

  for (let i = 0; i < 4; i++) {
    const fase = Math.sin(i * 0.8) * 2
    dibujarCuerpo(i * W, 0, 'idle', 1)
    g.fillStyle(0x6c5ce7, 0.3)
    g.fillRect(12 + i * W, 20 + fase, 24, 2)
  }

  for (let i = 0; i < cols; i++) {
    const dir = i % 2 === 0 ? 1 : -1
    dibujarCuerpo(i * W, H, 'run', dir)
  }

  dibujarCuerpo(0, H * 2, 'jump', 1)
  dibujarCuerpo(W, H * 2, 'jump', 1)
  dibujarCuerpo(2 * W, H * 2, 'jump', 1)
  dibujarCuerpo(3 * W, H * 2, 'jump', 1)

  dibujarCuerpo(0, H * 3, 'attack', 1)
  dibujarCuerpo(W, H * 3, 'attack', 1)
  dibujarCuerpo(2 * W, H * 3, 'attack', 1)

  g.generateTexture('jugador-atlas', W * cols, H * filas)
}

function crearHojaEnemigo(g, clave, colorCuerpo, colorSombra, tipo) {
  const W = 48
  const H = 48
  const filas = 2
  const cols = 4
  g.clear()

  const dibujarEnemigo = (ox, oy, estado) => {
    g.fillStyle(colorSombra, 1)
    g.fillEllipse(ox + 24, oy + 40, 22, 6)

    g.fillStyle(colorCuerpo, 1)
    if (tipo === 'pradera') {
      g.fillRoundedRect(ox + 6, oy + 10, 36, 24, 8)
      g.fillStyle(0xffffff, 1)
      g.fillCircle(ox + 14, oy + 18, 6)
      g.fillCircle(ox + 34, oy + 18, 6)
      g.fillStyle(0x000000, 1)
      g.fillCircle(ox + 14, oy + 18, 2)
      g.fillCircle(ox + 34, oy + 18, 2)
      g.fillStyle(0xff4d9d, 1)
      g.fillCircle(ox + 20, oy + 26, 3)
      g.fillCircle(ox + 28, oy + 26, 3)
    } else if (tipo === 'cueva') {
      g.fillRoundedRect(ox + 4, oy + 12, 40, 22, 10)
      g.fillStyle(0xe0e0ff, 1)
      g.fillCircle(ox + 16, oy + 20, 5)
      g.fillCircle(ox + 32, oy + 20, 5)
      g.fillStyle(0x333355, 1)
      g.fillCircle(ox + 16, oy + 20, 2)
      g.fillCircle(ox + 32, oy + 20, 2)
      g.fillStyle(0x4da6ff, 1)
      g.fillCircle(ox + 24, oy + 28, 4)
    } else if (tipo === 'cielo') {
      g.fillRoundedRect(ox + 6, oy + 8, 36, 26, 9)
      g.fillStyle(0xfff0f0, 1)
      g.fillCircle(ox + 14, oy + 16, 5)
      g.fillCircle(ox + 34, oy + 16, 5)
      g.fillStyle(0x551122, 1)
      g.fillCircle(ox + 14, oy + 16, 2)
      g.fillCircle(ox + 34, oy + 16, 2)
      g.fillStyle(0xff4d9d, 1)
      g.fillCircle(ox + 24, oy + 24, 4)
    }

    g.fillStyle(colorSombra, 1)
    g.fillRoundedRect(ox + 10, oy + 32, 8, 10, 3)
    g.fillRoundedRect(ox + 30, oy + 32, 8, 10, 3)

    if (estado === 'hit') {
      g.fillStyle(0xffffff, 0.5)
      g.fillRoundedRect(ox + 6, oy + 10, 36, 24, 8)
    }
  }

  for (let i = 0; i < cols; i++) dibujarEnemigo(i * W, 0, 'idle')
  for (let i = 0; i < cols; i++) dibujarEnemigo(i * W, H, 'hit')

  g.generateTexture(clave, W * cols, H * filas)
}

function crearJefe(g, clave, colorPrimario, colorSecundario, tipo) {
  const W = 96
  const H = 96
  const filas = 3
  const cols = 4
  g.clear()

  const dibujarJefe = (ox, oy, estado) => {
    g.fillStyle(0x000000, 0.25)
    g.fillEllipse(ox + 48, oy + 82, 40, 10)

    g.fillStyle(colorPrimario, 1)
    g.fillRoundedRect(ox + 16, oy + 24, 64, 48, 14)

    g.fillStyle(colorSecundario, 1)
    g.fillRect(ox + 20, oy + 32, 24, 4)
    g.fillRect(ox + 52, oy + 32, 24, 4)
    g.fillRect(ox + 36, oy + 48, 24, 4)

    g.fillStyle(0xffffff, 1)
    g.fillCircle(ox + 30, oy + 34, 6)
    g.fillCircle(ox + 66, oy + 34, 6)
    g.fillStyle(0x000000, 1)
    g.fillCircle(ox + 30, oy + 34, 2.5)
    g.fillCircle(ox + 66, oy + 34, 2.5)

    g.fillStyle(0x330000, 1)
    g.fillRect(ox + 40, oy + 50, 16, 8)

    g.fillStyle(colorPrimario, 1)
    g.fillRoundedRect(ox + 4, oy + 36, 18, 40, 6)
    g.fillRoundedRect(ox + 74, oy + 36, 18, 40, 6)

    g.fillStyle(colorSecundario, 1)
    g.fillCircle(ox + 10, oy + 70, 8)
    g.fillCircle(ox + 86, oy + 70, 8)

    g.fillStyle(colorPrimario, 1)
    g.fillRoundedRect(ox + 28, oy + 68, 16, 22, 5)
    g.fillRoundedRect(ox + 52, oy + 68, 16, 22, 5)

    if (estado === 'attack') {
      g.fillStyle(0xff0000, 0.6)
      g.fillCircle(ox + 48, oy + 48, 20)
    }
    if (estado === 'hurt') {
      g.fillStyle(0xffffff, 0.6)
      g.fillRoundedRect(ox + 16, oy + 24, 64, 48, 14)
    }
  }

  for (let i = 0; i < cols; i++) dibujarJefe(i * W, 0, 'idle')
  for (let i = 0; i < cols; i++) dibujarJefe(i * W, H, 'attack')
  for (let i = 0; i < cols; i++) dibujarJefe(i * W, H * 2, 'hurt')

  g.generateTexture(clave, W * cols, H * filas)
}

function crearSuelo(g, clave, tierra, pasto, mancha, detalle) {
  g.clear()
  g.fillStyle(tierra, 1)
  g.fillRect(0, 0, 40, 40)
  g.fillStyle(pasto, 1)
  g.fillRect(0, 0, 40, 12)
  g.fillStyle(mancha, 1)
  g.fillRect(8, 18, 4, 4)
  g.fillRect(20, 22, 6, 3)
  g.fillRect(30, 16, 3, 3)
  g.fillStyle(detalle, 0.5)
  g.fillRect(12, 14, 3, 3)
  g.fillRect(28, 20, 4, 2)
  g.lineStyle(2, 0x14213d, 0.2)
  g.strokeRect(1, 1, 38, 38)
  g.generateTexture(clave, 40, 40)
}

function crearMoneda(g) {
  g.clear()
  g.fillStyle(0xffd34d, 0.2)
  g.fillCircle(24, 24, 23)
  g.fillStyle(0x9b5b13, 1)
  g.fillCircle(24, 24, 15)
  g.fillStyle(0xffc83d, 1)
  g.fillCircle(24, 24, 12)
  g.lineStyle(2, 0xffffb1, 0.95)
  g.strokeCircle(24, 24, 12)
  g.fillStyle(0xfff5c2, 1)
  g.fillTriangle(24, 16, 29, 24, 24, 32)
  g.fillTriangle(24, 16, 19, 24, 24, 32)
  g.fillStyle(0xffa924, 1)
  g.fillCircle(24, 24, 3)
  g.generateTexture('moneda', 48, 48)

  const gemas = [
    ['gema-bosque', 0x49cf91, 0xaaffc2, 0x146c61],
    ['gema-hielo', 0x67d9ff, 0xd7fbff, 0x2479b8],
    ['gema-volcan', 0xff754f, 0xffd17a, 0x9e2f42],
  ]
  for (const [clave, color, brillo, sombra] of gemas) {
    g.clear()
    g.fillStyle(sombra, 1)
    g.fillTriangle(24, 4, 41, 18, 24, 44)
    g.fillStyle(color, 1)
    g.fillTriangle(24, 4, 7, 18, 24, 44)
    g.fillStyle(brillo, 0.95)
    g.fillTriangle(24, 6, 14, 18, 24, 17)
    g.fillStyle(0xffffff, 0.78)
    g.fillTriangle(24, 7, 21, 14, 17, 15)
    g.lineStyle(2, 0xffffff, 0.68)
    g.lineBetween(24, 4, 41, 18)
    g.lineBetween(41, 18, 24, 44)
    g.lineBetween(24, 44, 7, 18)
    g.lineBetween(7, 18, 24, 4)
    g.generateTexture(clave, 48, 48)
  }

  g.clear()
  g.fillStyle(0xffd34d, 0.12)
  g.fillCircle(24, 24, 23)
  g.fillStyle(0xfff3a5, 0.2)
  g.fillCircle(24, 24, 15)
  g.generateTexture('moneda-halo', 48, 48)
}

function crearParticula(g) {
  g.clear()
  g.fillStyle(0xffffff, 1)
  g.fillCircle(4, 4, 4)
  g.generateTexture('particula', 8, 8)
}

function crearProyectil(g) {
  g.clear()
  g.fillStyle(0xff4d9d, 1)
  g.fillCircle(10, 10, 8)
  g.fillStyle(0xfff0f0, 1)
  g.fillCircle(8, 8, 3)
  g.generateTexture('enemigo-proyectil', 20, 20)
}

function crearCofre(g) {
  g.clear()
  g.fillStyle(0x8d6e63, 1)
  g.fillRoundedRect(4, 16, 24, 16, 4)
  g.fillStyle(0xffd600, 1)
  g.fillRect(10, 12, 12, 4)
  g.fillRect(14, 8, 4, 10)
  g.fillStyle(0xffca28, 1)
  g.fillCircle(16, 14, 2)
  g.fillStyle(0x5d4037, 1)
  g.fillRect(8, 20, 8, 4)
  g.fillRect(16, 20, 8, 4)
  g.generateTexture('cofre', 32, 32)
}

function crearNube(g) {
  g.clear()
  g.fillStyle(0xffffff, 0.9)
  g.fillCircle(18, 18, 14)
  g.fillCircle(32, 16, 16)
  g.fillCircle(48, 18, 14)
  g.fillCircle(32, 28, 14)
  g.generateTexture('nube', 64, 40)
}

export function crearTexturas(scene) {
  const g = scene.make.graphics({ x: 0, y: 0, add: false })

  g.fillStyle(0xffffff, 1)
  g.fillRect(0, 0, 4, 4)
  g.generateTexture('pixel', 4, 4)

  crearHojaEnemigo(g, 'enemigo-pradera', 0x62c653, 0x26764c, 'pradera')
  crearHojaEnemigo(g, 'enemigo-cueva', 0x8dd9f5, 0x397ca5, 'cueva')
  crearHojaEnemigo(g, 'enemigo-cielo', 0xff754f, 0x9e2f42, 'cielo')

  crearJefe(g, 'jefe-bosque', 0x4caf50, 0x2e7d32, 'bosque')
  crearJefe(g, 'jefe-hielo', 0x4fc3f7, 0x03a9f4, 'hielo')
  crearJefe(g, 'jefe-volcan', 0xff7043, 0xf44336, 'volcan')

  for (const clave of ['enemigo-pradera', 'enemigo-cueva', 'enemigo-cielo']) {
    scene.textures.addSpriteSheet(clave, scene.textures.get(clave), {
      frameWidth: 48,
      frameHeight: 48,
    })
  }
  for (const clave of ['jefe-bosque', 'jefe-hielo', 'jefe-volcan']) {
    scene.textures.addSpriteSheet(clave, scene.textures.get(clave), {
      frameWidth: 96,
      frameHeight: 96,
    })
  }

  crearProyectil(g)

  crearSuelo(g, 'suelo-pradera', 0xbc6c25, 0x80b918, 0x6a994e, 0x8d6e63)
  crearSuelo(g, 'suelo-cueva', 0x6c584c, 0x52796f, 0x3d405b, 0x455a64)
  crearSuelo(g, 'suelo-cielo', 0xf8f9fa, 0xffe8a3, 0xced4da, 0x78909c)

  crearMoneda(g)
  crearParticula(g)
  crearCofre(g)
  crearNube(g)

  g.destroy()
}

/**
 * Configura todas las animaciones del juego en el AnimationManager de Phaser
 */
export function crearAnimaciones(scene) {
  const a = scene.anims

  // --- JUGADOR ---
  a.create({
    key: 'jugador-idle',
    frames: [{ key: 'jugador-quieto', frame: '__BASE' }],
    frameRate: 1,
    repeat: -1,
  })

  a.create({
    key: 'jugador-run',
    frames: Array.from({ length: 6 }, (_value, index) => ({
      key: `jugador-paso${index + 1}`,
      frame: '__BASE',
    })),
    frameRate: ANIM_FRAME_RATE,
    repeat: -1,
  })

  a.create({
    key: 'jugador-jump',
    frames: [{ key: 'jugador-paso4', frame: '__BASE' }],
    frameRate: ANIM_FRAME_RATE,
    repeat: 0,
  })

  a.create({
    key: 'jugador-attack',
    frames: [
      { key: 'jugador-paso5', frame: '__BASE' },
      { key: 'jugador-paso6', frame: '__BASE' },
    ],
    frameRate: 20,
    repeat: 0,
  })

  // --- ENEMIGOS ---
  for (const clave of ['enemigo-pradera', 'enemigo-cueva', 'enemigo-cielo']) {
    a.create({
      key: `${clave}-idle`,
      frames: a.generateFrameNumbers(clave, { start: 0, end: 3 }),
      frameRate: ANIM_FRAME_RATE,
      repeat: -1,
    })
    a.create({
      key: `${clave}-hit`,
      frames: a.generateFrameNumbers(clave, { start: 4, end: 7 }),
      frameRate: 15,
      repeat: 0,
    })
  }

  // --- JEFES ---
  for (const clave of ['jefe-bosque', 'jefe-hielo', 'jefe-volcan']) {
    a.create({
      key: `${clave}-idle`,
      frames: a.generateFrameNumbers(clave, { start: 0, end: 3 }),
      frameRate: 8,
      repeat: -1,
    })
    a.create({
      key: `${clave}-attack`,
      frames: a.generateFrameNumbers(clave, { start: 4, end: 7 }),
      frameRate: 14,
      repeat: 0,
    })
    a.create({
      key: `${clave}-hurt`,
      frames: a.generateFrameNumbers(clave, { start: 8, end: 11 }),
      frameRate: 12,
      repeat: 0,
    })
  }
}
