// eslint-disable-next-line import/no-unresolved
import toneFile from "../assets/telephone.mp3";
import dialToneWav from "../assets/dial-tone.wav";
import dialToneMp3 from "../assets/dial-tone.mp3";

let tone: HTMLAudioElement;
export const play = () => {
    if (!tone) {
        tone = new Audio(toneFile);
        tone.loop = true;
    }
    tone.play();
};

export const stop = () => {
    if (!tone) {
        return;
    }
    if (tone.paused) {
        return;
    }
    tone.pause();
    tone.currentTime = 0;
};

export const playDialTone = () => {
    
}

export const stopDialTone = () => {
    
}