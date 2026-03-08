document.addEventListener('DOMContentLoaded', () => {
    const uploadArea = document.getElementById('uploadArea');
    const fileInput = document.getElementById('fileInput');
    const convertBtn = document.getElementById('convertBtn');
    const downloadBtn = document.getElementById('downloadBtn');
    const pixelSizeSlider = document.getElementById('pixelSize');

    const originalCanvas = document.getElementById('originalCanvas');
    const resultCanvas = document.getElementById('resultCanvas');
    const originalCtx = originalCanvas.getContext('2d');
    const resultCtx = resultCanvas.getContext('2d');
    const uploadAreaText = uploadArea.querySelector('p');

    let originalImage = null;
    let originalFileName = '';
    let isConverting = false;

    // --- 图片上传功能 ---

    uploadArea.addEventListener('click', () => {
        if (isConverting) return;
        fileInput.click();
    });

    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            handleFile(file);
        }
    });

    // --- 拖放上传 ---

    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        if (isConverting) return;
        uploadArea.classList.add('hover');
    });

    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('hover');
    });

    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        if (isConverting) return;
        uploadArea.classList.remove('hover');
        const file = e.dataTransfer.files[0];
        if (file) {
            handleFile(file);
        }
    });

    function handleFile(file) {
        // 客户端验证
        const allowedTypes = ['image/jpeg', 'image/png', 'image/bmp'];
        if (!allowedTypes.includes(file.type)) {
            alert('错误：不支持的文件类型！请上传 JPEG, PNG, 或 BMP 格式的图片。');
            return;
        }

        const maxSize = 5 * 1024 * 1024; // 5MB
        if (file.size > maxSize) {
            alert('错误：文件大小超过 5MB 限制！');
            return;
        }

        originalFileName = file.name;
        const reader = new FileReader();
        reader.onload = (e) => {
            originalImage = new Image();
            originalImage.onload = () => {
                // 图片预览
                displayImage(originalImage, originalCanvas, originalCtx);
                convertBtn.disabled = false;
                downloadBtn.disabled = true; // 重置下载按钮
                resultCtx.clearRect(0, 0, resultCanvas.width, resultCanvas.height); // 清空结果画布
                uploadAreaText.textContent = '可以上传新图片或转换当前图片';
            };
            originalImage.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }

    function displayImage(img, canvas, ctx) {
        // 调整 canvas 尺寸以匹配图片，同时考虑最大显示尺寸
        const maxWidth = 400;
        const scale = Math.min(1, maxWidth / img.width);
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    }

    // --- “我的世界”风格转换算法 ---

    const minecraftPalette = [
        [121, 85, 58],   // 泥土 Dirt
        [136, 136, 136], // 石头 Stone
        [167, 138, 89],  // 橡木木板 Oak Planks
        [102, 171, 45],  // 草方块顶部 Grass Block Top
        [221, 221, 221], // 白色羊毛 White Wool
        [53, 53, 53],    // 煤炭矿石 Coal Ore
        [35, 137, 198],  // 水 Water
        [255, 255, 0],   // 金块 Gold Block
        [98, 223, 216],  // 钻石块 Diamond Block
        [219, 123, 53],  // 熔岩 Lava
        [112, 112, 112], // 圆石 Cobblestone
        [249, 236, 78],  // 沙子 Sand
        [125, 125, 125], // 沙砾 Gravel
    ];

    // 预计算颜色以提高性能
    const paletteRGB = minecraftPalette.map(c => `rgb(${c[0]}, ${c[1]}, ${c[2]})`);

    function findClosestColorIndex(r, g, b, palette) {
        let minDistanceSq = Infinity;
        let closestIndex = 0;

        for (let i = 0; i < palette.length; i++) {
            const color = palette[i];
            const distanceSq = Math.pow(r - color[0], 2) + Math.pow(g - color[1], 2) + Math.pow(b - color[2], 2);
            if (distanceSq < minDistanceSq) {
                minDistanceSq = distanceSq;
                closestIndex = i;
            }
        }
        return closestIndex;
    }

    async function convertToMinecraft() {
        if (!originalImage || isConverting) return;

        isConverting = true;
        convertBtn.disabled = true;
        convertBtn.textContent = '转换中...';

        // 使用 setTimeout 允许 UI 更新
        await new Promise(resolve => setTimeout(resolve, 10));

        const pixelSize = parseInt(pixelSizeSlider.value, 10);
        
        const tempCanvas = document.createElement('canvas');
        const tempCtx = tempCanvas.getContext('2d');
        tempCanvas.width = originalImage.width;
        tempCanvas.height = originalImage.height;
        tempCtx.drawImage(originalImage, 0, 0);

        const imageData = tempCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);
        const data = imageData.data;

        resultCanvas.width = originalCanvas.width;
        resultCanvas.height = originalCanvas.height;
        const scaleX = resultCanvas.width / originalImage.width;
        const scaleY = resultCanvas.height / originalImage.height;

        resultCtx.clearRect(0, 0, resultCanvas.width, resultCanvas.height);

        for (let y = 0; y < originalImage.height; y += pixelSize) {
            for (let x = 0; x < originalImage.width; x += pixelSize) {
                const blockWidth = Math.min(pixelSize, originalImage.width - x);
                const blockHeight = Math.min(pixelSize, originalImage.height - y);
                
                let r = 0, g = 0, b = 0, count = 0;

                for (let j = 0; j < blockHeight; j++) {
                    for (let i = 0; i < blockWidth; i++) {
                        const index = ((y + j) * originalImage.width + (x + i)) * 4;
                        r += data[index];
                        g += data[index + 1];
                        b += data[index + 2];
                        count++;
                    }
                }

                const avgR = r / count;
                const avgG = g / count;
                const avgB = b / count;

                const closestColorIndex = findClosestColorIndex(avgR, avgG, avgB, minecraftPalette);
                resultCtx.fillStyle = paletteRGB[closestColorIndex];
                
                resultCtx.fillRect(x * scaleX, y * scaleY, blockWidth * scaleX, blockHeight * scaleY);
            }
        }

        downloadBtn.disabled = false;
        isConverting = false;
        convertBtn.disabled = false;
        convertBtn.textContent = '转换图片';
    }

    convertBtn.addEventListener('click', convertToMinecraft);

    // --- 图片下载功能 ---

    function downloadImage() {
        const link = document.createElement('a');
        const fileName = `minecraft_style_${originalFileName.split('.').slice(0, -1).join('.')}.png`;
        link.download = fileName;
        link.href = resultCanvas.toDataURL('image/png');
        link.click();
    }

    downloadBtn.addEventListener('click', downloadImage);
});
