import * as THREE from 'three'

// ===== CONFIG =====
const SIZE = 5
const HEIGHT = 10
const HALF = SIZE / 2

// ===== UI =====
const scoreEl = document.getElementById('score')
const layerEl = document.getElementById('layer')

// ===== SCENE =====
const scene = new THREE.Scene()
scene.background = new THREE.Color(0x0a0f1a)

const camera = new THREE.PerspectiveCamera(75, innerWidth/innerHeight, 0.1, 1000)
camera.position.set(7, 8, 10)
camera.lookAt(0, 3, 0)

const renderer = new THREE.WebGLRenderer({ antialias: true })
renderer.setSize(innerWidth, innerHeight)
document.body.appendChild(renderer.domElement)

window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth, innerHeight)
})

// ===== LIGHT =====
scene.add(new THREE.AmbientLight(0xffffff, 0.8))
const light = new THREE.DirectionalLight(0xffffff, 1)
light.position.set(10, 10, 10)
scene.add(light)

// ===== GROUP =====
const gameGroup = new THREE.Group()
scene.add(gameGroup)

// ===== FLOOR =====
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(SIZE + 2, SIZE + 2),
  new THREE.MeshStandardMaterial({ color: 0x5a3e2b })
)
floor.rotation.x = -Math.PI / 2
gameGroup.add(floor)

// ===== GRID =====
gameGroup.add(new THREE.GridHelper(SIZE, SIZE))

// ===== VERTICAL LINES =====
const lineMat = new THREE.LineBasicMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 0.2
})

for (let x = -HALF; x <= HALF; x++) {
  for (let z = -HALF; z <= HALF; z++) {
    const geo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(x, 0, z),
      new THREE.Vector3(x, HEIGHT, z)
    ])
    gameGroup.add(new THREE.Line(geo, lineMat))
  }
}

// ===== DATA =====
const grid = Array(SIZE).fill().map(() =>
  Array(HEIGHT).fill().map(() =>
    Array(SIZE).fill(0)
  )
)

const geo = new THREE.BoxGeometry(1, 1, 1)

function addEdge(mesh) {
  mesh.add(new THREE.LineSegments(
    new THREE.EdgesGeometry(geo),
    new THREE.LineBasicMaterial({ color: 0x000000 })
  ))
}

// ===== SHAPES =====
const SHAPES = [
  [{x:0,y:0,z:0},{x:1,y:0,z:0},{x:2,y:0,z:0},{x:3,y:0,z:0}],
  [{x:0,y:0,z:0},{x:0,y:1,z:0},{x:0,y:2,z:0},{x:1,y:0,z:0}],
  [{x:0,y:0,z:0},{x:1,y:0,z:0},{x:0,y:1,z:0},{x:1,y:1,z:0}],
  [{x:0,y:0,z:0},{x:1,y:0,z:0},{x:2,y:0,z:0},{x:1,y:1,z:0}]
]

// ===== BLOCK =====
class Block {
  constructor() {
    this.shape = SHAPES[Math.floor(Math.random() * SHAPES.length)]
    this.cubes = this.shape.map(p => ({ ...p }))
    this.meshes = []
    this.pos = { x: 1, y: HEIGHT - 1, z: 1 }

    const color = Math.random() * 0xffffff

    this.cubes.forEach(() => {
      const m = new THREE.Mesh(
        geo,
        new THREE.MeshStandardMaterial({ color })
      )
      addEdge(m)
      gameGroup.add(m)
      this.meshes.push(m)
    })
  }

  update() {
    this.meshes.forEach((m, i) => {
      const c = this.cubes[i]
      m.position.set(
        this.pos.x + c.x - HALF + 0.5,
        this.pos.y + c.y + 0.5,
        this.pos.z + c.z - HALF + 0.5
      )
    })
  }

  destroy() {
    this.meshes.forEach(m => gameGroup.remove(m))
  }

