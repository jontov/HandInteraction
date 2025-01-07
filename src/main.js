import * as THREE from 'three';
import * as AUDIOMANAGER from './audioManager';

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
window.addEventListener('mousedown', (event) => {
        funkyLoop.changeSrc('/resources/sounds/funky-guitar-loop.wav');
});
function render() {
    // animate mesh to audio frequency
    if (analyser) {
        const frequencyData = analyser.getFrequencyData();

        const averageFrequency = frequencyData.reduce((acc, val) => acc + val, 0) / frequencyData.length;
        const scale = 1 + averageFrequency / 256;

        sphereMesh.scale.set(scale, scale, scale);
    } else {
        sphereMesh.scale.set(2, 1, 1);
    }

    renderer.render(scene, camera);
    requestAnimationFrame(render);
}

// Positional audio
let analyser;
let funkyLoop;
function initializeAudio() {
    const listener = new THREE.AudioListener();
    camera.add( listener );

    funkyLoop = new AUDIOMANAGER.PositionalAudioObject('/resources/sounds/funky-loop.wav', listener, sphereMesh);
    funkyLoop.audio.setVolume(2);
    analyser = funkyLoop.getAnalyser();
}

initializeAudio();
render();