import {
  vec3, add, cross, normalize,
  identity, multiply, perspective, lookAt,translation,scaling
} from './mat.js';

const canvas = document.getElementById('gl');
const gl = canvas.getContext('webgl2');

if (!gl) {
  alert('当前浏览器不支持 WebGL2');
  throw new Error('WebGL2 不可用');
}

const vsSource = `#version 300 es
in vec3 aPosition;
in vec3 aColor;
uniform mat4 uViewProj;
uniform mat4 uModel;
uniform float uTime;
out vec3 vColor;

void main() {
float angle = uTime * 1.5;
float c = cos(angle);
  float s = sin(angle);
  vec3 p = vec3(
    c * aPosition.x - s * aPosition.z,
    aPosition.y,
    s * aPosition.x + c * aPosition.z
  );
  gl_Position = uViewProj * uModel * vec4(p, 1.0);
  vColor = aColor;
}`;

const fsSource = `#version 300 es
precision highp float;
in vec3 vColor;
out vec4 outColor;

void main() {
  outColor = vec4(vColor, 1.0);
}`;

function compileShader(type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader));
  }

  return shader;
}

const program = gl.createProgram();
gl.attachShader(
  program,
  compileShader(gl.VERTEX_SHADER, vsSource)
);
gl.attachShader(
  program,
  compileShader(gl.FRAGMENT_SHADER, fsSource)
);
gl.linkProgram(program);

if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
  throw new Error(gl.getProgramInfoLog(program));
}

gl.useProgram(program);

const vertices = new Float32Array([
  -0.5, -0.5, -0.5,  1, 0, 0,
   0.5, -0.5, -0.5,  0, 1, 0,
   0.5,  0.5, -0.5,  0, 0, 1,
  -0.5,  0.5, -0.5,  1, 1, 0,

  -0.5, -0.5,  0.5,  1, 0, 1,
   0.5, -0.5,  0.5,  0, 1, 1,
   0.5,  0.5,  0.5,  1, 1, 1,
  -0.5,  0.5,  0.5,  0.5, 0.5, 0.5
]);

const indices = new Uint16Array([
  0, 1, 2,  0, 2, 3,
  4, 6, 5,  4, 7, 6,
  0, 4, 5,  0, 5, 1,
  3, 2, 6,  3, 6, 7,
  0, 3, 7,  0, 7, 4,
  1, 5, 6,  1, 6, 2
]);

const vao = gl.createVertexArray();
gl.bindVertexArray(vao);

const vbo = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

const ibo = gl.createBuffer();
gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

const aPosition = gl.getAttribLocation(program, 'aPosition');
const aColor = gl.getAttribLocation(program, 'aColor');

gl.enableVertexAttribArray(aPosition);
gl.vertexAttribPointer(aPosition, 3, gl.FLOAT, false, 24, 0);

gl.enableVertexAttribArray(aColor);
gl.vertexAttribPointer(aColor, 3, gl.FLOAT, false, 24, 12);

const uViewProj = gl.getUniformLocation(program, 'uViewProj');
const uModel = gl.getUniformLocation(program, 'uModel');
const uTime = gl.getUniformLocation(program, 'uTime');

const camera = {
  pos: vec3(0, 1.6, 3),
  yaw: 0,
  pitch: 0
};

const keys = {};

document.addEventListener('keydown', event => {
  keys[event.code] = true;
});

document.addEventListener('keyup', event => {
  keys[event.code] = false;
});

canvas.addEventListener('click', () => {
  canvas.requestPointerLock();
});

document.addEventListener('mousemove', event => {
  if (document.pointerLockElement !== canvas) return;

  const sensitivity = 0.0022;
  camera.yaw -= event.movementX * sensitivity;
  camera.pitch += event.movementY * sensitivity;

  const limit = Math.PI / 2 - 0.01;
  camera.pitch = Math.max(
    -limit,
    Math.min(limit, camera.pitch)
  );
});

function getForward() {
  const cp = Math.cos(camera.pitch);

  return normalize(vec3(
    Math.sin(camera.yaw) * cp,
    Math.sin(camera.pitch),
    -Math.cos(camera.yaw) * cp
  ));
}

function getRight() {
  const forward = getForward();
  return normalize(cross(forward, vec3(0, 1, 0)));
}
const walls = [
    { minX: -2.3, maxX: 2.3, minZ: -5.2, maxZ: -4.8 },
    { minX: 2.7, maxX: 3.1, minZ: -2.2, maxZ: 0.2 },
    { minX: -1.3, maxX: 0.7, minZ: -2.2, maxZ: -1.8 }
  ];

  function hitWall(x, z) {
    for (const w of walls) {
      if (x > w.minX && x < w.maxX &&
          z > w.minZ && z < w.maxZ) {
        return true;
      }
    }
    return false;
  }
  const gem = { x: 0, z: -3, taken: false };
  const gemCountEl = document.getElementById('gemCount');
  const gemTotalEl = document.getElementById('gemTotal');
  const timeEl = document.getElementById('time');
  const statusEl = document.getElementById('status');
  const GAME_TIME = 60;
  let startTime = performance.now();
  let won = false;
  let frozenLeft = GAME_TIME; 

