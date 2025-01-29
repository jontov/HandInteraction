import * as THREE from 'three';

export class ObjectManager {

    createSphere(colorData, position) {
        let sphereMat = new THREE.MeshPhongMaterial({color: colorData.color});
        let sphere = new THREE.Mesh(
            new THREE.SphereGeometry(0.2, 32, 16),
            sphereMat);
        sphere.castShadow = true;
        sphere.name = colorData.name;
        sphere.position.set(position.x,position.y,position.z);

        // point light to make sphere emit light
        const pointLight = new THREE.PointLight("#F7EACC", 9);
        pointLight.position.set(0, 2, 0);
        sphere.add(pointLight);

        return sphere
    }

    createRoom() {
        let box = new THREE.Mesh(
            new THREE.BoxGeometry(7,4.5,8), // 1 equals one meter
            new THREE.MeshPhongMaterial({ color: "#232323", side: THREE.BackSide }),
        );
        box.receiveShadow = true;
        box.position.set(0,2,0);

        let whiteWall = new THREE.Mesh(
            new THREE.PlaneGeometry(6,4.5),
            new THREE.MeshBasicMaterial({color: "#afafaf"}),
        );
        whiteWall.position.set(1,2,-3.99);

        let greyWall = new THREE.Mesh(
            new THREE.PlaneGeometry(8,4.5),
            new THREE.MeshBasicMaterial({color: "#646464"}),
        );
        greyWall.rotateY(Math.PI / 180 * 90);
        greyWall.position.set(-3.49,2,0);

        const ambiLight = new THREE.AmbientLight("#FAFBE3", 2);
        // directional light to imitate a light bulb at the ceiling
        const dirLight = new THREE.DirectionalLight("#F8F9F3", 6);
        dirLight.position.set(-2, 7, 3);
        dirLight.target.position.set(0,2,0);
        dirLight.castShadow = true;

        const room = new THREE.Group();
        room.add(box);
        room.add(whiteWall);
        room.add(greyWall);
        room.add(ambiLight);
        room.add(dirLight);

        return room
    }
}