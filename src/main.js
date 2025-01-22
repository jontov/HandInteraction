import * as THREE from 'three';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { XRControllerModelFactory } from 'three/addons/webxr/XRControllerModelFactory.js';
import { XRHandModelFactory } from 'three/addons/webxr/XRHandModelFactory.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { OculusHandPointerModel } from 'three/addons/webxr/OculusHandPointerModel.js';

//handinteraction
import { World, System, Component, TagComponent, Types } from 'three/addons/libs/ecsy.module.js';

class Object3D extends Component { }

Object3D.schema = {
    object: { type: Types.Ref }
};

class Draggable extends Component { }

Draggable.schema = {
    // draggable states: [detached, hovered, to-be-attached, attached, to-be-detached]
    state: { type: Types.String, default: 'none' },
    originalParent: { type: Types.Ref, default: null },
    attachedPointer: { type: Types.Ref, default: null }
};

class DraggableSystem extends System {

    execute( /*delta, time*/ ) {

        this.queries.draggable.results.forEach( entity => {

            const draggable = entity.getMutableComponent( Draggable );
            const object = entity.getComponent( Object3D ).object;
            if ( draggable.originalParent == null ) {

                draggable.originalParent = object.parent;

            }

            switch ( draggable.state ) {

                case 'to-be-attached':
                    draggable.attachedPointer.children[ 0 ].attach( object );
                    draggable.state = 'attached';
                    break;
                case 'to-be-detached':
                    draggable.originalParent.attach( object );
                    draggable.state = 'detached';
                    break;
                default:
                    object.scale.set( 1, 1, 1 );

            }

        } );

    }

}

DraggableSystem.queries = {
    draggable: {
        components: [ Draggable ]
    }
};

class Button extends Component { }

Button.schema = {
    // button states: [none, hovered, pressed]
    currState: { type: Types.String, default: 'none' },
    prevState: { type: Types.String, default: 'none' },
    action: { type: Types.Ref, default: () => { } }
};

class ButtonSystem extends System {

    execute( /*delta, time*/ ) {

        this.queries.buttons.results.forEach( entity => {

            const button = entity.getMutableComponent( Button );
            const buttonMesh = entity.getComponent( Object3D ).object;
            if ( button.currState == 'none' ) {

                buttonMesh.scale.set( 1, 1, 1 );

            } else {

                buttonMesh.scale.set( 1.1, 1.1, 1.1 );

            }

            if ( button.currState == 'pressed' && button.prevState != 'pressed' ) {

                button.action();

            }

            // preserve prevState, clear currState
            // HandRaySystem will update currState
            button.prevState = button.currState;
            button.currState = 'none';

        } );

    }

}

ButtonSystem.queries = {
    buttons: {
        components: [ Button ]
    }
};

class Intersectable extends TagComponent { }

class HandRaySystem extends System {

    init( attributes ) {

        this.handPointers = attributes.handPointers;

    }

    execute( /*delta, time*/ ) {

        this.handPointers.forEach( hp => {

            let distance = null;
            let intersectingEntity = null;
            this.queries.intersectable.results.forEach( entity => {

                const object = entity.getComponent( Object3D ).object;
                const intersections = hp.intersectObject( object, false );
                if ( intersections && intersections.length > 0 ) {

                    if ( distance == null || intersections[ 0 ].distance < distance ) {

                        distance = intersections[ 0 ].distance;
                        intersectingEntity = entity;

                    }

                }

            } );
            if ( distance ) {

                hp.setCursor( distance );
                if ( intersectingEntity.hasComponent( Button ) ) {

                    const button = intersectingEntity.getMutableComponent( Button );
                    if ( hp.isPinched() ) {

                        button.currState = 'pressed';

                    } else if ( button.currState != 'pressed' ) {

                        button.currState = 'hovered';

                    }

                }

                if ( intersectingEntity.hasComponent( Draggable ) ) {

                    const draggable = intersectingEntity.getMutableComponent( Draggable );
                    const object = intersectingEntity.getComponent( Object3D ).object;
                    object.scale.set( 1.1, 1.1, 1.1 );
                    if ( hp.isPinched() ) {

                        if ( ! hp.isAttached() && draggable.state != 'attached' ) {

                            draggable.state = 'to-be-attached';
                            draggable.attachedPointer = hp;
                            hp.setAttached( true );

                        }

                    } else {

                        if ( hp.isAttached() && draggable.state == 'attached' ) {

                            console.log( 'hello' );
                            draggable.state = 'to-be-detached';
                            draggable.attachedPointer = null;
                            hp.setAttached( false );

                        }

                    }

                }

            } else {

                hp.setCursor( 1.5 );

            }

        } );

    }

}

HandRaySystem.queries = {
    intersectable: {
        components: [ Intersectable ]
    }
};

class HandsInstructionText extends TagComponent { }

class InstructionSystem extends System {

