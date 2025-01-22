import * as THREE from 'three';

// Scene, Camera
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    1,
    10000);
camera.position.z = 5;

// Renderer
const renderer = new THREE.WebGLRenderer();
renderer.setSize( window.innerWidth, window.innerHeight );
renderer.setClearColor(0x292929, 1);
document.body.appendChild( renderer.domElement );
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// Simple sphere
let sphereMat = new THREE.MeshPhongMaterial({ color: "#48AEA2"});
let sphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 32, 16),
    sphereMat);
sphere.castShadow = true;
scene.add(sphere); // sphere sits at (0,0,0)

// Box as room
let room = new THREE.Mesh(
    new THREE.BoxGeometry(7,4.5,8), // 1 equals one meter
    new THREE.MeshPhongMaterial({ color: "#232323", side: THREE.BackSide }),
);
room.receiveShadow = true;
scene.add(room);
let whiteWall = new THREE.Mesh(
    new THREE.PlaneGeometry(6,4.5),
    new THREE.MeshBasicMaterial({color: "#afafaf"}),
);
whiteWall.position.set(1,0,-4);
scene.add(whiteWall);
let greyWall = new THREE.Mesh(
    new THREE.PlaneGeometry(8,4.5),
    new THREE.MeshBasicMaterial({color: "#646464"}),
);
greyWall.rotateY(Math.PI / 180 * 90);
greyWall.position.set(-3.49,0,0);
scene.add(greyWall);

// Lights
const ambiLight = new THREE.AmbientLight("#FAFBE3", 2);
scene.add(ambiLight);
const dirLight = new THREE.DirectionalLight("#F8F9F3",6);
scene.add(dirLight); // directional light to imitate a light bulb at the ceiling
dirLight.position.set(-2,7,3);
dirLight.target = sphere;
dirLight.castShadow = true;
const pointLight = new THREE.PointLight("#F7EACC", 9);
pointLight.position.set(0,0,0);
scene.add(pointLight); // point light to make sphere to emit light

// Update mouse position with movement
const mouse = {x: 0, y: 0}
function onMouseMove(event) {
    // Calculate mouse position in normalized device coordinates,
    // (-1 to +1) for both components
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = - (event.clientY / window.innerHeight) * 2 + 1;
}
window.addEventListener('mousemove', onMouseMove, false);

// Check if mouse is clicked
let moveSphere = false;
let mouseOverSphere = true;
document.addEventListener('mousedown', function(event) {
    switch (event.button) {
        case 0: // left mouse button
            if ( mouseOverSphere ) { moveSphere = !moveSphere; }
            break;
        default:
            break;
    }
});

const raycaster = new THREE.Raycaster();

function render() {
    // animate mesh to audio frequency
    if (analyser) {
        const frequencyData = analyser.getFrequencyData();

        const averageFrequency = frequencyData.reduce((acc, val) => acc + val, 0) / frequencyData.length;
        const scale = 1 + averageFrequency / 256;

        sphere.scale.set(scale, scale, scale);
    }

    // Check if mouse coordinates are within sphere
    mouseOverSphere = ((mouse.x - sphere.position.x - 0.2) * (mouse.x - sphere.position.x + 0.2) <= 0
        && (mouse.y - sphere.position.y - 0.2) * (mouse.y - sphere.position.x + 0.2) <= 0);

    // Move sphere with mouse
    raycaster.setFromCamera(mouse, camera);
    let source = new THREE.Vector3();
    source.copy(raycaster.ray.direction);
    source.multiplyScalar(6);
    source.z = 0;
    if ( moveSphere ) {
        sphere.position.copy(source);
        pointLight.position.copy(source);
    }

    renderer.render(scene, camera);
    requestAnimationFrame(render);
}

// Positional audio
let analyser;
function initializeAudio() {
    const listener = new THREE.AudioListener();
    camera.add( listener );

    const sound = new THREE.PositionalAudio( listener );
    const audioLoader = new THREE.AudioLoader();

    // Funky Loop by mvrasseli -- https://freesound.org/s/516738/ -- License: Creative Commons 0
    audioLoader.load( '/resources/sounds/funky-loop.wav', function( buffer ) {
        sound.setBuffer( buffer );
        sound.setLoop( true );
        sound.setVolume( 1 );
        sound.setRefDistance( 1 );
        sound.play();

        analyser = new THREE.AudioAnalyser( sound, 32 );
    })
    sphere.add( sound );
}

initializeAudio();
render();