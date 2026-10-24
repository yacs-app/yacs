import toneFile from "../assets/telephone.mp3";
import dialToneWav from "../call/assets/dial-tone.wav";
import dialToneMp3 from "../call/assets/dial-tone.mp3";

let tone: HTMLAudioElement;
let dialTone: HTMLAudioElement;
export function play() {
  if (!tone) {
    tone = new Audio(toneFile);
    tone.loop = true;
  }
  tone.play();
}

export function stop() {
  if (!tone) {
    return;
  }
  if (tone.paused) {
    return;
  }
  tone.pause();
  tone.currentTime = 0;
}

export function playDialTone() {
  if (!dialTone) {
    dialTone = new Audio(dialToneMp3);
    dialTone.src = dialToneWav;
    dialTone.loop = true;
  }
  dialTone.play();
}

export function stopDialTone() {
  if (!dialTone) {
    return;
  }
  if (dialTone.paused) {
    return;
  }
  dialTone.pause();
  dialTone.currentTime = 0;
}