  rotateY() {
    this.cubes.forEach(c => {
      const x = c.x
      const z = c.z
      c.x = -z
      c.z = x
    })
  }
}

// ===== GAME =====
let block = new Block()
let ghost = []
let score = 0
let layer = 0

function collision(b) {
  return b.cubes.some(c => {
    const x = b.pos.x + c.x
    const y = b.pos.y + c.y
    const z = b.pos.z + c.z

    if (y < 0) return true
    if (x < 0 || x >= SIZE || z < 0 || z >= SIZE) return true
    return grid[x]?.[y]?.[z] === 1
  })
}

// ===== GHOST =====
function updateGhost() {
  ghost.forEach(g => gameGroup.remove(g))
  ghost = []

  let y = block.pos.y

  while (true) {
    y--
    const test = { ...block, pos: { ...block.pos, y } }
    if (collision(test)) {
      y++
      break
    }
  }

  block.cubes.forEach(c => {
    const m = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.2
      })
    )

    m.position.set(
      block.pos.x + c.x - HALF + 0.5,
      y + c.y + 0.5,
      block.pos.z + c.z - HALF + 0.5
    )

    gameGroup.add(m)
    ghost.push(m)
  })
}

// ===== LOCK =====
function lock() {
  block.cubes.forEach(c => {
    const x = block.pos.x + c.x
    const y = block.pos.y + c.y
    const z = block.pos.z + c.z

    if (y >= 0) {
      grid[x][y][z] = 1

      const m = new THREE.Mesh(
        geo,
        new THREE.MeshStandardMaterial({ color: 0xff8844 })
      )

      addEdge(m)

      m.position.set(
        x - HALF + 0.5,
        y + 0.5,
        z - HALF + 0.5
      )

      gameGroup.add(m)
    }
  })

  clearLayer()

  block.destroy()
  block = new Block()
}

// ===== CLEAR =====
function clearLayer() {
  for (let y = 0; y < HEIGHT; y++) {
    let full = true

    for (let x = 0; x < SIZE; x++) {
      for (let z = 0; z < SIZE; z++) {
        if (grid[x][y][z] === 0) full = false
      }
    }

    if (full) {
      for (let yy = y; yy < HEIGHT - 1; yy++) {
        for (let x = 0; x < SIZE; x++) {
          for (let z = 0; z < SIZE; z++) {
            grid[x][yy][z] = grid[x][yy + 1][z]
          }
        }
      }

      score += 100
      layer++

      scoreEl.innerText = score
      layerEl.innerText = layer

      y--
    }
  }
}

// ===== CONTROL =====
window.addEventListener('keydown', e => {
  let moved = false

  if (e.key === 'a') { block.pos.x--; moved = true }
  if (e.key === 'd') { block.pos.x++; moved = true }
  if (e.key === 'w') { block.pos.z--; moved = true }
  if (e.key === 's') { block.pos.z++; moved = true }

  if (e.key === 'z') {
    block.rotateY()
    if (collision(block)) {
      block.rotateY(); block.rotateY(); block.rotateY()
    }
  }

  if (e.key === ' ') {
    while (!collision(block)) block.pos.y--
    block.pos.y++
    lock()
  }

  if (moved && collision(block)) {
    if (e.key === 'a') block.pos.x++
    if (e.key === 'd') block.pos.x--
    if (e.key === 'w') block.pos.z++
    if (e.key === 's') block.pos.z--
  }

  if (e.key === 'q') gameGroup.rotation.y += 0.2
  if (e.key === 'e') gameGroup.rotation.y -= 0.2
})

// ===== LOOP =====
const clock = new THREE.Clock()
let drop = 0

function animate() {
  requestAnimationFrame(animate)

  drop += clock.getDelta()

  if (drop > 0.8) {
    block.pos.y--

    if (collision(block)) {
      block.pos.y++
      lock()
    }

    drop = 0
  }

  gameGroup.rotation.y += 0.0005 // auto rotate

  block.update()
  updateGhost()

  renderer.render(scene, camera)
}

animate()