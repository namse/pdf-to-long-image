const pdf2pic = require('pdf2pic');
const sharp = require('sharp');
const fs = require('fs').promises;
const path = require('path');

async function pdfToLongImage(pdfPath, outputPath = null, pageRange = null) {
    try {
        const baseName = path.basename(pdfPath, '.pdf');
        const outputDir = outputPath ? path.dirname(outputPath) : path.dirname(pdfPath);

        console.log('PDF를 이미지로 변환 중...');

        await fs.mkdir('./temp', { recursive: true });

        const convert = pdf2pic.fromPath(pdfPath, {
            density: 200,
            saveFilename: "page",
            savePath: "./temp",
            format: "png",
            width: 1600,
            height: 1200
        });

        let result;
        if (pageRange) {
            const [start, end] = parsePageRange(pageRange);
            console.log(`페이지 ${start}-${end} 범위를 변환 중...`);

            result = [];
            for (let i = start; i <= end; i++) {
                const pageResult = await convert(i);
                result.push(pageResult);
            }
        } else {
            result = await convert.bulk(-1);
        }

        console.log(`${result.length}개의 페이지를 변환했습니다.`);

        const imageBuffers = [];
        let maxWidth = 0;

        for (let i = 0; i < result.length; i++) {
            const imagePath = result[i].path;
            const imageBuffer = await fs.readFile(imagePath);
            const metadata = await sharp(imageBuffer).metadata();

            imageBuffers.push(imageBuffer);
            maxWidth = Math.max(maxWidth, metadata.width);
        }

        console.log('이미지들을 65,535픽셀 단위로 나누어 저장 중...');

        const maxHeight = 65535;
        let partNumber = 1;
        let currentHeight = 0;
        let currentImages = [];

        for (let i = 0; i < imageBuffers.length; i++) {
            const buffer = imageBuffers[i];
            const metadata = await sharp(buffer).metadata();

            if (currentHeight + metadata.height > maxHeight && currentImages.length > 0) {
                await createImagePart(currentImages, maxWidth, currentHeight, outputDir, baseName, partNumber);
                partNumber++;
                currentImages = [];
                currentHeight = 0;
            }

            currentImages.push({
                buffer: buffer,
                height: metadata.height,
                top: currentHeight
            });
            currentHeight += metadata.height;
        }

        if (currentImages.length > 0) {
            await createImagePart(currentImages, maxWidth, currentHeight, outputDir, baseName, partNumber);
        }

        await fs.rm('./temp', { recursive: true, force: true });

        console.log(`완료! ${partNumber}개의 JPG 파일이 생성되었습니다.`);
        return `${baseName}_part_*.jpg`;

    } catch (error) {
        console.error('오류 발생:', error);
        await fs.rm('./temp', { recursive: true, force: true }).catch(() => {});
        throw error;
    }
}

async function createImagePart(images, width, height, outputDir, baseName, partNumber) {
    const compositeImages = images.map(img => ({
        input: img.buffer,
        top: img.top,
        left: 0
    }));

    const outputPath = path.join(outputDir, `${baseName}_part_${partNumber}.jpg`);

    await sharp({
        create: {
            width: width,
            height: height,
            channels: 3,
            background: { r: 255, g: 255, b: 255 }
        }
    })
    .composite(compositeImages)
    .jpeg({ quality: 80, mozjpeg: true })
    .toFile(outputPath);

    console.log(`Part ${partNumber} 저장 완료: ${outputPath} (${width}x${height})`);
}

function parsePageRange(rangeStr) {
    if (!rangeStr) return null;

    if (rangeStr.includes('-')) {
        const [start, end] = rangeStr.split('-').map(n => parseInt(n.trim()));
        return [start, end];
    } else {
        const page = parseInt(rangeStr);
        return [page, page];
    }
}

async function main() {
    const args = process.argv.slice(2);

    if (args.length === 0) {
        console.log('사용법: node index.js <PDF파일경로> [페이지범위]');
        console.log('예시: node index.js document.pdf');
        console.log('예시: node index.js document.pdf 1-10');
        console.log('예시: node index.js document.pdf 5');
        return;
    }

    const pdfPath = args[0];
    const pageRange = args[1];

    try {
        await fs.access(pdfPath);
    } catch {
        console.error('PDF 파일을 찾을 수 없습니다:', pdfPath);
        return;
    }

    await pdfToLongImage(pdfPath, null, pageRange);
}

module.exports = { pdfToLongImage };

if (require.main === module) {
    main();
}