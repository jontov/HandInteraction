import * as THREE from 'three';

// Scene, Camera, Renderer
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(
    75, // field of view
    window.innerWidth / window.innerHeight, // aspect ratio
    0.1, // near clipping
    1000 // far clipping
);
camera.position.set(0, 1.6, 0); // Kamera leicht über dem Boden positionieren (wie menschliche Augenhöhe)

const renderer = new THREE.WebGLRenderer();
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// Raum erstellen (Wände, Boden und Decke)
const roomGeometry = new THREE.BoxGeometry(10, 10, 10);
const roomMaterial = new THREE.MeshBasicMaterial({
    color: 0x808080,
    side: THREE.BackSide // Innenseite des Würfels rendern
});
const room = new THREE.Mesh(roomGeometry, roomMaterial);
scene.add(room);

// Cube element
const cube = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial({ color: 0xff0000 })
);
cube.position.set(0, 1, -3); // Setze den Würfel etwas über dem Boden
scene.add(cube);

// Licht (optional für Akzente im Raum)
const ambientLight = new THREE.AmbientLight(0xffffff, 0.5); // Sanftes Licht
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 0.5); // Lichtquelle
directionalLight.position.set(0, 5, 5);
scene.add(directionalLight);

// Variablen für Maussteuerung
let isDragging = false; // True, wenn die Maustaste gehalten wird
let previousMousePosition = { x: 0, y: 0 };

const cameraRotation = { x: 0, y: 0 }; // Aktuelle Kamera-Rotationswerte

// Eventlistener: Mausklick
window.addEventListener('mousedown', () => {
    isDragging = true;
});

window.addEventListener('mouseup', () => {
    isDragging = false;
});

window.addEventListener('mousemove', (event) => {
    if (!isDragging) return;

    // Mausbewegung berechnen
    const deltaMove = {
        x: event.movementX || event.mozMovementX || event.webkitMovementX || 0,
        y: event.movementY || event.mozMovementY || event.webkitMovementY || 0
    };

    // Empfindlichkeit der Bewegung anpassen
    const sensitivity = 0.002; // Je kleiner der Wert, desto langsamer die Bewegung
    cameraRotation.y -= deltaMove.x * sensitivity; // Links/rechts (Yaw)
    cameraRotation.x -= deltaMove.y * sensitivity; // Hoch/runter (Pitch)

    // Begrenzung einstellen für Pitch (dass man nicht unnatürlich weit hoch/runter sieht)
    cameraRotation.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, cameraRotation.x));

    camera.rotation.x = cameraRotation.x;
    camera.rotation.y = cameraRotation.y;
});


// Render loop
const animate = () => {
    requestAnimationFrame(animate);
    renderer.render(scene, camera);
};


animate();