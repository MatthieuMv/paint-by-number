import { BoxGeometry, Mesh, MeshNormalMaterial, PerspectiveCamera, Scene, WebGLRenderer } from "three";

const renderer = new WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.append(renderer.domElement);
const scene = new Scene();
const camera = new PerspectiveCamera(50, window.innerWidth / window.innerHeight);
camera.position.z = 4;
const cube = new Mesh(new BoxGeometry(), new MeshNormalMaterial());
scene.add(cube);
renderer.setAnimationLoop((time) => {
  cube.rotation.set(time / 2000, time / 1400, 0);
  renderer.render(scene, camera);
});
