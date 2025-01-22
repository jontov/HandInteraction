import * as THREE from 'three';

export class AudioManager {

    addAudioToMesh(mesh, src, listener, volume = 1, loop = true) {
        if (!(mesh instanceof THREE.Mesh)) return;
        if (mesh.userData.audio) return;

        const audio = new THREE.PositionalAudio(listener);
        audio.setVolume(volume);
        audio.setLoop(loop);
        mesh.add(audio);

        mesh.userData.audio = audio;
        mesh.userData.src = src;
        mesh.userData.analyser = new THREE.AudioAnalyser(audio, 32);

        this.changeSrc(mesh, src);
    }

    changeSrc(mesh, src) {
        this.validateAudioMesh(mesh);

        mesh.userData.src = src;
        const audioLoader = new THREE.AudioLoader();
        audioLoader.load(src, (buffer) => {
            if (mesh.userData.src !== src) return;
            if (mesh.userData.audio.isPlaying) mesh.userData.audio.stop();
            mesh.userData.audio.setBuffer(buffer);
            mesh.userData.audio.setRefDistance(1);
            mesh.userData.audio.play();
        });
    }

    validateAudioMesh(mesh){
        if (!(mesh instanceof THREE.Mesh) || !mesh.userData.audio) 
            throw new Error('Argument must be a THREE.Mesh with audio object attached');
    }

    getAnalyser(mesh) {
        this.validateAudioMesh(mesh);
        return mesh.userData.analyser;
    }

    setMeshVolume(mesh, volume) {
        this.validateAudioMesh(mesh);
        mesh.userData.audio.setVolume(volume);
    }

    getMeshVolume(mesh) {
        this.validateAudioMesh(mesh);
        return mesh.userData.audio.getVolume();
    }

    getAudioAnalyser(mesh) {
        this.validateAudioMesh(mesh);
        if (!mesh.userData.analyser) throw new Error('No analyser found for mesh');
        return mesh.userData.analyser;
    }

    stopAudio(mesh) {
        this.validateAudioMesh(mesh);
        mesh.userData.audio.stop();
    }

    playAudio(mesh) {
        this.validateAudioMesh(mesh);
        mesh.userData.audio.play();
    }

    pauseAudio(mesh) {
        this.validateAudioMesh(mesh);
        mesh.userData.audio.pause();
    }
}