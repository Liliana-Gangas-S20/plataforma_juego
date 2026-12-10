import Phaser from 'phaser'
import { eventBus, EVENTS } from '../events/eventBus'
import { obtenerNivel } from '../data/catalogoNiveles'
import { obtenerMonedasNivel } from '../data/monedasNivel'
import { LORE_MUNDOS } from '../data/loreMundos'
import { dibujarFondo } from '../game/fondo'
import { sfx } from '../game/sonidos'

const VELOCIDAD = 260
const VELOCIDAD_DASH = 700
const SALTO = -640
const SALTO_PARED = -560
const GRAVEDAD = 1300
const GRAVEDAD_CAYENTE = 1800
const COYOTE_MS = 140
const BUFFER_MS = 160
const DASH_COOLDOWN_MS = 900
const DASH_DURACION_MS = 220
const PUNTOS_POR_SAPITO = 100

export default class LevelScene extends Phaser.Scene {
  constructor() { super('Level') }

  create(datos) {
    this.nivelId = datos?.nivelId
    this.pausado = false
    this.muerto = false
    this.terminado = false
    this.coyoteHasta = 0
    this.saltoHasta = 0
    this.saltoPresionado = false
    this.enemigos = []
    this.jefe = null
    this.esNivelJefe = false
    this.dialogoActivo = false
    this.dashUltimoUso = 0
    this.dashHasta = 0
    this.dashDireccion = 0
    this.tocandoPared = false
    this.paredDireccion = 0
    this.ataqueHasta = 0
    this.ataqueRango = 40
    this.avisoJefe = []

    const nivel = obtenerNivel(this.nivelId)
    if (!nivel) {
      this.add.text(400, 300, 'Nivel no encontrado', { fontSize: '32px', color: '#ff6b6b' }).setOrigin(0.5)
      return
    }

    this.nivel = nivel
    this.esNivelJefe = !!nivel.jefe
    this.progresoNivel = (nivel.mundo - 1) * 10 + nivel.nivel
    this.altoMundo = nivel.altoMundo
    this.anchoMundo = nivel.anchoMundo

    this.physics.world.gravity.y = GRAVEDAD
    this.physics.world.setBounds(0, -400, nivel.anchoMundo, nivel.altoMundo + 800)
    this.physics.world.setBoundsCollision(false, false, false, false)

    dibujarFondo(this, nivel)
    this.crearPlataformas(nivel)
    this.crearJugador(nivel)
    this.crearEnemigos(nivel)
    if (this.esNivelJefe && nivel.jefe) this.crearJefe(nivel.jefe)

    this.grupoProyectiles = this.physics.add.group()
    this.crearMonedas(nivel)
    this.crearMeta(nivel)
    this.crearPista(nivel)

    this.physics.add.collider(this.jugador, this.plataformas)
    this.physics.add.collider(this.grupoEnemigos, this.plataformas)
    if (this.jefe) this.physics.add.collider(this.jefe, this.plataformas)

    this.physics.add.overlap(this.jugador, this.monedas, (_j, m) => this.recogerMoneda(m))
    this.physics.add.overlap(this.jugador, this.sueloMortal, () => this.morir())
    this.physics.add.overlap(this.jugador, this.grupoEnemigos, (_j, e) => this.colisionEnemigo(e))
    if (this.jefe) this.physics.add.overlap(this.jugador, this.jefe, (_j, j) => this.colisionJefe(j))
    this.physics.add.overlap(this.jugador, this.grupoProyectiles, (_j, p) => { p.destroy(); this.recibirDanio() })
    this.physics.add.collider(this.grupoProyectiles, this.plataformas, (p) => { if (p.active) p.destroy() })
    this.physics.add.overlap(this.jugador, this.meta, () => { if (this.esNivelJefe && this.jefe && this.jefe.getData('vida') > 0) return; this.ganar() })

    this.cameras.main.setBounds(0, 0, nivel.anchoMundo, nivel.altoMundo)
    this.cameras.main.startFollow(this.jugador, true, 0.12, 0.12)
    this.cameras.main.fadeIn(250, 10, 30, 55)

    this.cursores = this.input.keyboard.createCursorKeys()
    this.teclas = this.input.keyboard.addKeys({ w: Phaser.Input.Keyboard.KeyCodes.W, a: Phaser.Input.Keyboard.KeyCodes.A, d: Phaser.Input.Keyboard.KeyCodes.D, shift: Phaser.Input.Keyboard.KeyCodes.SHIFT, space: Phaser.Input.Keyboard.KeyCodes.SPACE })
    this.input.keyboard.addCapture([Phaser.Input.Keyboard.KeyCodes.UP, Phaser.Input.Keyboard.KeyCodes.LEFT, Phaser.Input.Keyboard.KeyCodes.RIGHT, Phaser.Input.Keyboard.KeyCodes.W, Phaser.Input.Keyboard.KeyCodes.A, Phaser.Input.Keyboard.KeyCodes.D, Phaser.Input.Keyboard.KeyCodes.SHIFT, Phaser.Input.Keyboard.KeyCodes.SPACE])

    const loreInicial = nivel.nivel === 1 ? LORE_MUNDOS[nivel.mundo] : null
    const dialogoInicio = nivel.jefe?.dialogoInicio || loreInicial?.dialogoInicio
    if (nivel.jefe) {
      this.iniciarCinematicaJefe(nivel.jefe, dialogoInicio)
    } else if (dialogoInicio) {
      const personaje = loreInicial ? 'NARRADOR' : 'JEFE'
      this.time.delayedCall(500, () => {
        this.mostrarDialogo(dialogoInicio, () => { this.physics.resume() }, personaje)
      })
      this.physics.pause()
    }
  }

