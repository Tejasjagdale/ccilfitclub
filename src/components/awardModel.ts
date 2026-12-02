import { awardMesh, type AwardModel } from './awardGeometry';

export const awardViewAngle = -18;
export const awardPitch = (kind: AwardModel['kind']) => kind === 'trophy' ? .24 : .09;

const finishes = {
  gold: [1, .73, .28],
  silver: [.82, .89, .99],
  bronze: [.96, .49, .31],
} as const;

const vertexShader = `
  precision mediump float;
  attribute vec3 aPosition;
  attribute vec3 aNormal;
  attribute float aMaterial;
  uniform vec2 uTurn;
  uniform vec2 uTilt;
  uniform float uScale;
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying float vMaterial;

  vec3 rotate(vec3 p) {
    vec3 q = vec3(uTurn.x * p.x + uTurn.y * p.z, p.y, -uTurn.y * p.x + uTurn.x * p.z);
    return vec3(q.x, uTilt.x * q.y - uTilt.y * q.z, uTilt.y * q.y + uTilt.x * q.z);
  }

  void main() {
    vec3 position = rotate(aPosition);
    gl_Position = vec4(position.xy * uScale, -position.z * .36, 1.0);
    vNormal = rotate(aNormal);
    vPosition = aPosition;
    vMaterial = aMaterial;
  }
`;

const fragmentShader = `
  precision mediump float;
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying float vMaterial;
  uniform vec3 uMetal;

  float panel(vec3 direction, vec3 light, float focus) {
    return pow(max(dot(direction, normalize(light)), 0.0), focus);
  }

  void main() {
    vec3 n = normalize(vNormal);
    vec3 reflected = reflect(vec3(0.0, 0.0, -1.0), n);
    float key = max(dot(n, normalize(vec3(-.64, .74, 1.0))), 0.0);
    float edge = panel(reflected, vec3(.84, .36, -.36), 13.0);
    float overhead = panel(reflected, vec3(-.23, 1.0, .28), 5.0);
    float strip = exp(-12.0 * abs(reflected.x + .48)) * smoothstep(-.58, .44, reflected.y);
    float softbox = panel(reflected, vec3(-.67, .57, .65), 13.0);
    float fill = panel(reflected, vec3(.66, -.15, .76), 4.0);
    vec3 color;

    if (vMaterial < 1.5) {
      vec3 base = uMetal * (vMaterial < .5 ? 1.0 : .76);
      float light = .27 + .34 * key + .42 * overhead + .47 * softbox + .28 * fill + .56 * strip + .54 * edge;
      color = base * light + vec3(1.0, .95, .84) * (.32 * strip + .23 * edge + .26 * softbox);
    } else if (vMaterial < 2.5) {
      float fleck = sin(vPosition.x * 90.0 + sin(vPosition.y * 122.0) * 1.4) * sin(vPosition.z * 73.0);
      color = vec3(.09, .11, .125) * (.68 + .72 * key + .11 * fleck) + vec3(.035, .041, .045) * strip;
    } else {
      vec3 cloth = vMaterial < 3.5 ? vec3(.067, .24, .184) : vec3(.59, .49, .31);
      float weave = 1.0 + .09 * sin(vPosition.y * 420.0) * sin(vPosition.x * 530.0);
      color = cloth * (.64 + .78 * key + .22 * overhead) * weave;
    }

    gl_FragColor = vec4(pow(clamp(color, 0.0, 1.0), vec3(.86)), 1.0);
  }
`;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
}

export function createAwardRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, powerPreference: 'low-power' });
  if (!gl) return null;

  const vertex = compile(gl, gl.VERTEX_SHADER, vertexShader);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentShader);
  const program = gl.createProgram();
  const buffers = new Map<AwardModel['kind'], { buffer: WebGLBuffer; count: number }>();
  const release = () => {
    buffers.forEach(({ buffer }) => gl.deleteBuffer(buffer));
    gl.deleteProgram(program);
  };
  if (program && vertex && fragment) {
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
  }
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!program || !gl.getProgramParameter(program, gl.LINK_STATUS)) {
    release();
    return null;
  }

  gl.useProgram(program);
  const attributes = [['aPosition', 3, 0], ['aNormal', 3, 12], ['aMaterial', 1, 24]] as const;
  const locations = attributes.map(([name, size, offset]) => [gl.getAttribLocation(program, name), size, offset] as const);
  for (const [location] of locations) {
    gl.enableVertexAttribArray(location);
  }
  const turn = gl.getUniformLocation(program, 'uTurn');
  const tilt = gl.getUniformLocation(program, 'uTilt');
  const scale = gl.getUniformLocation(program, 'uScale');
  const finish = gl.getUniformLocation(program, 'uMetal');
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 0);

  return {
    draw(model: AwardModel, angle: number, pitch = awardPitch(model.kind)) {
      if (gl.isContextLost()) return false;
      let geometry = buffers.get(model.kind);
      if (!geometry) {
        const mesh = awardMesh(model.kind);
        const buffer = gl.createBuffer();
        if (!buffer) return false;
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW);
        geometry = { buffer, count: mesh.length / 7 };
        buffers.set(model.kind, geometry);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, geometry.buffer);
      for (const [location, size, offset] of locations) gl.vertexAttribPointer(location, size, gl.FLOAT, false, 28, offset);
      const yaw = angle * Math.PI / 180;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(turn, Math.cos(yaw), Math.sin(yaw));
      gl.uniform2f(tilt, Math.cos(pitch), Math.sin(pitch));
      gl.uniform1f(scale, model.kind === 'trophy' ? .84 : .80);
      const [red, green, blue] = finishes[model.metal];
      gl.uniform3f(finish, red, green, blue);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, geometry.count);
      return true;
    },
    dispose: release,
  };
}
