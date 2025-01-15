import * as THREE from 'three';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { XRControllerModelFactory } from 'three/addons/webxr/XRControllerModelFactory.js';
import { XRHandModelFactory } from 'three/addons/webxr/XRHandModelFactory.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// Scene, Camera
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    0.1,
    10000); //near needs to stay at 0.1, else hands are not visible
camera.position.z = 5;
camera.position.y = 5;

// Renderer
const renderer = new THREE.WebGLRenderer( {antialias: true} );

renderer.setSize( window.innerWidth, window.innerHeight );
renderer.setClearColor(0x292929, 1);
document.body.appendChild( renderer.domElement );
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const sessionInit = {
    requiredFeatures: [ 'hand-tracking' ]
};
document.body.appendChild( VRButton.createButton( renderer, sessionInit ) );//adds a VR-button to scene
renderer.xr.enabled = true; //enable xr rendering

//controls
let container = document.createElement( 'div' );
document.body.appendChild( container );
let controls = new OrbitControls(camera, container);
controls.target.set( 0, 1.6, 0 );
controls.update();

// controllers
let controller1, controller2;
let hand1, hand2;
let controllerGrip1, controllerGrip2;

controller1 = renderer.xr.getController( 0 );
scene.add( controller1 );

controller2 = renderer.xr.getController( 1 );
scene.add( controller2 );

const controllerModelFactory = new XRControllerModelFactory();
const handModelFactory = new XRHandModelFactory();

// Hand 1
controllerGrip1 = renderer.xr.getControllerGrip( 0 );
controllerGrip1.add( controllerModelFactory.createControllerModel( controllerGrip1 ) );
scene.add( controllerGrip1 );

hand1 = renderer.xr.getHand( 0 );
hand1.add( handModelFactory.createHandModel( hand1, 'mesh') );

scene.add( hand1 );

// Hand 2
controllerGrip2 = renderer.xr.getControllerGrip( 1 );
controllerGrip2.add( controllerModelFactory.createControllerModel( controllerGrip2 ) );
scene.add( controllerGrip2 );

hand2 = renderer.xr.getHand( 1 );
hand2.add( handModelFactory.createHandModel( hand2, 'mesh' ) );
scene.add( hand2 );

// Simple sphere
let sphereMat = new THREE.MeshPhongMaterial({ color: "#48AEA2"});
let sphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 32, 16),
    sphereMat);
sphere.castShadow = true;
scene.add(sphere); // sphere sits at (0,0,0)

// Ground for sphere, later to be replaced with tracked hand
let groundMat = new THREE.MeshPhongMaterial({ color: "#584519"});
let ground = new THREE.Mesh(
    new THREE.CylinderGeometry(1.3, 1.3,0.2),
    groundMat);
ground.position.set(0,-0.8,0); // ground slightly under sphere to make sphere appear floating
ground.receiveShadow = true;
scene.add(ground);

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

function render() {
    renderer.render(scene, camera);
}

renderer.setAnimationLoop(render) // needed so it works in VR