  crearPlataformas(nivel) {
    this.plataformas = this.physics.add.staticGroup()
    const plataformas = nivel.plataformas ?? []
    const paleta = {
      pradera: { sombra: 0x142d35, lado: 0x72513a, cara: 0x93633e, cima: 0x62ad53, brillo: 0xb2e77b, detalle: 0x314b39 },
      cueva: { sombra: 0x17203f, lado: 0x34486d, cara: 0x536e9a, cima: 0x91c9ef, brillo: 0xdaf6ff, detalle: 0x253650 },
      cielo: { sombra: 0x291832, lado: 0x513345, cara: 0x774351, cima: 0xe87548, brillo: 0xffc06a, detalle: 0x352139 },
    }[nivel.tema]
    const artePlataformas = this.add.graphics().setDepth(12)
    const inicio = nivel.jugadorInicio
    const inicioCubierto = plataformas.some((p) =>
      inicio.x >= p.x && inicio.x <= p.x + p.ancho && p.y === inicio.y,
    )
    const plataformasConInicio = inicioCubierto
      ? plataformas
      : [{ x: Math.max(0, inicio.x - 96), y: inicio.y, ancho: 192 }, ...plataformas]
    for (const p of plataformasConInicio) {
      const s = this.plataformas.create(p.x + p.ancho / 2, p.y, 'suelo-' + nivel.tema)
      s.setDisplaySize(p.ancho, 40)
      s.body.setSize(p.ancho, 32)
      s.body.setOffset(0, 4)
      s.refreshBody()
      s.setVisible(false)

      const arriba = p.y - 20
      artePlataformas.fillStyle(paleta.sombra, 0.38)
      artePlataformas.fillRoundedRect(p.x + 5, arriba + 9, p.ancho - 2, 36, 10)
      artePlataformas.fillStyle(paleta.lado, 1)
      artePlataformas.fillRoundedRect(p.x, arriba, p.ancho, 38, 9)
      artePlataformas.fillStyle(paleta.cara, 1)
      artePlataformas.fillRoundedRect(p.x + 2, arriba + 6, p.ancho - 4, 30, 7)
      artePlataformas.fillStyle(paleta.cima, 1)
      artePlataformas.fillRoundedRect(p.x, arriba, p.ancho, 13, 7)
      artePlataformas.fillStyle(paleta.brillo, 0.75)
      artePlataformas.fillRoundedRect(p.x + 9, arriba + 2, p.ancho - 18, 3, 2)

      for (let x = p.x + 32; x < p.x + p.ancho - 12; x += 70) {
        artePlataformas.lineStyle(2, paleta.detalle, 0.28)
        artePlataformas.lineBetween(x, arriba + 18, x, arriba + 31)
        if (nivel.tema === 'pradera') {
          artePlataformas.fillStyle(paleta.brillo, 0.85)
          artePlataformas.fillTriangle(x + 3, arriba + 4, x + 8, arriba - 4, x + 13, arriba + 4)
        } else if (nivel.tema === 'cueva') {
          artePlataformas.fillStyle(paleta.brillo, 0.72)
          artePlataformas.fillTriangle(x + 3, arriba + 11, x + 8, arriba + 2, x + 13, arriba + 11)
        } else {
          artePlataformas.lineStyle(2, paleta.brillo, 0.68)
          artePlataformas.lineBetween(x + 4, arriba + 23, x + 9, arriba + 28)
          artePlataformas.lineBetween(x + 9, arriba + 28, x + 14, arriba + 21)
        }
      }
    }
    this.sueloMortal = this.add.rectangle(nivel.anchoMundo / 2, nivel.altoMundo + 60, nivel.anchoMundo + 400, 40)
    this.physics.add.existing(this.sueloMortal, true)
  }

  crearJugador(nivel) {
    this.jugador = this.physics.add.sprite(nivel.jugadorInicio.x, nivel.jugadorInicio.y - 20, 'jugador-quieto')
    this.jugador.setOrigin(0.5, 1)
    this.jugador.setDisplaySize(80, 80)
    this.jugador.body.setSize(150, 260)
    this.jugador.body.setOffset(125, 140)
    this.jugador.setCollideWorldBounds(false)
    this.jugador.setMaxVelocity(400, 1100)
    this.jugador.setDepth(30)
    this.jugador.play('jugador-idle')
    this.jugador.setData('vida', 3)
    this.jugador.setData('invulnerableHasta', 0)
    this.jugador.setData('mirandoDerecha', true)
  }

  crearEnemigos(nivel) {
    this.grupoEnemigos = this.physics.add.group()
    const textura = `enemigo-${nivel.tema}`
    for (const [indice, datos] of (nivel.enemigos ?? []).entries()) {
      const e = this.grupoEnemigos.create(datos.x, datos.y - 8, textura)
      e.setOrigin(0.5, 1)
      e.setDisplaySize(56, 56)
      e.body.setSize(32, 32)
      e.body.setOffset(8, 12)
      e.body.setAllowGravity(false)
      e.setImmovable(true)
      e.setMaxVelocity(350, 900)
      e.setDepth(25)
      e.setData('minX', datos.minX)
      e.setData('maxX', datos.maxX)
      const fv = 1 + Math.min((this.progresoNivel - 1) * 0.012, 0.4)
      e.setData('velocidad', Math.min(240, datos.velocidad * fv))
      e.setData('persigue', datos.persigue ?? this.progresoNivel >= 4)
      const puedeDisparar = this.progresoNivel >= 7 && (this.progresoNivel >= 20 || indice % 2 === 0)
      e.setData('dispara', datos.dispara ?? puedeDisparar)
      e.setData('dir', datos.x >= datos.maxX ? -1 : 1)
      e.setData('origenX', datos.x)
      e.setData('vida', 1)
      e.setData('modo', 'patrulla')
      e.setData('siguienteEmbestida', this.time.now + 1500 + indice * 500)
      e.setData('siguienteDisparo', this.time.now + 2000 + indice * 600)
      e.play(`enemigo-${nivel.tema}-idle`)
      this.enemigos.push(e)
    }
  }

