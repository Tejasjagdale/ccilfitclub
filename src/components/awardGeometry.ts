export type AwardKind = 'trophy' | 'medal';
export type AwardMetal = 'gold' | 'silver' | 'bronze';
export type AwardModel = { kind: AwardKind; metal: AwardMetal };

type Vec3 = [number, number, number];
type ProfilePoint = [radius: number, height: number];
type TubePoint = [x: number, y: number, radius: number];
type Mesh = number[];

const metal = 0;
const insetMetal = 1;
const stone = 2;
const ribbon = 3;
const stitch = 4;
const fullTurn = Math.PI * 2;

function vertex(mesh: Mesh, point: Vec3, normal: Vec3, material: number) {
  mesh.push(...point, ...normal, material);
}

function quad(mesh: Mesh, points: Vec3[], normals: Vec3[], material: number) {
  for (const i of [0, 1, 2, 0, 2, 3]) vertex(mesh, points[i], normals[i], material);
}

function lathe(mesh: Mesh, profile: ProfilePoint[], material: number, axis: 'y' | 'z' = 'y', sides = 48) {
  const angleStep = fullTurn / sides;
  const orient = (x: number, y: number, z: number): Vec3 => axis === 'y' ? [x, y, z] : [x, -.33 - z, y];
  const direction = (x: number, y: number, z: number): Vec3 => axis === 'y' ? [x, y, z] : [x, -z, y];
  const point = ([radius, height]: ProfilePoint, angle: number) =>
    orient(radius * Math.cos(angle), height, radius * Math.sin(angle));
  const slopes = profile.slice(1).map(([radius, height], i) => {
    const dr = radius - profile[i][0], dy = height - profile[i][1];
    const length = Math.hypot(dr, dy);
    return [dy / length, -dr / length];
  });
  const normal = (i: number, side: number, angle: number) => {
    const adjacent = profile[i][0] < .001 ? slopes[side] : slopes[i === side ? i - 1 : i];
    const [r, y] = slopes[side];
    const smooth = adjacent && r * adjacent[0] + y * adjacent[1] > .69;
    const nr = smooth ? r + adjacent[0] : r;
    const ny = smooth ? y + adjacent[1] : y;
    const length = Math.hypot(nr, ny);
    return direction(nr * Math.cos(angle) / length, ny / length, nr * Math.sin(angle) / length);
  };

  for (let i = 0; i < profile.length - 1; i++) {
    for (let side = 0; side < sides; side++) {
      const start = side * angleStep, end = (side + 1) * angleStep;
      const a = sides <= 12 ? start + angleStep / 2 : start;
      const b = sides <= 12 ? a : end;
      quad(mesh, [point(profile[i], start), point(profile[i + 1], start), point(profile[i + 1], end), point(profile[i], end)],
        [normal(i, i, a), normal(i + 1, i, a), normal(i + 1, i, b), normal(i, i, b)], material);
    }
  }
}

function handle(mesh: Mesh, side: number) {
  const path: TubePoint[] = [
    [.53, .58, .049], [.64, .68, .058], [.754, .81, .068], [.865, .93, .072],
    [.947, .959, .066], [.988, .885, .059], [.969, .747, .054], [.901, .599, .05],
    [.785, .456, .044], [.657, .344, .038], [.538, .263, .047], [.45, .244, .043],
  ];
  const segments = 10;
  const point = (index: number, segment: number) => {
    const [x, y, radius] = path[index];
    const first = path[Math.max(0, index - 1)], next = path[Math.min(path.length - 1, index + 1)];
    const dx = (next[0] - first[0]) * side, dy = next[1] - first[1];
    const length = Math.hypot(dx, dy);
    const angle = segment * fullTurn / segments;
    const normal: Vec3 = [-dy / length * Math.cos(angle), dx / length * Math.cos(angle), Math.sin(angle)];
    const position: Vec3 = [x * side + normal[0] * radius, y + normal[1] * radius, normal[2] * radius];
    return { position, normal };
  };
  for (let i = 0; i < path.length - 1; i++) {
    for (let j = 0; j < segments; j++) {
      const corners = [point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1)];
      quad(mesh, corners.map(c => c.position), corners.map(c => c.normal), metal);
    }
  }
}