function update(dt) {
const speed = 2.6;
const f = getForward();
const hf = normalize([f[0], 0, f[2]]);
const r = normalize(cross(f, [0, 1, 0]));

let mx = 0;
let mz = 0;

if (keys.KeyW) {
  mx += hf[0];
  mz += hf[2];
}
if (keys.KeyS) {
  mx -= hf[0];
  mz -= hf[2];
}
if (keys.KeyD) {
  mx += r[0];
  mz += r[2];
}
if (keys.KeyA) {
  mx -= r[0];
  mz -= r[2];
}
const len = Math.hypot(mx, mz);
if (len > 0) {
  mx /= len;
  mz /= len;

  const nextX = camera.pos[0] + mx * speed * dt;
  const nextZ = camera.pos[2] + mz * speed * dt;

  // 先尝试左右移动
  if (!hitWall(nextX, camera.pos[2])) {
    camera.pos[0] = nextX;
  }

  // 再尝试前后移动
  if (!hitWall(camera.pos[0], nextZ)) {
    camera.pos[2] = nextZ;
  }

  if (!gem.taken) {
    const dx = camera.pos[0] - gem.x;
    const dz = camera.pos[2] - gem.z;
    const dist = Math.hypot(dx, dz);

  if (dist < 0.8) {
    gem.taken = true;
    won = true;
frozenLeft = Math.max(0, Math.ceil(GAME_TIME - (performance.now() - startTime) / 1000));
    console.log('宝石 +1');
    gemCountEl.textContent = '1';
    statusEl.textContent = '胜利';
}
  }
}

camera.pos[1] = 1.6;
}

function resetGame() {
  gem.taken = false;
  won = false;
frozenLeft = GAME_TIME;
  gemCountEl.textContent = '0';
  timeEl.textContent = '60';
  statusEl.textContent = '进行中';
  startTime = performance.now();
  camera.pos[0] = 0;
  camera.pos[1] = 1.6;
  camera.pos[2] = 3;
  camera.yaw = 0;
}
document.addEventListener('keydown', (e) => {
  if (e.code === 'KeyR') {
    resetGame();
  }
});

gl.enable(gl.DEPTH_TEST);

let lastTime = performance.now();

function frame(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  const elapsed = (now - startTime) / 1000;
  const left = Math.max(0, Math.ceil(GAME_TIME - elapsed));
timeEl.textContent = String(left);
if (won) {
  statusEl.textContent = '胜利';
  timeEl.textContent = String(frozenLeft);
  requestAnimationFrame(frame);
  return;
}

if (left <= 0) {
  statusEl.textContent = '失败';
  requestAnimationFrame(frame);
  return;
}

update(dt);

  gl.clearColor(0.02, 0.03, 0.08, 1);
  gl.clear(
    gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT
  );

  const forward = getForward();
  const view = lookAt(
    camera.pos,
    add(camera.pos, forward),
    vec3(0, 1, 0)
  );

  const projection = perspective(
    Math.PI / 4,
    canvas.width / canvas.height,
    0.1,
    100
  );

  const viewProjection = multiply(projection, view);

  gl.uniformMatrix4fv(uViewProj, false, viewProjection);
  gl.uniform1f(uTime, 0);
 // 画地板
const floorModel = multiply(translation(0, -0.5, 0), scaling(20, 0.1, 20));
gl.uniformMatrix4fv(uModel, false, floorModel);
gl.bindVertexArray(vao);
gl.drawElements(
  gl.TRIANGLES,
  indices.length,
  gl.UNSIGNED_SHORT,
  0
);

// 画一面墙
const wallModel = multiply(translation(0, 1, -5), scaling(4, 2, 0.2));
gl.uniformMatrix4fv(uModel, false, wallModel);
gl.bindVertexArray(vao);
gl.drawElements(
  gl.TRIANGLES,
  indices.length,
  gl.UNSIGNED_SHORT,
  0
);
// 第二堵墙
  const wallModel2 = multiply(translation(2.9, 1, -1), scaling(0.2, 2, 2.4));
  gl.uniformMatrix4fv(uModel, false, wallModel2);
  gl.bindVertexArray(vao);
  gl.drawElements(
    gl.TRIANGLES,
    indices.length,
    gl.UNSIGNED_SHORT,
    0
  );
  // 第三堵墙
  const wallModel3 = multiply(translation(-0.3, 1, -2), scaling(2, 2, 0.4));
  gl.uniformMatrix4fv(uModel, false, wallModel3);
  gl.bindVertexArray(vao);
  gl.drawElements(
    gl.TRIANGLES,
    indices.length,
    gl.UNSIGNED_SHORT,
    0
  );
  // 宝石
  gl.uniform1f(uTime, performance.now() / 1000);
  const gemModel = multiply(translation(0, 0.6, -3), scaling(0.3, 0.3, 0.3));
  gl.uniformMatrix4fv(uModel, false, gemModel);
  gl.bindVertexArray(vao);
  gl.drawElements(
    gl.TRIANGLES,
    indices.length,
    gl.UNSIGNED_SHORT,
    0
  );

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);