    init( attributes ) {

        this.controllers = attributes.controllers;

    }

    execute( /*delta, time*/ ) {

        let visible = false;
        this.controllers.forEach( controller => {

            if ( controller.visible ) {

                visible = true;

            }

        } );

        this.queries.instructionTexts.results.forEach( entity => {

            const object = entity.getComponent( Object3D ).object;
            object.visible = visible;

        } );

    }

}

InstructionSystem.queries = {
    instructionTexts: {
        components: [ HandsInstructionText ]
    }
};

//initialize
const world = new World();
const clock = new THREE.Clock();
let camera, scene, renderer;
// controllers
let controller1, controller2;
let hand1, hand2;
let controllerGrip1, controllerGrip2;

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

    //controls
    let container = document.createElement('div');
    document.body.appendChild(container);
    let controls = new OrbitControls(camera, container);
    controls.target.set(0, 1.6, 0);
    controls.update();

    // controllers
    controller1 = renderer.xr.getController(0);
    scene.add(controller1);

    controller2 = renderer.xr.getController(1);
    scene.add(controller2);

    const controllerModelFactory = new XRControllerModelFactory();
    const handModelFactory = new XRHandModelFactory();

    // Hand 1
    controllerGrip1 = renderer.xr.getControllerGrip(0);
    controllerGrip1.add(controllerModelFactory.createControllerModel(controllerGrip1));
    scene.add(controllerGrip1);

    hand1 = renderer.xr.getHand(0);
    hand1.add(handModelFactory.createHandModel(hand1, 'mesh'));
    const handPointer1 = new OculusHandPointerModel( hand1, controller2 );
    hand1.add( handPointer1 );
    scene.add(hand1);

    // Hand 2
    controllerGrip2 = renderer.xr.getControllerGrip(1);
    controllerGrip2.add(controllerModelFactory.createControllerModel(controllerGrip2));
    scene.add(controllerGrip2);

    hand2 = renderer.xr.getHand(1);
    hand2.add(handModelFactory.createHandModel(hand2, 'mesh'));
    const handPointer2 = new OculusHandPointerModel( hand2, controller2 );
    hand2.add( handPointer2 );
    scene.add(hand2);

    const geometry = new THREE.BufferGeometry().setFromPoints( [ new THREE.Vector3( 0, 0, 0 ), new THREE.Vector3( 0, 0, - 1 ) ] );

    const line = new THREE.Line( geometry );
    line.name = 'line';
    line.scale.z = 5;

    controller1.add( line.clone() );
    controller2.add( line.clone() );


    // Ground for sphere, later to be replaced with tracked hand
    let groundMat = new THREE.MeshPhongMaterial({color: "#584519"});
    let ground = new THREE.Mesh(
        new THREE.CylinderGeometry(1.3, 1.3, 0.2),
        groundMat);
    ground.position.set(0, -0.8, 0); // ground slightly under sphere to make sphere appear floating
    ground.receiveShadow = true;
    scene.add(ground);

    //world init
    world
        .registerComponent( Object3D )
        .registerComponent( Intersectable )
        .registerComponent( HandsInstructionText )
        .registerComponent( Draggable )
        .registerComponent( Button );

    world
        .registerSystem( InstructionSystem, { controllers: [ controllerGrip1, controllerGrip2 ] } )
        .registerSystem( DraggableSystem )
        .registerSystem( ButtonSystem )
        .registerSystem( HandRaySystem, { handPointers: [ handPointer1, handPointer2 ] } );

    // Simple sphere
    let sphereMat = new THREE.MeshPhongMaterial({color: "#48AEA2"});
    let sphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.5, 32, 16),
        sphereMat);
    sphere.castShadow = true;
    scene.add(sphere); // sphere sits at (0,0,0)

    const entity = world.createEntity();
    entity.addComponent( Intersectable );
    entity.addComponent( Object3D, { object: sphere } );
    entity.addComponent( Draggable );

    // Lights
    const ambiLight = new THREE.AmbientLight("#FAFBE3", 2);
    scene.add(ambiLight);
    const dirLight = new THREE.DirectionalLight("#F8F9F3", 6);
    scene.add(dirLight); // directional light to imitate a light bulb at the ceiling
    dirLight.position.set(-2, 7, 3);
    dirLight.target = sphere;
    dirLight.castShadow = true;
    const pointLight = new THREE.PointLight("#F7EACC", 9);
    pointLight.position.set(0, 0, 0);
    scene.add(pointLight); // point light to make sphere to emit light
}

function render() {
    const delta = clock.getDelta();
    const elapsedTime = clock.elapsedTime;
    renderer.xr.updateCamera( camera );
    world.execute( delta, elapsedTime );
    renderer.render(scene, camera);
}
console.log('Hand 1 Pointer Position: ', handPointer1.position);
console.log('Hand 2 Pointer Position: ', handPointer2.position);