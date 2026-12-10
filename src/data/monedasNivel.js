export function obtenerMonedasNivel(nivel) {
  const monedas = nivel.monedas ?? []
  if (monedas.length < 4) {
    return monedas.map((moneda) => ({ ...moneda, tipo: 'moneda', valor: 1 }))
  }

  const gemaPorTema = {
    pradera: 'gema-bosque',
    cueva: 'gema-hielo',
    cielo: 'gema-volcan',
  }
  const indiceGema = 1 + ((nivel.nivel * 2 + nivel.mundo) % (monedas.length - 1))

  return monedas.map((moneda, indice) => {
    const esGema = indice === indiceGema
    return {
      ...moneda,
      tipo: esGema ? gemaPorTema[nivel.tema] : 'moneda',
      valor: esGema ? 3 : 1,
    }
  })
}
