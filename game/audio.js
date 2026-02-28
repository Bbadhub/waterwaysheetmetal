// ============================================
// AUDIO SYSTEM (Procedural - iOS Safari Safe)
// ============================================

var audioCtx = null;
var audioReady = false;

function initAudio() {
    try {
        var AC = window.AudioContext || window.webkitAudioContext;
        audioCtx = new AC();
        if (audioCtx.state === 'suspended') {
            audioCtx.resume().then(function() {
                audioReady = true;
            });
        } else {
            audioReady = true;
        }
    } catch (e) {
        audioReady = false;
    }
}

function playSound(type) {
    if (!audioReady || !audioCtx) return;
    try {
        switch (type) {
            case 'pistol': noiseBurst(0.15, 0.05, 2000, 8000); break;
            case 'shotgun': noiseBurst(0.25, 0.1, 500, 6000); break;
            case 'ar': noiseBurst(0.1, 0.03, 3000, 10000); break;
            case 'grenade_throw': toneSweep(0.1, 0.2, 600, 300); break;
            case 'explosion': noiseBurst(0.4, 0.5, 60, 2000); break;
            case 'hit': toneBlip(0.08, 0.04, 800); break;
            case 'enemy_hit': toneBlip(0.06, 0.03, 600); break;
            case 'pickup': toneSweep(0.12, 0.15, 400, 900); break;
            case 'scared': toneSweep(0.15, 0.2, 500, 200); break;
            case 'boss_roar': noiseBurst(0.3, 0.4, 40, 400); break;
            case 'medallion': playMedallion(); break;
            case 'death': toneSweep(0.2, 0.5, 600, 100); break;
            case 'victory': playVictory(); break;
            case 'zombie_die': noiseBurst(0.12, 0.15, 100, 1000); break;
        }
    } catch (e) {}
}

function noiseBurst(vol, dur, lowFreq, highFreq) {
    var now = audioCtx.currentTime;
    var bufSize = Math.max(1, Math.floor(audioCtx.sampleRate * dur));
    var buf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
    }
    var src = audioCtx.createBufferSource();
    src.buffer = buf;
    var filt = audioCtx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = (lowFreq + highFreq) / 2;
    filt.Q.value = 0.5;
    var gain = audioCtx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filt);
    filt.connect(gain);
    gain.connect(audioCtx.destination);
    src.start(now);
    src.stop(now + dur + 0.05);
}

function toneBlip(vol, dur, freq) {
    var now = audioCtx.currentTime;
    var osc = audioCtx.createOscillator();
    osc.frequency.value = freq;
    osc.type = 'square';
    var gain = audioCtx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.01);
}

function toneSweep(vol, dur, startFreq, endFreq) {
    var now = audioCtx.currentTime;
    var osc = audioCtx.createOscillator();
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(endFreq, 1), now + dur);
    osc.type = 'sine';
    var gain = audioCtx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.01);
}

function playMedallion() {
    var notes = [523.25, 659.25, 783.99, 1046.50]; // C5 E5 G5 C6
    for (var i = 0; i < notes.length; i++) {
        (function(idx) {
            setTimeout(function() {
                if (!audioCtx) return;
                var now = audioCtx.currentTime;
                var osc = audioCtx.createOscillator();
                osc.frequency.value = notes[idx];
                osc.type = 'sine';
                var gain = audioCtx.createGain();
                gain.gain.setValueAtTime(0.15, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                osc.start(now);
                osc.stop(now + 0.5);
            }, idx * 150);
        })(i);
    }
}

function playVictory() {
    var notes = [392, 440, 494, 523, 587, 659, 784]; // G4-G5 scale
    for (var i = 0; i < notes.length; i++) {
        (function(idx) {
            setTimeout(function() {
                if (!audioCtx) return;
                var now = audioCtx.currentTime;
                var osc = audioCtx.createOscillator();
                osc.frequency.value = notes[idx];
                osc.type = 'triangle';
                var gain = audioCtx.createGain();
                gain.gain.setValueAtTime(0.12, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                osc.start(now);
                osc.stop(now + 0.4);
            }, idx * 120);
        })(i);
    }
}
