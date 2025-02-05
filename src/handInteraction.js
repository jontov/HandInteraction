import * as THREE from 'three';
import { Component, System, TagComponent, Types, World } from 'three/addons/libs/ecsy.module.js';
import { OculusHandPointerModel } from 'three/addons/webxr/OculusHandPointerModel.js';
import { XRControllerModelFactory } from 'three/addons/webxr/XRControllerModelFactory.js';
import { XRHandModelFactory } from 'three/addons/webxr/XRHandModelFactory.js';

// WebSocket setup
const ws = new WebSocket( 'wss://192.168.0.198/ws' ); // has to be changed to right ip
ws.onopen = () => {
    ws.send(JSON.stringify({ type: "color_change", color: "white" }));
};

ws.onmessage = (event) => {
    console.log("Received from server:", event.data);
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
                    ws.send(object.name +' Ball grabbed at ' )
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
    init(attributes) {
        this.handPointers = attributes.handPointers;
        console.log('handray init log:', this.handPointers);
    }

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

                if (intersectingEntity && intersectingEntity.hasComponent(Draggable)) {
                    const draggable = intersectingEntity.getMutableComponent(Draggable);
                    const object = intersectingEntity.getComponent(Object3D).object;
                    object.material.emissive.set('#FF0000');
                    object.material.emissiveIntensity = 1.0;

                    if (hp.isPinched()) {
                        if (!hp.isAttached() && draggable.state !== 'attached') {
                            draggable.state = 'to-be-attached';
                            draggable.attachedPointer = hp;
                            hp.setAttached(true);

                            // send the position messages to Websocket
                            const pan = Math.min(Math.max((hp.position.x + 1) * 127.5, 0), 255);
                            const tilt = Math.min(Math.max((hp.position.y + 1) * 127.5, 0), 255);
                            ws.send(JSON.stringify({
                                type: "light_control",
                                pan: pan.toFixed(0),
                                tilt: tilt.toFixed(0)
                            }));
                        }
                    } else {
                        if (hp.isAttached() && draggable.state === 'attached') {
                            draggable.state = 'to-be-detached';
                            draggable.attachedPointer = null;
                            hp.setAttached(false);
                        }
                    }
                }
            } else {
                hp.setCursor(1.5);
            }
        });
    }
}


HandRaySystem.queries = {
    intersectable: {
        components: [ Intersectable ]
    }
};