  crearJefe(datosJefe) {
    const { x, y, vida, tipo, dialogoDerrota } = datosJefe
    const clave = `jefe-${tipo}`
    this.jefe = this.physics.add.sprite(x, y - 20, clave)
    this.jefe.setOrigin(0.5, 1)
    this.jefe.setDisplaySize(110, 110)
    this.jefe.body.setSize(60, 70)
    this.jefe.body.setOffset(18, 22)
    this.jefe.setMaxVelocity(200, 900)
    this.jefe.setDepth(35)
    this.jefe.setData('vida', vida)
    this.jefe.setData('vidaMax', vida)
    this.jefe.setData('invulnerableHasta', 0)
    this.jefe.setData('tipo', tipo)
    this.jefe.setData('fase', 1)
    this.jefe.setData('dir', -1)
    this.jefe.setData('siguienteAccion', this.time.now + 2000)
    this.jefe.setData('dialogoDerrota', dialogoDerrota)
    this.jefe.play(clave + '-idle')
    const colorAura = { bosque: 0x8be56a, hielo: 0x8feaff, volcan: 0xff794a }[tipo]
    const aura = this.add.circle(x, y - 66, 78, colorAura, 0.13)
    aura.setBlendMode(Phaser.BlendModes.ADD)
    aura.setDepth(34)
    this.jefe.setData('aura', aura)
    this.tweens.add({
      targets: aura,
      scale: { from: 0.82, to: 1.24 },
      alpha: { from: 0.08, to: 0.3 },
      duration: 1100,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    })
    this.barraVidaJefe = this.add.graphics()
    this.actualizarBarraVidaJefe()
    this.barraVidaJefe.setScrollFactor(0)
    this.barraVidaJefe.setDepth(60)
    const nombreJefe = LORE_MUNDOS[this.nivel.mundo]?.jefe || 'GUARDIÁN'
    this.nombreBarraJefe = this.add.text(400, 185, nombreJefe.toUpperCase(), {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '13px',
      color: '#f5f7ff',
      fontStyle: 'bold',
      letterSpacing: 2,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(60)
  }

  crearMonedas(nivel) {
    this.monedas = this.physics.add.group()
    for (const [indice, datos] of obtenerMonedasNivel(nivel).entries()) {
      const halo = this.add.image(datos.x, datos.y, 'moneda-halo')
      if (datos.tipo !== 'moneda') {
        const colorHalo = {
          'gema-bosque': 0x75ffba,
          'gema-hielo': 0x89eaff,
          'gema-volcan': 0xff9a5d,
        }[datos.tipo]
        halo.setTint(colorHalo)
      }
      halo.setBlendMode(Phaser.BlendModes.ADD)
      halo.setDepth(19)
      halo.setAlpha(0.72)
      const m = this.monedas.create(datos.x, datos.y, datos.tipo)
      m.body.setAllowGravity(false)
      m.body.moves = false
      m.body.setCircle(datos.tipo === 'moneda' ? 16 : 18, 6, 6)
      m.setDisplaySize(datos.tipo === 'moneda' ? 32 : 40, datos.tipo === 'moneda' ? 32 : 40)
      m.setDepth(21)
      m.setData('halo', halo)
      m.setData('valor', datos.valor)
      this.tweens.add({
        targets: [m, halo],
        y: datos.y - 9,
        duration: 1250 + (indice % 4) * 150,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      })
      this.tweens.add({
        targets: halo,
        scale: { from: 0.78, to: 1.12 },
        alpha: { from: 0.35, to: 0.82 },
        duration: 1000 + (indice % 3) * 180,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      })
    }
  }

  crearMeta(nivel) {
    this.meta = this.physics.add.sprite(nivel.meta.x, nivel.meta.y - 10, 'cofre')
    this.meta.setOrigin(0.5, 1)
    this.meta.setDisplaySize(52, 52)
    this.meta.body.setAllowGravity(false)
    this.meta.body.moves = false
    this.meta.body.setSize(28, 36)
    this.meta.setDepth(18)
    this.tweens.add({ targets: this.meta, y: nivel.meta.y - 18, duration: 1200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' })
    this.tweens.add({ targets: this.meta, angle: 6, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' })
  }

  crearPista(nivel) {
    if (!nivel.pista) return
    this.pista = this.add.text(400, 90, nivel.pista, { fontFamily: 'Nunito, sans-serif', fontSize: '17px', color: '#ffffff', stroke: '#000000', strokeThickness: 4, padding: { x: 14, y: 8 }, wordWrap: { width: 640 } })
    this.pista.setOrigin(0.5, 0)
    this.pista.setScrollFactor(0)
    this.pista.setDepth(50)
    this.tweens.add({ targets: this.pista, alpha: 0, delay: 5000, duration: 800 })
  }

  crearParticulas(x, y, color, cantidad) {
    const p = this.add.particles(x, y, 'particula', { speed: { min: -120, max: 120 }, scale: { start: 0.6, end: 0 }, tint: color, blendMode: 'ADD', lifespan: 500, quantity: cantidad })
    this.time.delayedCall(600, () => p.destroy())
  }

  mostrarDialogo(texto, onFinish, personaje = null) {
    if (this.dialogoActivo) return
    this.dialogoActivo = true
    this.veloDialogo = this.add.rectangle(0, 0, 800, 600, 0x000000, 0.55)
    this.veloDialogo.setScrollFactor(0)
    this.veloDialogo.setDepth(100)
    this.cuadroDialogo = this.add.graphics()
    this.cuadroDialogo.fillStyle(0x1a1a2e, 0.95)
    this.cuadroDialogo.fillRoundedRect(60, 400, 680, 160, 20)
    this.cuadroDialogo.lineStyle(4, 0xffd34d, 1)
    this.cuadroDialogo.strokeRoundedRect(60, 400, 680, 160, 20)
    this.cuadroDialogo.setScrollFactor(0)
    this.cuadroDialogo.setDepth(101)
    this.nombreDialogo = this.add.text(100, 420, personaje || '???', { fontFamily: 'Nunito, sans-serif', fontSize: '18px', color: '#ffd34d', fontWeight: 'bold' })
    this.nombreDialogo.setScrollFactor(0)
    this.nombreDialogo.setDepth(102)
    this.textoDialogo = this.add.text(100, 455, '', { fontFamily: 'Nunito, sans-serif', fontSize: '19px', color: '#f0f0f0', wordWrap: { width: 620 } })
    this.textoDialogo.setScrollFactor(0)
    this.textoDialogo.setDepth(102)
    this.continuarDialogo = this.add.text(700, 535, '▶', { fontFamily: 'Nunito, sans-serif', fontSize: '20px', color: '#45e8e2' })
    this.continuarDialogo.setScrollFactor(0)
    this.continuarDialogo.setDepth(102)
    this.tweens.add({ targets: this.continuarDialogo, alpha: 0.3, duration: 600, yoyo: true, repeat: -1 })
    let indice = 0
    const escribir = () => {
      if (indice < texto.length) { this.textoDialogo.text += texto[indice]; indice++; sfx.confirmar(); this.time.delayedCall(25, escribir) } else { this.continuarDialogo.setAlpha(1) }
    }
    escribir()
    this.teclaDialogo = this.input.keyboard.addKey('SPACE')
    this.teclaDialogo.on('down', () => {
      if (indice < texto.length) { this.textoDialogo.text = texto; indice = texto.length; this.continuarDialogo.setAlpha(1) } else { this.cerrarDialogo(onFinish) }
    })
  }

  iniciarCinematicaJefe(datosJefe, dialogo) {
    this.physics.pause()
    const camara = this.cameras.main
    const zoom = 1.18
    const destinoX = Phaser.Math.Clamp(
      datosJefe.x - camara.width / (2 * zoom),
      0,
      this.anchoMundo - camara.width / zoom,
    )
    const destinoY = Phaser.Math.Clamp(
      datosJefe.y - camara.height / (2 * zoom),
      0,
      this.altoMundo - camara.height / zoom,
    )
    const nombreJefe = LORE_MUNDOS[this.nivel.mundo]?.jefe || 'GUARDIÁN'
    const color = { pradera: 0x9fe06b, cueva: 0x8feaff, cielo: 0xff9a5d }[this.nivel.tema]
    const escalaJefeX = this.jefe.scaleX
    const escalaJefeY = this.jefe.scaleY

    camara.stopFollow()
    this.jefe.setAlpha(0.35).setScale(escalaJefeX * 0.72, escalaJefeY * 0.72)
    this.tweens.add({
      targets: camara,
      scrollX: destinoX,
      scrollY: destinoY,
      zoom,
      duration: 950,
      ease: 'Cubic.easeInOut',
      onComplete: () => {
        this.jefe.setAlpha(1)
        this.tweens.add({
          targets: this.jefe,
          scaleX: escalaJefeX * 1.08,
          scaleY: escalaJefeY * 1.08,
          duration: 420,
          ease: 'Back.Out',
          onComplete: () => this.jefe.setScale(escalaJefeX, escalaJefeY),
        })
        this.crearParticulas(datosJefe.x, datosJefe.y - 52, color, 24)
        const tono = Phaser.Display.Color.IntegerToColor(color)
        camara.flash(180, tono.red, tono.green, tono.blue)
        this.screenShake(10, 300)
        this.mostrarAvisoJefe(nombreJefe.toUpperCase(), color, 2300, 'JEFE FINAL · MUNDO 0' + this.nivel.mundo)
        this.time.delayedCall(2300, () => {
          this.tweens.add({
            targets: camara,
            scrollX: 0,
            scrollY: 0,
            zoom: 1,
            duration: 900,
            ease: 'Cubic.easeInOut',
            onComplete: () => {
              camara.startFollow(this.jugador, true, 0.12, 0.12)
              if (dialogo) {
                this.mostrarDialogo(dialogo, () => {
                  this.jefe.setData('siguienteAccion', this.time.now + 2500)
                  this.physics.resume()
                }, 'JEFE')
              } else {
                this.jefe.setData('siguienteAccion', this.time.now + 2500)
                this.physics.resume()
              }
            },
          })
        })
      },
    })
  }

  mostrarAvisoJefe(titulo, color, duracion, etiqueta = '¡CUIDADO!') {
    this.avisoJefe.forEach((elemento) => elemento.destroy())
    const fondo = this.add.rectangle(400, 300, 620, 92, 0x071126, 0.9)
    fondo.setStrokeStyle(2, color, 0.85)
    fondo.setScrollFactor(0)
    fondo.setDepth(70)
    const textoEtiqueta = this.add.text(400, 270, etiqueta, {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '13px',
      color: '#b7c8df',
      fontStyle: 'bold',
      letterSpacing: 3,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(71)
    const textoTitulo = this.add.text(400, 305, titulo, {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '27px',
      color: Phaser.Display.Color.IntegerToColor(color).rgba,
      fontStyle: 'bold',
      stroke: '#071126',
      strokeThickness: 5,
      align: 'center',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(71)
    this.avisoJefe = [fondo, textoEtiqueta, textoTitulo]
    this.avisoJefe.forEach((elemento) => elemento.setAlpha(0))
    this.tweens.add({
      targets: this.avisoJefe,
      alpha: 1,
      y: '+=10',
      duration: 260,
      ease: 'Cubic.easeOut',
    })
    this.time.delayedCall(duracion, () => {
      this.tweens.add({
        targets: this.avisoJefe,
        alpha: 0,
        y: '-=10',
        duration: 220,
        onComplete: () => {
          this.avisoJefe.forEach((elemento) => elemento.destroy())
          this.avisoJefe = []
        },
      })
    })
  }

  cerrarDialogo(onFinish) {
    this.dialogoActivo = false
    this.teclaDialogo?.removeAllListeners()
    const elementos = [this.veloDialogo, this.cuadroDialogo, this.nombreDialogo, this.textoDialogo, this.continuarDialogo]
    elementos.forEach((elemento) => { if (elemento) elemento.destroy() })
    if (onFinish) onFinish()
  }

  atacar() {
    if (this.ataqueHasta > this.time.now) return
    this.ataqueHasta = this.time.now + 350
    this.jugador.anims.play('jugador-attack', true)
    sfx.confirmar()
    const dir = this.jugador.getData('mirandoDerecha') ? 1 : -1
    const hb = this.add.zone(this.jugador.x + dir * 30, this.jugador.y - 20, this.ataqueRango * 2, 40)
    this.physics.world.enable(hb)
    hb.body.setAllowGravity(false)
    hb.body.moves = false
    this.physics.add.overlap(hb, this.grupoEnemigos, (_h, e) => this.matarEnemigo(e))
    if (this.jefe) this.physics.add.overlap(hb, this.jefe, (_h, j) => this.dañarJefe())
    this.time.delayedCall(300, () => hb.destroy())
  }

  recibirDanio() {
    if (this.muerto || this.terminado) return
    if (this.time.now < this.jugador.getData('invulnerableHasta')) return
    this.jugador.setData('invulnerableHasta', this.time.now + 1200)
    this.jugador.setTint(0xff6b6b)
    this.time.delayedCall(1200, () => this.jugador.clearTint())
    sfx.muerte()
    this.jugador.setVelocity(this.jugador.flipX ? 250 : -250, -300)
    this.crearParticulas(this.jugador.x, this.jugador.y, 0xff6b6b, 10)
    this.screenShake(10, 200)
    eventBus.emit(EVENTS.PLAYER_DIED)
  }

  matarEnemigo(enemigo) {
    if (!enemigo.active) return
    const x = enemigo.x
    const y = enemigo.y
    enemigo.disableBody(true, true)
    sfx.muerte()
    this.crearParticulas(x, y, 0xffffff, 8)
    this.screenShake(6, 150)
    const t = enemigo.texture.key
    if (enemigo.anims) enemigo.anims.play(t + '-hit', true)
    eventBus.emit(EVENTS.ENEMY_KILLED, { puntos: PUNTOS_POR_SAPITO })
    this.mostrarPuntosSapito(x, y)
  }

  mostrarPuntosSapito(x, y) {
    const texto = this.add.text(x, y - 40, `+${PUNTOS_POR_SAPITO}`, {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '18px',
      color: '#b7f7ff',
      stroke: '#071126',
      strokeThickness: 4,
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(45)
    this.tweens.add({
      targets: texto,
      y: texto.y - 30,
      alpha: 0,
      duration: 700,
      ease: 'Cubic.easeOut',
      onComplete: () => texto.destroy(),
    })
  }

  dañarJefe() {
    if (!this.jefe || this.jefe.getData('vida') <= 0) return
    if (this.time.now < this.jefe.getData('invulnerableHasta')) return
    const vida = this.jefe.getData('vida') - 1
    this.jefe.setData('vida', vida)
    this.jefe.setData('invulnerableHasta', this.time.now + 800)
    this.jefe.anims.play(`jefe-${this.jefe.getData('tipo')}-hurt`, true)
    this.jefe.once('animationcomplete', () => {
      if (this.jefe?.active && this.jefe.getData('vida') > 0) {
        this.jefe.play(`jefe-${this.jefe.getData('tipo')}-idle`)
      }
    })
    this.crearParticulas(this.jefe.x, this.jefe.y, 0xff0000, 12)
    this.actualizarBarraVidaJefe()
    this.screenShake(12, 250)
    sfx.muerte()
    const vidaMaxima = this.jefe.getData('vidaMax')
    if (vida > 0 && vida <= Math.ceil(vidaMaxima / 2) && this.jefe.getData('fase') === 1) {
      this.jefe.setData('fase', 2)
      const color = { bosque: 0xb5ff63, hielo: 0xb7f7ff, volcan: 0xff6847 }[this.jefe.getData('tipo')]
      this.jefe.setTint(color)
      this.time.delayedCall(420, () => { if (this.jefe?.active) this.jefe.clearTint() })
      this.crearParticulas(this.jefe.x, this.jefe.y - 50, color, 18)
      this.mostrarAvisoJefe('¡FURIA DEL GUARDIÁN!', color, 1200, 'FASE FINAL')
      this.jefe.setData('siguienteAccion', this.time.now + 500)
    }
    if (vida <= 0) this.derrotarJefe()
  }

  derrotarJefe() {
    this.jefe.setData('vida', 0)
    this.physics.pause()
    const aura = this.jefe.getData('aura')
    if (aura) aura.destroy()
    this.jefe.disableBody(true, true)
    this.crearParticulas(this.jefe.x, this.jefe.y, 0xffd34d, 20)
    this.cameras.main.flash(280, 255, 227, 139)
    this.barraVidaJefe.clear()
    this.nombreBarraJefe.destroy()
    sfx.meta()
    const d = this.jefe.getData('dialogoDerrota')
    const color = { bosque: 0xb5ff63, hielo: 0xb7f7ff, volcan: 0xffa653 }[this.jefe.getData('tipo')]
    this.mostrarAvisoJefe('¡JEFE DERROTADO!', color, 1100, 'VICTORIA')
    this.time.delayedCall(1320, () => {
      if (d) this.mostrarDialogo(d, () => this.ganar(), 'NARRADOR')
      else this.ganar()
    })
  }

  actualizarBarraVidaJefe() {
    if (!this.jefe) return
    this.barraVidaJefe.clear()
    const v = this.jefe.getData('vida'), vm = this.jefe.getData('vidaMax'), pct = Math.max(0, v / vm)
    const x = 400 - 150, y = 210, w = 300, h = 18
    this.barraVidaJefe.fillStyle(0x000000, 0.6)
    this.barraVidaJefe.fillRoundedRect(x - 4, y - 4, w + 8, h + 8, 10)
    const color = { bosque: 0x78df69, hielo: 0x69d8ff, volcan: 0xff794a }[this.jefe.getData('tipo')]
    this.barraVidaJefe.fillStyle(0x261d36, 1)
    this.barraVidaJefe.fillRoundedRect(x, y, w * pct, h, 6)
    this.barraVidaJefe.fillStyle(color, 1)
    this.barraVidaJefe.fillRoundedRect(x, y, w * pct, h, 6)
    this.barraVidaJefe.lineStyle(3, color, 1)
    this.barraVidaJefe.strokeRoundedRect(x, y, w * pct, h, 6)
  }

  screenShake(int, d) { this.cameras.main.shake(d, int / 1000) }

  obtenerInput() {
    return {
      izquierda: this.cursores.left.isDown || this.teclas.a.isDown,
      derecha: this.cursores.right.isDown || this.teclas.d.isDown,
      salto: this.cursores.up.isDown || this.teclas.w.isDown,
      dash: this.teclas.shift.isDown,
      ataque: this.teclas.space.isDown,
    }
  }

  update() {
    if (!this.jugador?.body || this.muerto || this.terminado || this.dialogoActivo) return
    if (this.physics.world.isPaused) return
    this.actualizarDash()
    this.actualizarPared()
    this.moverJugador()
    this.actualizarJugador()
    this.moverEnemigos()
    if (this.jefe) this.moverJefe()
    if (this.jugador.body.bottom >= this.altoMundo + 8) this.morir()
  }

  actualizarDash() {
    const { dash, izquierda, derecha } = this.obtenerInput()
    if (dash && this.time.now > this.dashUltimoUso + DASH_COOLDOWN_MS && this.dashHasta <= this.time.now) {
      let dir = derecha ? 1 : izquierda ? -1 : (this.jugador.getData('mirandoDerecha') ? 1 : -1)
      this.dashDireccion = dir
      this.dashHasta = this.time.now + DASH_DURACION_MS
      this.dashUltimoUso = this.time.now
      this.jugador.setVelocityX(dir * VELOCIDAD_DASH)
      this.jugador.setTint(0x45e8e2)
      this.time.delayedCall(DASH_DURACION_MS, () => { if (this.jugador) this.jugador.clearTint() })
      sfx.confirmar()
      this.crearParticulas(this.jugador.x, this.jugador.y + 20, 0x45e8e2, 6)
      this.screenShake(8, 150)
    }
    if (this.dashHasta > this.time.now) this.jugador.setVelocityX(this.dashDireccion * VELOCIDAD_DASH)
  }

  actualizarPared() {
    const { salto } = this.obtenerInput()
    const enSuelo = this.jugador.body.blocked.down || this.jugador.body.touching.down
    const tp = this.jugador.body.blocked.left || this.jugador.body.blocked.right
    if (tp && !enSuelo && this.jugador.body.velocity.y > 0) {
      this.tocandoPared = true
      this.paredDireccion = this.jugador.body.blocked.left ? 1 : -1
      this.jugador.body.velocity.y = Math.min(this.jugador.body.velocity.y, 180)
    } else { this.tocandoPared = false }
    if (this.tocandoPared && salto && this.coyoteHasta <= this.time.now) {
      this.jugador.setVelocityX(this.paredDireccion * 300)
      this.jugador.setVelocityY(SALTO_PARED)
      this.tocandoPared = false
      sfx.salto()
      this.crearParticulas(this.jugador.x, this.jugador.y + 30, 0xffffff, 5)
    }
  }

  moverJugador() {
    const { izquierda, derecha, salto } = this.obtenerInput()
    if (this.dashHasta <= this.time.now) {
      if (izquierda && !derecha) { this.jugador.setVelocityX(-VELOCIDAD); this.jugador.setFlipX(true); this.jugador.setData('mirandoDerecha', false) }
      else if (derecha && !izquierda) { this.jugador.setVelocityX(VELOCIDAD); this.jugador.setFlipX(false); this.jugador.setData('mirandoDerecha', true) }
      else { this.jugador.setVelocityX(0) }
    }
    const enSuelo = this.jugador.body.blocked.down || this.jugador.body.touching.down
    const vx = Math.abs(this.jugador.body.velocity.x)
    if (enSuelo) {
      this.coyoteHasta = this.time.now + COYOTE_MS
      if (vx > 30 && !(this.dashHasta > this.time.now)) this.jugador.anims.play('jugador-run', true)
      else if (vx <= 30) this.jugador.anims.play('jugador-idle', true)
    } else { this.jugador.anims.play('jugador-jump', true) }
    if (salto && !this.saltoPresionado) this.saltoHasta = this.time.now + BUFFER_MS
    this.saltoPresionado = salto
    if (this.saltoHasta > this.time.now && this.coyoteHasta > this.time.now) {
      this.jugador.setVelocityY(SALTO); this.saltoHasta = 0; this.coyoteHasta = 0; sfx.salto(); this.crearParticulas(this.jugador.x, this.jugador.y + 30, 0xffffff, 6)
    }
    if (!salto && this.jugador.body.velocity.y < 0) this.jugador.setVelocityY(this.jugador.body.velocity.y * 0.6)
    if (this.jugador.body.velocity.y > 0) this.jugador.body.velocity.y += (GRAVEDAD_CAYENTE - GRAVEDAD) * 0.016
  }

  actualizarJugador() {
    const inv = this.jugador.getData('invulnerableHasta')
    if (this.time.now < inv) { this.jugador.setAlpha(Math.floor(this.time.now / 100) % 2 === 0 ? 0.5 : 1) }
    else { this.jugador.setAlpha(1) }
    if (this.jefe) this.actualizarBarraVidaJefe()
  }

  moverEnemigos() {
    for (const e of this.enemigos) {
      if (!e.active) continue
      const vel = e.getData('velocidad')
      const cd = Math.max(1200, 3500 - this.progresoNivel * 50)
      if (e.getData('dispara') && this.time.now >= e.getData('siguienteDisparo')) {
        const cerca = Math.abs(this.jugador.x - e.x) < 420 && Math.abs(this.jugador.y - e.y) < 250
        if (cerca) this.dispararEnemigo(e)
        e.setData('siguienteDisparo', this.time.now + cd)
      }
      let modo = e.getData('modo')
      const persigue = e.getData('persigue')
      if (modo === 'patrulla' && persigue && this.time.now >= e.getData('siguienteEmbestida')) {
        e.setData('siguienteEmbestida', this.time.now + cd + 500)
        const cerca = Math.abs(this.jugador.x - e.x) < 340 && Math.abs(this.jugador.y - e.y) < 160
        if (cerca) { modo = 'caza'; e.setData('modo', modo); e.setData('finEmbestida', this.time.now + 700 + this.progresoNivel * 6) }
      }
      if (modo === 'caza' && this.time.now >= e.getData('finEmbestida')) { modo = 'regreso'; e.setData('modo', modo) }
      if (modo === 'caza') {
        const objetivo = Phaser.Math.Clamp(this.jugador.x, e.getData('minX'), e.getData('maxX'))
        const dir = Math.sign(objetivo - e.x) || e.getData('dir')
        e.setVelocityX(dir * vel * 1.4)
        e.setFlipX(dir < 0)
        continue
      }
      if (modo === 'regreso') { const d = e.getData('origenX') - e.x; if (Math.abs(d) < 10) { modo = 'patrulla'; e.setData('modo', modo) } else { const dir = Math.sign(d); e.setVelocityX(dir * vel * 1.3); e.setFlipX(dir < 0); continue } }
      let dir = e.getData('dir')
      if (e.x <= e.getData('minX')) dir = 1
      if (e.x >= e.getData('maxX')) dir = -1
      e.setData('dir', dir)
      e.setVelocityX(dir * vel)
      e.setFlipX(dir < 0)
      const t = e.texture.key
      if (Math.abs(e.body.velocity.x) > 10) e.anims.play(t + '-idle', true)
    }
  }

  dispararEnemigo(enemigo) {
    const p = this.grupoProyectiles.create(enemigo.x, enemigo.y - 15, 'enemigo-proyectil')
    p.setDepth(22)
    p.body.setAllowGravity(false)
    p.body.setCircle(7, 3, 3)
    const ang = Phaser.Math.Angle.Between(enemigo.x, enemigo.y - 15, this.jugador.x, this.jugador.y - 20)
    const v = Math.min(300, 160 + this.progresoNivel * 3)
    p.setVelocity(Math.cos(ang) * v, Math.sin(ang) * v)
    sfx.disparo()
    this.time.delayedCall(2500, () => { if (p.active) p.destroy() })
  }

  moverJefe() {
    if (!this.jefe || this.jefe.getData('vida') <= 0) return
    const ahora = this.time.now
    const tipo = this.jefe.getData('tipo')
    if (ahora < this.jefe.getData('siguienteAccion')) return
    const fase = this.jefe.getData('fase')
    const enfriamiento = Math.max(950, (fase === 2 ? 2700 : 3500) - this.progresoNivel * 50)
    const ox = this.jefe.getData('origenX') || this.jefe.x
    if (!this.jefe.getData('origenX')) this.jefe.setData('origenX', this.jefe.x)
    const rango = 300
    let dir = this.jefe.getData('dir')
    if (this.jefe.x <= ox - rango) dir = 1
    if (this.jefe.x >= ox + rango) dir = -1
    this.jefe.setData('dir', dir)
    if (tipo === 'bosque') {
      if (Math.abs(this.jugador.x - this.jefe.x) < 500) {
        this.jefe.setVelocityY(fase === 2 ? -540 : -450)
        this.jefe.setVelocityX(dir * 100)
        this.jefe.anims.play('jefe-' + tipo + '-attack', true)
        this.time.delayedCall(700, () => { if (this.jefe.active) this.crearOndaChoque(this.jefe.x, this.jefe.y + 60) })
        if (fase === 2) this.time.delayedCall(900, () => { if (this.jefe.active) this.crearOndaChoque(this.jefe.x, this.jefe.y + 60) })
      }
    } else if (tipo === 'hielo') { this.dispararJefe(this.jefe, fase === 2 ? 5 : 3) }
    else if (tipo === 'volcan') { this.jefe.setVelocityY(fase === 2 ? -720 : -600); this.jefe.anims.play('jefe-' + tipo + '-attack', true) }
    this.jefe.setVelocityX(dir * (fase === 2 ? 190 : 150))
    this.jefe.setFlipX(dir < 0)
    this.jefe.setData('siguienteAccion', ahora + enfriamiento + Math.random() * 900)
  }

  crearOndaChoque(x, y) {
    const o = this.add.circle(x, y, 10, 0xffd34d, 0.8)
    o.setDepth(15)
    this.tweens.add({ targets: o, radius: 200, alpha: 0, duration: 500, onComplete: () => o.destroy() })
    this.physics.add.overlap(o, this.jugador, () => { this.recibirDanio() })
    this.time.delayedCall(500, () => { if (o) o.destroy() })
  }

  dispararJefe(origen, cantidad) {
    const tipo = origen.getData('tipo')
    if (tipo) {
      origen.anims.play(`jefe-${tipo}-attack`, true)
      origen.once('animationcomplete', () => {
        if (origen.active && origen.getData('vida') > 0) origen.play(`jefe-${tipo}-idle`)
      })
    }
    const ab = Phaser.Math.DegToRad(180)
    const paso = Phaser.Math.DegToRad(40)
    for (let i = 0; i < cantidad; i++) {
      const ang = ab + (i - Math.floor(cantidad / 2)) * paso
      const p = this.grupoProyectiles.create(origen.x, origen.y, 'enemigo-proyectil')
      p.setDepth(22)
      p.body.setAllowGravity(false)
      p.body.setCircle(7, 3, 3)
      p.setVelocity(Math.cos(ang) * 220, Math.sin(ang) * 220)
    }
    sfx.disparo()
  }

  recogerMoneda(m) {
    if (!m.active || this.muerto || this.terminado) return
    const halo = m.getData('halo')
    this.tweens.killTweensOf(m)
    if (halo) this.tweens.killTweensOf(halo)
    halo?.destroy()
    m.disableBody(true, true)
    sfx.moneda()
    const valor = m.getData('valor') ?? 1
    eventBus.emit(EVENTS.COIN_COLLECTED, { cantidad: valor })
    this.crearParticulas(m.x, m.y, 0xffd34d, 5)
    const textoMoneda = this.add.text(m.x, m.y - 18, `+${valor}`, {
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '20px',
      color: '#fff1a8',
      stroke: '#583512',
      strokeThickness: 4,
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(45)
    this.tweens.add({
      targets: textoMoneda,
      y: textoMoneda.y - 34,
      alpha: 0,
      duration: 600,
      ease: 'Cubic.easeOut',
      onComplete: () => textoMoneda.destroy(),
    })
  }

  colisionEnemigo(e) {
    if (this.ataqueHasta > this.time.now && this.jugador.body.velocity.y >= -50) { this.matarEnemigo(e); this.jugador.setVelocityY(SALTO * 0.45); this.crearParticulas(e.x, e.y, 0xff4d9d, 6) }
    else if (this.jugador.body.velocity.y > 0 && this.jugador.body.touching.down) { this.matarEnemigo(e); this.jugador.setVelocityY(SALTO * 0.5) }
    else { this.recibirDanio() }
  }

  colisionJefe(j) {
    if (this.ataqueHasta > this.time.now && this.jugador.body.velocity.y >= -50) { this.dañarJefe(); this.jugador.setVelocityY(SALTO * 0.45) }
    else if (this.jugador.body.velocity.y > 0 && this.jugador.body.touching.down) { this.dañarJefe(); this.jugador.setVelocityY(SALTO * 0.5) }
    else { this.recibirDanio() }
  }

  morir() {
    if (this.muerto || this.terminado) return
    this.muerto = true
    this.jugador.setTint(0xff6b6b)
    this.jugador.setVelocity(40 * (this.jugador.flipX ? -1 : 1), -350)
    sfx.muerte()
    this.crearParticulas(this.jugador.x, this.jugador.y, 0xff6b6b, 12)
    this.screenShake(15, 400)
    eventBus.emit(EVENTS.PLAYER_DIED)
    this.time.delayedCall(300, () => this.physics.pause())
  }

  ganar() {
    if (this.muerto || this.terminado) return
    this.terminado = true
    this.jugador.setVelocity(0, 0)
    this.physics.pause()
    sfx.meta()
    this.crearParticulas(this.jugador.x, this.jugador.y, 0xffd34d, 15)
    eventBus.emit(EVENTS.LEVEL_COMPLETE, { nivelId: this.nivelId })
  }
}