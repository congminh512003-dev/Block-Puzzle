import * as THREE from 'three'

// ===== CONFIG =====
const SIZE = 5
const HEIGHT = 10
const HALF = SIZE / 2

// ===== UI =====
const scoreEl = document.getElementById('score')
const layerEl = document.getElementById('layer')
const nextContainer = document.getElementById('next')

// ===== SCENE =====
const scene = new THREE.Scene()
scene.background = new THREE.Color(0x0a0f1a)

const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
)

camera.position.set(7, 8, 10)
camera.lookAt(0, 3, 0)

const renderer = new THREE.WebGLRenderer({
  antialias: true
})

renderer.setSize(window.innerWidth, window.innerHeight)

document.body.appendChild(renderer.domElement)

// ===== RESIZE =====
window.addEventListener('resize', () => {

  camera.aspect = window.innerWidth / window.innerHeight

  camera.updateProjectionMatrix()

  renderer.setSize(
    window.innerWidth,
    window.innerHeight
  )

})

// ===== LIGHT =====
scene.add(new THREE.AmbientLight(0xffffff, 0.8))

const light = new THREE.DirectionalLight(
  0xffffff,
  1
)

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
const gridHelper = new THREE.GridHelper(
  SIZE,
  SIZE,
  0xffffff,
  0xffffff
)

gameGroup.add(gridHelper)

// ===== VERTICAL LINES =====
const lineMat = new THREE.LineBasicMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 0.2
})

for (let x = -HALF; x <= HALF; x++) {

  for (let z = -HALF; z <= HALF; z++) {

    const points = [
      new THREE.Vector3(x, 0, z),
      new THREE.Vector3(x, HEIGHT, z)
    ]

    const geo = new THREE.BufferGeometry()
      .setFromPoints(points)

    const line = new THREE.Line(
      geo,
      lineMat
    )

    gameGroup.add(line)

  }

}

// ===== DATA =====
const grid = Array(SIZE).fill().map(() =>
  Array(HEIGHT).fill().map(() =>
    Array(SIZE).fill(0)
  )
)

const lockedMeshes = Array(SIZE).fill().map(() =>
  Array(HEIGHT).fill().map(() =>
    Array(SIZE).fill(null)
  )
)

// ===== GEOMETRY =====
const cubeGeo = new THREE.BoxGeometry(1, 1, 1)

function addEdge(mesh) {

  mesh.add(

    new THREE.LineSegments(

      new THREE.EdgesGeometry(cubeGeo),

      new THREE.LineBasicMaterial({
        color: 0x000000
      })

    )

  )

}

// ===== SHAPES =====
const SHAPES = [

  [
    {x:0,y:0,z:0},
    {x:1,y:0,z:0},
    {x:2,y:0,z:0},
    {x:3,y:0,z:0}
  ],

  [
    {x:0,y:0,z:0},
    {x:0,y:1,z:0},
    {x:0,y:2,z:0},
    {x:1,y:0,z:0}
  ],

  [
    {x:0,y:0,z:0},
    {x:1,y:0,z:0},
    {x:0,y:1,z:0},
    {x:1,y:1,z:0}
  ],

  [
    {x:0,y:0,z:0},
    {x:1,y:0,z:0},
    {x:2,y:0,z:0},
    {x:1,y:1,z:0}
  ]

]

// ===== NEXT =====
let nextShape = SHAPES[
  Math.floor(Math.random() * SHAPES.length)
]

let previewMeshes = []

// ===== NEXT SCENE =====
const nextScene = new THREE.Scene()

const nextCamera = new THREE.PerspectiveCamera(
  50,
  1,
  0.1,
  100
)

nextCamera.position.set(4, 4, 4)

nextCamera.lookAt(0, 0, 0)

const nextRenderer = new THREE.WebGLRenderer({
  alpha: true,
  antialias: true
})

nextRenderer.setSize(120, 120)

nextContainer.appendChild(
  nextRenderer.domElement
)

nextScene.add(
  new THREE.AmbientLight(0xffffff, 1)
)

const nextLight = new THREE.DirectionalLight(
  0xffffff,
  1
)

nextLight.position.set(5, 5, 5)

nextScene.add(nextLight)

// ===== NEXT PREVIEW =====
function updateNextPreview() {

  previewMeshes.forEach(m => {

    nextScene.remove(m)

  })

  previewMeshes = []

  nextShape.forEach(c => {

    const mesh = new THREE.Mesh(

      cubeGeo,

      new THREE.MeshStandardMaterial({
        color: 0x00ffff
      })

    )

    addEdge(mesh)

    mesh.position.set(
      c.x - 1,
      c.y - 1,
      c.z
    )

    nextScene.add(mesh)

    previewMeshes.push(mesh)

  })

}

// ===== BLOCK =====
class Block {

  constructor() {

    this.shape = nextShape

    nextShape = SHAPES[
      Math.floor(Math.random() * SHAPES.length)
    ]

    updateNextPreview()

    this.cubes = this.shape.map(c => ({...c}))

    this.meshes = []

    this.pos = {
      x: 1,
      y: HEIGHT - 1,
      z: 1
    }

    const color = Math.random() * 0xffffff

    this.cubes.forEach(() => {

      const mesh = new THREE.Mesh(

        cubeGeo,

        new THREE.MeshStandardMaterial({
          color
        })

      )

      addEdge(mesh)

      gameGroup.add(mesh)

      this.meshes.push(mesh)

    })

  }

