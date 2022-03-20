// eslint-disable-next-line import/no-unresolved
import toneFile from "../assets/telephone.mp3";
import dialToneWav from "../src/call/assets/dial-tone.wav";
import dialToneMp3 from "../src/call/assets/dial-tone.mp3";

let tone: HTMLAudioElement;
let dialTone: HTMLAudioElement;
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
    if (!dialTone) {
        dialTone = new Audio(dialToneMp3);
        dialTone.src = dialToneWav;
        dialTone.loop = true;
    }
    dialTone.play();
};

export const stopDialTone = () => {
    if (!dialTone) {
        return;
    }
    if (dialTone.paused) {
        return;
    }
    dialTone.pause();
    dialTone.currentTime = 0;
};
