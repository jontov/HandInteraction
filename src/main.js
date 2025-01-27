import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Component, System, TagComponent, Types, World } from 'three/addons/libs/ecsy.module.js';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { XRControllerModelFactory } from 'three/addons/webxr/XRControllerModelFactory.js';
import { XRHandModelFactory } from 'three/addons/webxr/XRHandModelFactory.js';
import { AudioManager } from './audioManager.js';

// Component definitions
class Object3D extends Component { }
Object3D.schema = { object: { type: Types.Ref } };

class Draggable extends Component { }
Draggable.schema = {
    state: { type: Types.String, default: 'none' },
    originalParent: { type: Types.Ref, default: null },
    attachedPointer: { type: Types.Ref, default: null }
};

class DraggableSystem extends System {
    execute() {
        this.queries.draggable.results.forEach(entity => {
            const draggable = entity.getMutableComponent(Draggable);
            const object = entity.getComponent(Object3D).object;
            if (draggable.originalParent == null) draggable.originalParent = object.parent;

            switch (draggable.state) {
                case 'to-be-attached':
                    draggable.attachedPointer.children[0].attach(object);
                    draggable.state = 'attached';
                    break;
                case 'to-be-detached':
                    draggable.originalParent.attach(object);
                    draggable.state = 'detached';
                    break;
                default:
                    object.scale.set(1, 1, 1);
            }
        });
    }
}
DraggableSystem.queries = { draggable: { components: [Draggable] } };

class Intersectable extends TagComponent { }
class HandRaySystem extends System {
    init(attributes) { this.handPointers = attributes.handPointers; }
    execute() {
        this.handPointers.forEach(hp => {
            let distance = null;
            let intersectingEntity = null;
            this.queries.intersectable.results.forEach(entity => {
                const object = entity.getComponent(Object3D).object;
                const intersections = hp.intersectObject(object, false);
                if (intersections && intersections.length > 0) {
                    if (distance == null || intersections[0].distance < distance) {
                        distance = intersections[0].distance;
                        intersectingEntity = entity;
                    }
                }
            });

            if (distance) {
                hp.setCursor(distance);
                if (intersectingEntity.hasComponent(Draggable)) {
                    const draggable = intersectingEntity.getMutableComponent(Draggable);
                    const object = intersectingEntity.getComponent(Object3D).object;
                    if (hp.isPinched() && !hp.isAttached() && draggable.state !== 'attached') {
                        draggable.state = 'to-be-attached';
                        draggable.attachedPointer = hp;
                        hp.setAttached(true);
                        console.log("Grabbed:", object.name);

                        // Send the color change event to the WebSocket server
                        ws.send(JSON.stringify({ type: "color_change", color: object.name }));
                        pointLight.color.set(object.material.color);
                    } else if (!hp.isPinched() && hp.isAttached() && draggable.state === 'attached') {
                        draggable.state = 'to-be-detached';
                        draggable.attachedPointer = null;
                        hp.setAttached(false);
                    }
                }
            } else {
                hp.setCursor(1.5);
            }
        });
    }
}
HandRaySystem.queries = { intersectable: { components: [Intersectable] } };

// Scene setup
const world = new World();
const clock = new THREE.Clock();
const audioManager = new AudioManager();
const listener = new THREE.AudioListener();
let camera, scene, renderer;
let controller1, controller2, hand1, hand2;
let pointLight;

// Define color options for spheres
const colors = [
    { color: "#FF0000", name: "red" },
    { color: "#00FF00", name: "green" },
    { color: "#0000FF", name: "blue" },
    { color: "#FFFFFF", name: "white" }
];

// WebSocket setup
const ws = new WebSocket("ws://localhost:9002");
ws.onopen = () => { console.log("Connected to WebSocket server"); };

// Initialize the scene
init();

function init() {
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 10000);
    camera.position.set(0, 3, 7);

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x292929, 1);
    document.body.appendChild(renderer.domElement);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    document.body.appendChild(VRButton.createButton(renderer, { requiredFeatures: ['hand-tracking'] }));
    renderer.xr.enabled = true;
    renderer.setAnimationLoop(render);

    let controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0, 0);
    controls.update();

    controller1 = renderer.xr.getController(0);
    scene.add(controller1);
    controller2 = renderer.xr.getController(1);
    scene.add(controller2);

    const controllerModelFactory = new XRControllerModelFactory();
    const handModelFactory = new XRHandModelFactory();

    hand1 = renderer.xr.getHand(0);
    hand1.add(handModelFactory.createHandModel(hand1, 'mesh'));
    scene.add(hand1);

    hand2 = renderer.xr.getHand(1);
    hand2.add(handModelFactory.createHandModel(hand2, 'mesh'));
    scene.add(hand2);

    world.registerComponent(Object3D).registerComponent(Intersectable).registerComponent(Draggable);
    world.registerSystem(DraggableSystem).registerSystem(HandRaySystem, { handPointers: [hand1, hand2] });

    createColorBalls();

    // Lights
    pointLight = new THREE.PointLight("#FFFFFF", 9);
    pointLight.position.set(0, 0, 0);
    scene.add(pointLight);

    camera.add(listener);
}

// Create color balls around the center
function createColorBalls() {
    const distance = 2;
    const positions = [
        { x: distance, y: 0, z: 0 },  // Right
        { x: -distance, y: 0, z: 0 }, // Left
        { x: 0, y: 0, z: distance },  // Front
        { x: 0, y: 0, z: -distance }  // Back
    ];

    colors.forEach((colorData, index) => {
        let sphereGeometry = new THREE.SphereGeometry(0.2, 32, 32);
        let sphereMaterial = new THREE.MeshStandardMaterial({ color: colorData.color });
        let sphere = new THREE.Mesh(sphereGeometry, sphereMaterial);
        sphere.position.set(positions[index].x, positions[index].y, positions[index].z);
        sphere.name = colorData.name;
        scene.add(sphere);

        let entity = world.createEntity();
        entity.addComponent(Object3D, { object: sphere })
              .addComponent(Intersectable)
              .addComponent(Draggable);
    });
}

// Render function
function render() {
    const delta = clock.getDelta();
    renderer.xr.updateCamera(camera);
    world.execute(delta, clock.elapsedTime);
    renderer.render(scene, camera);
}
