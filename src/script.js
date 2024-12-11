import * as THREE from 'three';

// Scene, Camera, Renderer
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    1000);
camera.position.z = 5;

const renderer = new THREE.WebGLRenderer();
renderer.setSize( window.innerWidth, window.innerHeight );
document.body.appendChild( renderer.domElement );

// Adds simple sphere to the scene
const sphere = {
    geometry: new THREE.SphereGeometry(5, 32, 32),
    material: new THREE.MeshPhongMaterial({color: "#0f0"}),
    hemiLight: new THREE.HemisphereLight(0xB1E1FF, 0xB97A20, 1)
};
sphere.mesh = new THREE.Mesh(sphere.geometry, sphere.material);
scene.add(sphere.mesh);
scene.add(sphere.hemiLight);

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