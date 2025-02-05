import * as THREE from "three";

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
            let continuePlaying = false;
            if (mesh.userData.audio.isPlaying) {
                mesh.userData.audio.stop();
                continuePlaying = true;
            }
            mesh.userData.audio.setBuffer(buffer);
            mesh.userData.audio.setRefDistance(1);
            if (continuePlaying) mesh.userData.audio.play();
        });
    }

    validateAudioMesh(mesh){
        if (!(mesh instanceof THREE.Mesh) || !mesh.userData.audio) 
            throw new Error("Argument must be a THREE.Mesh with audio object attached");
    }

    async userSelectAudioSource(mesh) {
        try {
            const userDefined = confirm("Do you want to use a custom audio file?");

            if (userDefined) {
                const { src } = await this.selectUserDefinedFile();
                if (src) this.changeSrc(mesh, src);
            } else {
                const src = this.selectPreDefinedFile();
                if (src) this.changeSrc(mesh, src);
            }
        } catch (error) {
            console.error("Error while trying to select audio source: ", error);
        }
    }

    async selectUserDefinedFile() {
        let fileInput = document.createElement("input");
        fileInput.type = "file";
        fileInput.accept = "audio/*";
        fileInput.click();
        return new Promise((resolve, reject) => {
            fileInput.onchange = (e) => {
                const file = e.target.files[0];
                if (!file) return reject("No file selected");
                const src = URL.createObjectURL(file);
                resolve({ src, file });
            }
        });
    }

    selectPreDefinedFile() {
        const predefinedFiles = [
            { name: "Funky Loop", src: "/resources/sounds/funky-loop.wav" },
            { name: "Funky Guitar Loop", src: "/resources/sounds/funky-guitar-loop.wav" }]
        let selection = prompt("Select audio by typing the corresponding number:\n" + predefinedFiles.map((fileList, index) => `${index+1}. ${fileList.name}`).join("\n"));
        selection = parseInt(selection) -1;
        if (selection < 0 || selection >= predefinedFiles.length) {
            console.error("Invalid selection");
            return null;
        } else {
            return predefinedFiles[selection].src;
        }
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
        if (!mesh.userData.analyser) throw new Error("No analyser found for mesh");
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

    playPauseAudio(mesh) {
        this.validateAudioMesh(mesh);
        if (mesh.userData.audio.isPlaying) {
            this.pauseAudio(mesh);
        } else {
            this.playAudio(mesh);
        }
    }

    cycleSource(mesh) {
        this.validateAudioMesh(mesh);
        const sources = [
            "/resources/sounds/funky-loop.wav",
            "/resources/sounds/funky-guitar-loop.wav"
        ];
        const currentIndex = sources.indexOf(mesh.userData.src);
        const nextIndex = (currentIndex + 1) % sources.length;
        this.changeSrc(mesh, sources[nextIndex]);
    }

    scaleMeshWithFrequency(mesh) {
        this.validateAudioMesh(mesh);
        const analyser = this.getAnalyser(mesh);
        const average = analyser.getAverageFrequency();
        mesh.scale.set(1 + average / 100, 1 + average / 100, 1 + average / 100);
    }
}