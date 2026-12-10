// Vite descubre los JSON automáticamente: 3 -> 30 niveles solo añade archivos;
// LevelScene siempre consume el mismo esquema y no necesita cambios por nivel.
const modulos = import.meta.glob('./niveles/*.json', { eager: true })

export function obtenerNiveles() {
  return Object.values(modulos)
    .map((modulo) => modulo.default)
    .sort((a, b) => a.mundo - b.mundo || a.nivel - b.nivel)
}

export function obtenerNivel(nivelId) {
  return obtenerNiveles().find((nivel) => nivel.id === nivelId) ?? null
}

export function siguienteNivelId(nivelId) {
  const niveles = obtenerNiveles()
  const indice = niveles.findIndex((nivel) => nivel.id === nivelId)
  if (indice === -1 || indice === niveles.length - 1) return null
  return niveles[indice + 1].id
}

export function mundosConNiveles() {
  const grupos = []
  for (const nivel of obtenerNiveles()) {
    let grupo = grupos.find((item) => item.mundo === nivel.mundo)
    if (!grupo) {
      grupo = {
        mundo: nivel.mundo,
        nombre: nivel.nombreMundo,
        tema: nivel.tema,
        niveles: [],
      }
      grupos.push(grupo)
    }
    grupo.niveles.push(nivel)
  }
  return grupos
}
