import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { XRHandModelFactory } from 'three/addons/webxr/XRHandModelFactory.js';

// Component definitions
class Object3D {
    constructor(object) { this.object = object; }
}

class Draggable {
    constructor() {
        this.state = 'none';
        this.originalParent = null;
        this.attachedPointer = null;
    }
}

class HandRaySystem {
    constructor(handPointers) { this.handPointers = handPointers; }

    execute() {
        this.handPointers.forEach(hp => {
            console.log("Hand Pointer Object:", hp);
            if (!hp.intersectObject) {
                console.error("hp.intersectObject is not a function. Check hp initialization.");
                return;
            }

            let intersectingEntity = null;
            let minDistance = null;

            scene.traverse(child => {
                if (child.isMesh) {
                    const intersections = hp.intersectObject(child, false);
                    if (intersections.length > 0) {
                        const distance = intersections[0].distance;
                        if (minDistance === null || distance < minDistance) {
                            minDistance = distance;
                            intersectingEntity = child;
                        }
                    }
                }
            });

            if (minDistance !== null) {
                hp.setCursor(minDistance);
                if (intersectingEntity) {
                    handleGrabAction(hp, intersectingEntity);
                }
            } else {
                hp.setCursor(1.5);
            }
        });
    }
}

function handleGrabAction(hp, object) {
    if (hp.isPinched() && !hp.isAttached()) {
        releaseOtherObjects(hp);
        hp.setAttached(true);
        console.log("Grabbed:", object.name);

        // Restrict hand Y position to be above ground level
        const handPosition = hp.position;
        const adjustedY = Math.max(handPosition.y, 0);

        // Map position to light direction
        const pan = mapRange(handPosition.x, -5, 5, 0, 255);
        const tilt = mapRange(adjustedY, 0, 5, 127, 255); // Ensure tilt is above 127

        ws.send(JSON.stringify({
            type: "light_control",
            color: object.name,
            pan: Math.floor(pan),
            tilt: Math.floor(tilt)
        }));
        pointLight.color.set(object.material.color);
    } else if (!hp.isPinched() && hp.isAttached()) {
        hp.setAttached(false);
    }
}

function releaseOtherObjects(currentPointer) {
    scene.children.forEach(child => {
        if (child.isMesh && child.attachedPointer === currentPointer) {
            child.attachedPointer = null;
            currentPointer.setAttached(false);
        }
    });
}

// Utility function for mapping ranges
function mapRange(value, minInput, maxInput, minOutput, maxOutput) {
    return ((value - minInput) / (maxInput - minInput)) * (maxOutput - minOutput) + minOutput;
}

// Scene setup
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 10000);
camera.position.set(0, 3, 7);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

document.body.appendChild(VRButton.createButton(renderer, { requiredFeatures: ['hand-tracking'] }));
renderer.xr.enabled = true;
renderer.setAnimationLoop(render);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0, 0);
controls.update();

const handModelFactory = new XRHandModelFactory();
const hand1 = renderer.xr.getHand(0);
hand1.add(handModelFactory.createHandModel(hand1, 'mesh'));
scene.add(hand1);

const hand2 = renderer.xr.getHand(1);
hand2.add(handModelFactory.createHandModel(hand2, 'mesh'));
scene.add(hand2);

const ws = new WebSocket("ws://localhost:9002");
ws.onopen = () => { console.log("Connected to WebSocket server"); };

const pointLight = new THREE.PointLight("#FFFFFF", 9);
pointLight.position.set(0, 0, 0);
scene.add(pointLight);

createColorBalls();

function createColorBalls() {
    const positions = [
        { x: 2, y: 0, z: 0 },
        { x: -2, y: 0, z: 0 },
        { x: 0, y: 0, z: 2 },
        { x: 0, y: 0, z: -2 }
    ];

    const colors = [
        { color: "#FF0000", name: "red" },
        { color: "#00FF00", name: "green" },
        { color: "#0000FF", name: "blue" },
        { color: "#FFFFFF", name: "white" }
    ];

    colors.forEach((colorData, index) => {
        const sphereGeometry = new THREE.SphereGeometry(0.2, 32, 32);
        const sphereMaterial = new THREE.MeshStandardMaterial({ color: colorData.color });
        const sphere = new THREE.Mesh(sphereGeometry, sphereMaterial);
        sphere.position.set(positions[index].x, positions[index].y, positions[index].z);
        sphere.name = colorData.name;
        scene.add(sphere);
    });
}

function render() {
    renderer.render(scene, camera);
}

document.addEventListener('click', () => {
    if (audioManager.context.state === 'suspended') {
        audioManager.context.resume();
    }
});
