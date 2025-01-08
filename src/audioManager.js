import * as THREE from 'three';

export class AudioMesh extends THREE.Mesh{
    constructor(geometry, material) {
        super(geometry, material);
        this.audio = null;
        this.src = null;
        this.analyser = null;
    }

    addAudio(src, listener, volume = 1, loop = true) {
        this.audio = new THREE.PositionalAudio(listener);
        this.audio.setVolume(volume);
        this.audio.setLoop(loop);
        this.add(this.audio);
        this.src = src;
        this.changeSrc(src);
        this.analyser = new THREE.AudioAnalyser(this.audio, 32);
    }

    getAnalyser() {
        return this.analyser;
    }

    changeSrc(src) {
        if (!this.audio) return;
        this.src = src;
        const audioLoader = new THREE.AudioLoader();
        audioLoader.load(src, (buffer) => {
            if (this.src !== src) return;
            if (this.audio.isPlaying) this.audio.stop();
            this.audio.setBuffer(buffer);
            this.audio.setRefDistance(1);
            this.audio.play();
        });
    }
}