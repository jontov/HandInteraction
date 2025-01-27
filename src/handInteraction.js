import * as THREE from 'three';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { XRControllerModelFactory } from 'three/addons/webxr/XRControllerModelFactory.js';
import { XRHandModelFactory } from 'three/addons/webxr/XRHandModelFactory.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { OculusHandPointerModel } from 'three/addons/webxr/OculusHandPointerModel.js';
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
                    object.material.color.set('#48AEA2');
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

                if ( intersectingEntity.hasComponent( Draggable ) ) {

                    const draggable = intersectingEntity.getMutableComponent( Draggable );
                    const object = intersectingEntity.getComponent( Object3D ).object;
                    object.material.color.set('#EE0A0A');
                    if ( hp.isPinched() ) {

                        if ( ! hp.isAttached() && draggable.state != 'attached' ) {

                            draggable.state = 'to-be-attached';
                            draggable.attachedPointer = hp;
                            hp.setAttached( true );

                        }

                    } else {

                        if ( hp.isAttached() && draggable.state == 'attached' ) {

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