  update() {

    this.meshes.forEach((mesh, i) => {

      const c = this.cubes[i]

      mesh.position.set(

        this.pos.x + c.x - HALF + 0.5,

        this.pos.y + c.y + 0.5,

        this.pos.z + c.z - HALF + 0.5

      )

    })

  }

  destroy() {

    this.meshes.forEach(m => {

      gameGroup.remove(m)

    })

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

let ghostMeshes = []

let score = 0
let layer = 0

// ===== COLLISION =====
function collision(b) {

  return b.cubes.some(c => {

    const x = b.pos.x + c.x
    const y = b.pos.y + c.y
    const z = b.pos.z + c.z

    if (y < 0) return true

    if (
      x < 0 ||
      x >= SIZE ||
      z < 0 ||
      z >= SIZE
    ) return true

    return grid[x]?.[y]?.[z] === 1

  })

}

// ===== GHOST =====
function updateGhost() {

  ghostMeshes.forEach(g => {

    gameGroup.remove(g)

  })

  ghostMeshes = []

  let ghostY = block.pos.y

  while (true) {

    ghostY--

    const test = {
      ...block,
      pos: {
        ...block.pos,
        y: ghostY
      }
    }

    if (collision(test)) {

      ghostY++

      break

    }

  }

  block.cubes.forEach(c => {

    const mesh = new THREE.Mesh(

      cubeGeo,

      new THREE.MeshStandardMaterial({

        color: 0xffffff,
        transparent: true,
        opacity: 0.2

      })

    )

    mesh.position.set(

      block.pos.x + c.x - HALF + 0.5,

      ghostY + c.y + 0.5,

      block.pos.z + c.z - HALF + 0.5

    )

    gameGroup.add(mesh)

    ghostMeshes.push(mesh)

  })

}

// ===== LOCK =====
function lockBlock() {

  block.cubes.forEach(c => {

    const x = block.pos.x + c.x
    const y = block.pos.y + c.y
    const z = block.pos.z + c.z

    if (y >= 0) {

      grid[x][y][z] = 1

      const mesh = new THREE.Mesh(

        cubeGeo,

        new THREE.MeshStandardMaterial({
          color: 0xff8844
        })

      )

      addEdge(mesh)

      mesh.position.set(

        x - HALF + 0.5,

        y + 0.5,

        z - HALF + 0.5

      )

      gameGroup.add(mesh)

      lockedMeshes[x][y][z] = mesh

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

        if (grid[x][y][z] === 0) {

          full = false

        }

      }

    }

    if (full) {

      // REMOVE CURRENT LAYER
      for (let x = 0; x < SIZE; x++) {

        for (let z = 0; z < SIZE; z++) {

          gameGroup.remove(
            lockedMeshes[x][y][z]
          )

          lockedMeshes[x][y][z] = null

        }

      }

      // MOVE DOWN
      for (let yy = y; yy < HEIGHT - 1; yy++) {

        for (let x = 0; x < SIZE; x++) {

          for (let z = 0; z < SIZE; z++) {

            grid[x][yy][z] =
              grid[x][yy + 1][z]

            lockedMeshes[x][yy][z] =
              lockedMeshes[x][yy + 1][z]

            if (lockedMeshes[x][yy][z]) {

              lockedMeshes[x][yy][z]
                .position.y -= 1

            }

          }

        }

      }

      // CLEAR TOP
      for (let x = 0; x < SIZE; x++) {

        for (let z = 0; z < SIZE; z++) {

          grid[x][HEIGHT - 1][z] = 0

          lockedMeshes[x][HEIGHT - 1][z] = null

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

// ===== CONTROLS =====
window.addEventListener('keydown', e => {

  let moved = false

  if (e.key === 'a') {

    block.pos.x--
    moved = true

  }

  if (e.key === 'd') {

    block.pos.x++
    moved = true

  }

  if (e.key === 'w') {

    block.pos.z--
    moved = true

  }

  if (e.key === 's') {

    block.pos.z++
    moved = true

  }

  // ROTATE BLOCK
  if (e.key === 'z') {

    block.rotateY()

    if (collision(block)) {

      block.rotateY()
      block.rotateY()
      block.rotateY()

    }

  }

  // HARD DROP
  if (e.key === ' ') {

    while (!collision(block)) {

      block.pos.y--

    }

    block.pos.y++

    lockBlock()

  }

  // MOVE COLLISION
  if (moved && collision(block)) {

    if (e.key === 'a') block.pos.x++
    if (e.key === 'd') block.pos.x--
    if (e.key === 'w') block.pos.z++
    if (e.key === 's') block.pos.z--

  }

  // ROTATE WORLD
  if (e.key === 'q') {

    gameGroup.rotation.y += 0.2

  }

  if (e.key === 'e') {

    gameGroup.rotation.y -= 0.2

  }

})

// ===== LOOP =====
const clock = new THREE.Clock()

let dropTimer = 0

function animate() {

  requestAnimationFrame(animate)

  const delta = clock.getDelta()

  dropTimer += delta

  // DROP
  if (dropTimer > 1.2) {

    block.pos.y--

    if (collision(block)) {

      block.pos.y++

      lockBlock()

    }

    dropTimer = 0

  }

  // AUTO ROTATE
  gameGroup.rotation.y += 0.0005

  // UPDATE
  block.update()

  updateGhost()

  // RENDER
  renderer.render(scene, camera)

  nextScene.rotation.y += 0.01

  nextRenderer.render(
    nextScene,
    nextCamera
  )

}

animate()