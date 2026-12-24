const title = document.getElementById("title");
const file = document.getElementById("file"); // file uploader
const audio = document.getElementById("audio"); // play audio through here
const canvas = document.getElementById("canvas"); // visualize here
const ctx = canvas.getContext("2d"); // allows drawing on canvas

let audioCtx;
let analyzer;
let data;

let layers = [];
let lastLayerTime = 0;
const colors = ["#fd00ff", "#f163f2", "#f381f4", "#feb0ff", "#db7ef2", "#c638e9", "#e12cfc"];
let colorIndex = 0;

const speed = 0.10;
const interval = 40;


file.onchange = () => {
    if (!file.files.length) return;

    audio.src = URL.createObjectURL(file.files[0]); // turns audio into usable data
};


audio.onplay = () => {
    if (!audioCtx) {
        audioCtx = new AudioContext();

        const source = audioCtx.createMediaElementSource(audio);
        analyzer = audioCtx.createAnalyser();

        source.connect(analyzer);
        analyzer.connect(audioCtx.destination);

        analyzer.fftSize = 256;
        analyzer.smoothingTimeConstant = 0.6;

        data = new Uint8Array(analyzer.frequencyBinCount);

        draw();
    }

    audioCtx.resume();
};

function draw() {
    analyzer.getByteFrequencyData(data);

    const now = performance.now();

    const tree = document.getElementById("tree");
    const scale = 1 + ((data[0] + data[20] + data[40] + data[60] + data[80] + data[100] + data[120]) / (255 * 7));

    tree.style.transform = `scaleX(${scale})`;

    if (!audio.paused && now - lastLayerTime >= interval) {
        layers.push({
            time: now,
            color: colors[colorIndex],
            frequencies: new Uint8Array(data)
        });

        colorIndex = (colorIndex + 1) % colors.length;

        lastLayerTime = now;
    }


    while (layers.length > 1 && (now - layers[1].time) * speed > canvas.height) {
        layers.shift();
    }

    ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);

    
    for (const layer of layers) {
        const distance = (now - layer.time) * speed;

        ctx.beginPath();
        ctx.moveTo(0, canvas.height);

        for (let i = 0; i < layer.frequencies.length; i++) {
            const x = i / (layer.frequencies.length - 1) * canvas.width;
            const height = layer.frequencies[i] / 255 * 150;

            const y = canvas.height - distance - height;

            ctx.lineTo(x, y);
        }

        ctx.lineTo(canvas.width, canvas.height);
        ctx.closePath();

        ctx.fillStyle = layer.color;
        ctx.fill();
    }

    requestAnimationFrame(draw);
}
