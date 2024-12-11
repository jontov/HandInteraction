import * as THREE from 'three';

// Scene, Camera, Renderer
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    1,
    10000);
camera.position.z = 5;

const renderer = new THREE.WebGLRenderer();
renderer.setSize( window.innerWidth, window.innerHeight );
renderer.setClearColor(0xaaaaaa, 1);
document.body.appendChild( renderer.domElement );

// Adds simple sphere to the scene
let mat = new THREE.MeshPhongMaterial({ color: "#0f0" });
let sphereMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.125, 32, 32),
    mat);
scene.add(sphereMesh);
const light = new THREE.DirectionalLight("#fff",10);
scene.add(light);
light.position.y = 7;
light.lookAt(sphereMesh.position);

// Update mouse position with movement
const mouse = {x: 0, y: 0}
function onMouseMove(event) {
    // Calculate mouse position in normalized device coordinates,
    // (-1 to +1) for both components
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = - (event.clientY / window.innerHeight) * 2 + 1;
}
window.addEventListener('mousemove', onMouseMove, false);

function render() {
    renderer.render(scene, camera);
    requestAnimationFrame(render);
}

render();