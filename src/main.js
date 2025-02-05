import * as THREE from 'three';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { World } from 'three/addons/libs/ecsy.module.js';
import { AudioManager } from './audioManager.js';
import { ObjectManager } from './objectManager';
import { HandManager} from "./handInteraction";


//initialize
let world = new World();
const clock = new THREE.Clock();
const audioManager = new AudioManager();
const objectManager = new ObjectManager();
const listener = new THREE.AudioListener();
let camera, scene, renderer;

// Define color options for spheres
const colors = [
    { color: "#FF0000", name: "red" },
    { color: "#00FF00", name: "green" },
    { color: "#0000FF", name: "blue" },
    { color: "#FFFFFF", name: "white" }
];

// WebSocket setup
// const ws = new WebSocket("ws://localhost:9002");
// ws.onopen = () => { console.log("Connected to WebSocket server"); };

// // WebSocket setup
// const ws = new WebSocket( 'https://192.168.0.199:8080' ); // has to be changed to right ip
// ws.onopen = () => {
//     ws.send('connection established');
// };
init();

function init()
{
    // Scene, Camera
     scene = new THREE.Scene();
     camera = new THREE.PerspectiveCamera(
        60,
        window.innerWidth / window.innerHeight,
        0.1,
        10000); //near needs to stay at 0.1, else hands are not visible
    camera.position.z = 5;

    // Renderer
    renderer = new THREE.WebGLRenderer({antialias: true});

    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x292929, 1);
    document.body.appendChild(renderer.domElement);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const sessionInit = {
        requiredFeatures: ['hand-tracking']
    };
    document.body.appendChild(VRButton.createButton(renderer, sessionInit));//adds a VR-button to scene
    renderer.xr.enabled = true; //enable xr rendering
    renderer.setAnimationLoop(render) // needed so it works in VR

    // Controls
    let container = document.createElement('div');
    document.body.appendChild(container);
    let controls = new OrbitControls(camera, container);
    controls.target.set(0, 1.6, 0);
    controls.update();

    // Add hands
    let hands = HandManager.createHands(renderer);
    scene.add(hands)

    // // Simple sphere
    // let sphere = objectManager.createSphere();
    // scene.add(sphere); // sphere sits at (0,2,0)

    // Create world
    world = HandManager.createWorld(
        hands.getObjectByName('handPointer1'),  // Hand pointer 1
        hands.getObjectByName('handPointer2'),  // Hand pointer 2
    )

    createColorBalls();

    // Room with two colored walls for orientation
    let room = objectManager.createRoom();
    scene.add(room);

    camera.add( listener );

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
        console.log('Color '+ index + ':' + colorData.color)

        let sphere = objectManager.createSphere(colorData, positions[index])
        scene.add(sphere);

        audioManager.addAudioToMesh(sphere, '/resources/sounds/funky-loop.wav', listener, 1);

        world = HandManager.addObjectToWorld(world, sphere)
    });
}
// Render function
function render() {
    const delta = clock.getDelta();
    const elapsedTime = clock.elapsedTime;
    renderer.xr.updateCamera( camera );
    world.execute( delta, elapsedTime );

    // scale each sphere with audio by using analyser from audiomanager
    scene.children.forEach((child) => {
        if (child.userData && child.userData.audio && child.userData.audio.isPlaying) {
            audioManager.scaleMeshWithFrequency(child);
        }
    });

    renderer.render(scene, camera);
}

render();