type ReliefDepth = number | ((x: number, y: number) => number);

function emboss(mesh: Mesh, outline: [number, number][], triangles: number[], depth: ReliefDepth, material: number) {
  const surface = (x: number, y: number) => typeof depth === 'number' ? depth : depth(x, y);
  for (const i of triangles) {
    const [x, y] = outline[i];
    vertex(mesh, [x, y, surface(x, y) + .017], [0, 0, 1], material);
  }
  outline.forEach(([x, y], i) => {
    const [nx, ny] = outline[(i + 1) % outline.length];
    const length = Math.hypot(nx - x, ny - y);
    const normal: Vec3 = [(ny - y) / length, (x - nx) / length, 0];
    const a = surface(x, y), b = surface(nx, ny);
    quad(mesh, [[x, y, a], [nx, ny, b], [nx, ny, b + .017], [x, y, a + .017]],
      [normal, normal, normal, normal], material);
  });
}

function bolt(mesh: Mesh, y: number, z: ReliefDepth, size: number, material: number) {
  const outline: [number, number][] = [[.13, .57], [-.42, -.06], [-.08, -.06], [-.15, -.56], [.43, .12], [.1, .12]];
  emboss(mesh, outline.map(([x, dy]) => [x * size, y + dy * size]), [0, 1, 2, 0, 2, 5, 2, 3, 4, 2, 4, 5], z, material);
}

function trophyMesh(mesh: Mesh) {
  lathe(mesh, [[0, -.99], [.43, -.99], [.5, -.98], [.54, -.93], [.54, -.78], [.51, -.75], [.44, -.74], [0, -.74]], stone, 'y', 8);
  lathe(mesh, [[.45, -.94], [.543, -.94], [.55, -.929], [.548, -.91], [.54, -.902], [.48, -.902]], metal, 'y', 8);
  lathe(mesh, [[0, -.76], [.39, -.76], [.46, -.745], [.46, -.713], [.435, -.693], [.31, -.658], [.22, -.61],
    [.16, -.555], [.134, -.45], [.127, -.34], [.144, -.23], [.19, -.165], [.25, -.12], [0, -.12]], metal);
  lathe(mesh, [[0, -.156], [.15, -.147], [.22, -.12], [.31, -.065], [.4, .02], [.48, .128], [.54, .258],
    [.58, .397], [.607, .541], [.624, .674], [.63, .76], [.65, .777], [.666, .797], [.666, .82], [.648, .84],
    [.599, .84], [.58, .823], [.578, .782], [.567, .682], [.549, .549], [.522, .418], [.485, .287], [.428, .17],
    [.35, .075], [.257, .005], [.15, -.037], [0, -.052]], metal);
  lathe(mesh, [[.617, .606], [.625, .627], [.627, .644], [.624, .656]], insetMetal);
  handle(mesh, -1);
  handle(mesh, 1);
  emboss(mesh, [[-.221, -.873], [.221, -.873], [.247, -.849], [.247, -.81], [.221, -.787], [-.221, -.787],
    [-.247, -.81], [-.247, -.849]], [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5, 0, 5, 6, 0, 6, 7], .529, metal);
  const crest: [number, number][] = [[0, .587], [-.156, .509], [-.149, .316], [0, .218], [.149, .316], [.156, .509]];
  const cupFront = (x: number, y: number) => .58 + (y - .397) * .235 - x * x * .55;
  const crestFaces = [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5];
  emboss(mesh, crest, crestFaces, (x, y) => cupFront(x, y) + .025, metal);
  emboss(mesh, crest.map(([x, y]) => [x * .84, .40 + (y - .40) * .84]), crestFaces,
    (x, y) => cupFront(x, y) + .043, stone);
  bolt(mesh, .40, (x, y) => cupFront(x, y) + .064, .21, metal);
}

