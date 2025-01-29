import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// Scene setup
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 2, 5);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// Controls (Enable Mouse Dragging)
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 1.5, 0);
controls.update();

// Lighting
const ambientLight = new THREE.AmbientLight(0x888888, 1.5);
scene.add(ambientLight);

const pointLight = new THREE.PointLight("#FFFFFF", 9);
pointLight.position.set(0, 2, 2);
scene.add(pointLight);

// Room setup
createRoom();

// Ball tracking
const balls = [];
let grabbedBall = null;
let originalPosition = new THREE.Vector3(); // Store the original position of the grabbed ball

// WebSocket setup
const ws = new WebSocket("ws://localhost:9002");
ws.onopen = () => console.log("Connected to WebSocket server");

// Create Color Balls
createColorBalls();

/**
 * Creates a cubic room with four walls and a floor.
 */
function createRoom() {
    const roomSize = 5;
    const wallMaterial = new THREE.MeshStandardMaterial({ color: 0x222222, side: THREE.BackSide });

    const roomGeometry = new THREE.BoxGeometry(roomSize, roomSize, roomSize);
    const room = new THREE.Mesh(roomGeometry, wallMaterial);
    room.position.y = roomSize / 2;
    scene.add(room);
}

/**
 * Creates four color balls positioned around the center without overlapping.
 */
function createColorBalls() {
    const radius = 0.3; // Ball size
    const distance = radius * 2; // Ensure no overlap
    const centerY = 1.5;

    const positions = [
        { x: -distance, y: centerY, z: 0 },  // Red
        { x: distance, y: centerY, z: 0 },   // Green
        { x: 0, y: centerY, z: -distance },  // Blue
        { x: 0, y: centerY, z: distance }    // White
    ];

    const colors = [
        { color: "#FF0000", name: "red" },
        { color: "#00FF00", name: "green" },
        { color: "#0000FF", name: "blue" },
        { color: "#FFFFFF", name: "white" }
    ];

    colors.forEach((colorData, index) => {
        const sphereGeometry = new THREE.SphereGeometry(radius, 32, 32);
        const sphereMaterial = new THREE.MeshStandardMaterial({ color: colorData.color });

        const sphere = new THREE.Mesh(sphereGeometry, sphereMaterial);
        sphere.position.set(positions[index].x, positions[index].y, positions[index].z);
        sphere.name = colorData.name;
        scene.add(sphere);
        balls.push(sphere);
    });
}

/**
 * Handles mouse press to grab a ball.
 */
window.addEventListener('mousedown', onMouseDown, false);
function onMouseDown(event) {
    const mouse = new THREE.Vector2();
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(balls);

    if (intersects.length > 0) {
        // Grab the first intersected ball
        grabbedBall = intersects[0].object;
        originalPosition.copy(grabbedBall.position); // Store the original position
        console.log(`Picked up: ${grabbedBall.name}`);

        // Send color change event to WebSocket
        ws.send(JSON.stringify({ type: "color_change", color: grabbedBall.name }));
        pointLight.color.set(grabbedBall.material.color);
    }
}
 
/**
 * Handles mouse movement to drag the grabbed ball.
 */
window.addEventListener('mousemove', onMouseMove, false);
function onMouseMove(event) {
    if (grabbedBall) {
        const mouse = new THREE.Vector2();
        mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
        mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(mouse, camera);
        const intersects = raycaster.intersectObject(scene, true);

        if (intersects.length > 0) {
            const point = intersects[0].point;
            grabbedBall.position.set(point.x, point.y, point.z);
        }

        // Map X-axis to Pan (0-255)
        const pan = ((grabbedBall.position.x + 2) / 4) * 255;

        // Map Y-axis to Tilt (0-255) (Initial upward light direction)
        const tilt = ((2 - grabbedBall.position.y) / 4) * 255;

        // Send updates to WebSocket
        ws.send(JSON.stringify({
            type: "light_control",
            pan: pan,
            tilt: tilt
        }));
    }
}

/**
 * Handles mouse release to return the ball to its original position.
 */
window.addEventListener('mouseup', onMouseUp, false);
function onMouseUp() {
    if (grabbedBall) {
        grabbedBall.position.copy(originalPosition); // Reset position
        grabbedBall = null;
    }
}

/**
 * Rendering loop.
 */
function render() {
    renderer.render(scene, camera);
}
renderer.setAnimationLoop(render);
