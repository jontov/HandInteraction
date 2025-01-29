import * as THREE from 'three';
import { XRControllerModelFactory } from 'three/addons/webxr/XRControllerModelFactory.js';
import { XRHandModelFactory } from 'three/addons/webxr/XRHandModelFactory.js';
import { OculusHandPointerModel } from 'three/addons/webxr/OculusHandPointerModel.js';
import { World, System, Component, TagComponent, Types } from 'three/addons/libs/ecsy.module.js';
import { AudioManager } from './audioManager.js';

// WebSocket setup
const ws = new WebSocket( 'https://192.168.0.199:8080' ); // has to be changed to right ip
ws.onopen = () => {
    ws.send('connection established');
};

// Define color options for spheres
export const colors = [
    { color: "#FF0000", name: "red" },
    { color: "#00FF00", name: "green" },
    { color: "#0000FF", name: "blue" },
    { color: "#FFFFFF", name: "white" }
];
export class HandManager {

    static createWorld(handPointer1, handPointer2) {
        let world;
        console.log(handPointer1)
        console.log(handPointer2)
        world = new World();
        world
            .registerComponent( Object3D )
            .registerComponent( Intersectable )
            .registerComponent( Draggable )
        world
            .registerSystem( DraggableSystem )
            .registerSystem( HandRaySystem, { handPointers: [ handPointer1, handPointer2 ] } );

        return world
    }

    static addObjectToWorld(world, object) {
        const entity = world.createEntity();
        entity.addComponent( Intersectable );
        entity.addComponent( Object3D, { object: object } );
        entity.addComponent( Draggable );
        //maybe add some identifier here

        return world
    }

    static createHands(renderer) {
        let controller1, controller2;
        let hand1, hand2;
        let controllerGrip1, controllerGrip2;
        let hands = new THREE.Group();
        // controllers
        controller1 = renderer.xr.getController(0);
        hands.add(controller1);

        controller2 = renderer.xr.getController(1);
        hands.add(controller2);

        const controllerModelFactory = new XRControllerModelFactory();
        const handModelFactory = new XRHandModelFactory();

        // Hand 1
        controllerGrip1 = renderer.xr.getControllerGrip(0);
        controllerGrip1.add(controllerModelFactory.createControllerModel(controllerGrip1));
        hands.add(controllerGrip1);

        hand1 = renderer.xr.getHand(0);
        hand1.add(handModelFactory.createHandModel(hand1, 'mesh'));
        const handPointer1 = new OculusHandPointerModel( hand1, controller1 );
        handPointer1.name = 'handPointer1'
        hand1.add( handPointer1 );
        hands.add(hand1);

        // Hand 2
        controllerGrip2 = renderer.xr.getControllerGrip(1);
        controllerGrip2.add(controllerModelFactory.createControllerModel(controllerGrip2));
        hands.add(controllerGrip2);

        hand2 = renderer.xr.getHand(1);
        hand2.add(handModelFactory.createHandModel(hand2, 'mesh'));
        const handPointer2 = new OculusHandPointerModel( hand2, controller2 );
        handPointer2.name = 'handPointer2'
        hand2.add( handPointer2 );
        hands.add(hand2);
        console.log(handPointer1)
        console.log(handPointer2)

        return hands
    }
}
// Hand-Interaction class definitions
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
                    // Send the color change event to the WebSocket server
                    //ws.send(JSON.stringify({ type: "color_change", color: object.name ));
                    ws.send(object.name +' Ball grabbed' )
                    break;
                case 'to-be-detached':
                    draggable.originalParent.attach( object );
                    draggable.state = 'detached';
                    break;
                default:
                    object.scale.set( 1, 1, 1 );
                    object.material.color.set(colors.find(color =>
                        color.name === object.name).color);
            }

        } );

    }

}

DraggableSystem.queries = {
    draggable: {
        components: [ Draggable ]
    }
};



class Intersectable extends TagComponent { }

class HandRaySystem extends System {

    init( attributes ) {

        this.handPointers = attributes.handPointers;
        this.pinchStartTime = null;
        this.lastPressTime = null;
        this.shortPressInterval = 200;
        this.doublePressInterval = 400;
        this.activeHand = null;
        this.audioManager = new AudioManager();
        console.log('handray init log:', this.handPointers)

    }

    execute( delta, time ) {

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

                if ( intersectingEntity.hasComponent( Draggable ) ) {

                    const draggable = intersectingEntity.getMutableComponent( Draggable );
                    const object = intersectingEntity.getComponent( Object3D ).object;
                    object.material.color.set('#EE0A0A');
                    if ( hp.isPinched() ) {
                        if ( this.activeHand == null || this.activeHand === hp ) {
                            this.activeHand = hp;
                        }
                        // Start timer
                        if ( this.pinchStartTime == null ) {
                            this.pinchStartTime = Date.now();
                        }

                        if ( ! hp.isAttached() && draggable.state !== 'attached' ) {

                            draggable.state = 'to-be-attached';
                            draggable.attachedPointer = hp;
                            hp.setAttached( true );

                        }


                    } else {
                        if(this.activeHand === hp){
                            // reset timer
                            if ( this.pinchStartTime != null && Date.now() - this.pinchStartTime < this.shortPressInterval ) {
                                let currentTime = Date.now();
                                if ( this.lastPressTime != null && currentTime - this.lastPressTime < this.doublePressInterval ) {
                                    //double press
                                    this.audioManager.cycleSource(object);
                                    this.audioManager.playAudio(object);
                                    this.lastPressTime = null;
                                } else {
                                    //single press
                                    this.audioManager.playPauseAudio(object);
                                }
                                this.lastPressTime = currentTime;
                            }
                        }
                        this.pinchStartTime = null;

                        if ( hp.isAttached() && draggable.state === 'attached' ) {
                            draggable.state = 'to-be-detached';
                            draggable.attachedPointer = null;
                            hp.setAttached( false );

                        }

                        this.activeHand = null;

                    }

                }

            } else {

                hp.setCursor( 1.5 );

                // ensure that the object is detached when not intersecting
                this.queries.intersectable.results.forEach( entity => {

                    const draggable = entity.getMutableComponent( Draggable );
                    if ( hp.isAttached() && draggable.state === 'attached' ) {

                        draggable.state = 'to-be-detached';
                        draggable.attachedPointer = null;
                        hp.setAttached( false );

                    }

                } );

            }

        } );

    }

}

HandRaySystem.queries = {
    intersectable: {
        components: [ Intersectable ]
    }
};