function ribbonStrip(mesh: Mesh, path: Vec3[], width: number) {
  const edges = [-.5, -.43, -.36, 0, .36, .43, .5];
  const point = (i: number, j: number): Vec3 => {
    const [x, y, z] = path[i];
    const first = path[Math.max(0, i - 1)], last = path[Math.min(path.length - 1, i + 1)];
    const dx = last[0] - first[0], dy = last[1] - first[1];
    const across = edges[j], offset = across * width / Math.hypot(dx, dy);
    return [x - dy * offset, y + dx * offset, z + (.5 - Math.abs(across)) * .12];
  };
  for (let i = 0; i < path.length - 1; i++) {
    for (let j = 0; j < edges.length - 1; j++) {
      const a = point(i, j), b = point(i + 1, j), c = point(i + 1, j + 1), d = point(i, j + 1);
      const u = b.map((v, k) => v - a[k]), v = d.map((v, k) => v - a[k]);
      const normal: Vec3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const length = Math.hypot(...normal) * (normal[2] < 0 ? -1 : 1);
      quad(mesh, [a, b, c, d], [normal, normal, normal, normal].map(n => n.map(x => x / length) as Vec3),
        j === 1 || j === 4 ? stitch : ribbon);
    }
  }
}

function medalMesh(mesh: Mesh) {
  ribbonStrip(mesh, [[-.55, .99, -.17], [-.4, 1.02, -.2], [0, .96, -.26], [.39, 1.02, -.2], [.55, .99, -.17]], .23);
  ribbonStrip(mesh, [[-.56, .98, -.17], [-.51, .84, -.08], [-.42, .69, .02], [-.27, .51, .05], [-.1, .31, -.02]], .24);
  ribbonStrip(mesh, [[.56, .98, -.17], [.48, .81, -.08], [.36, .65, .065], [.19, .49, .11], [.025, .31, .06]], .24);
  const clasp: [number, number][] = [[-.145, .23], [.145, .23], [.12, .38], [-.12, .38]];
  emboss(mesh, clasp, [0, 1, 2, 0, 2, 3], .074, metal);
  lathe(mesh, [[0, -.083], [.49, -.083], [.53, -.093], [.57, -.083], [.60, -.06], [.625, -.02],
    [.625, .055], [.606, .096], [.575, .12], [.545, .12], [.519, .09], [0, .09]], metal, 'z');
  lathe(mesh, [[0, .091], [.45, .091], [.495, .1], [.51, .105]], insetMetal, 'z');
  lathe(mesh, [[.455, .091], [.465, .111], [.477, .111], [.487, .093]], metal, 'z');
  lathe(mesh, [[.28, .093], [.287, .101], [.301, .101], [.307, .093]], metal, 'z');
  bolt(mesh, -.33, .105, .44, metal);
  for (let i = 0; i < 24; i++) {
    const angle = i * fullTurn / 24;
    const dot = (radius: number, delta: number): [number, number] =>
      [radius * Math.cos(angle + delta), -.33 + radius * Math.sin(angle + delta)];
    emboss(mesh, [dot(.365, 0), dot(.39, -.024), dot(.416, 0), dot(.39, .024)], [0, 1, 2, 0, 2, 3], .097, metal);
  }
}

const meshes = new Map<AwardKind, Float32Array>();

export function awardMesh(kind: AwardKind) {
  const cached = meshes.get(kind);
  if (cached) return cached;
  const data: Mesh = [];
  if (kind === 'trophy') trophyMesh(data);
  else medalMesh(data);
  const mesh = new Float32Array(data);
  meshes.set(kind, mesh);
  return mesh;
}
