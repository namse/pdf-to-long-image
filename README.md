# PDF to Long Image

PDF 파일을 세로로 긴 이미지로 변환하고 WebP 형식으로 압축하는 Node.js 프로젝트입니다.

## 기능

- PDF의 모든 페이지를 이미지로 변환
- 페이지들을 세로로 이어 붙여 하나의 긴 이미지 생성
- WebP 형식으로 압축하여 파일 크기 최적화

## 설치

```bash
npm install
```

## 사용법

### 명령어로 실행
```bash
node index.js <PDF파일경로> [출력파일경로]
```

### 예시
```bash
# 기본 출력 파일명으로 저장 (document_long.webp)
node index.js document.pdf

# 사용자 지정 출력 파일명으로 저장
node index.js document.pdf my_output.webp
```

### 모듈로 사용
```javascript
const { pdfToLongImage } = require('./index.js');

async function convert() {
    try {
        const outputPath = await pdfToLongImage('document.pdf', 'output.webp');
        console.log('변환 완료:', outputPath);
    } catch (error) {
        console.error('변환 실패:', error);
    }
}

convert();
```

## 요구사항

- Node.js 14 이상
- GraphicsMagick 또는 ImageMagick (pdf2pic 라이브러리가 의존)

### macOS에서 GraphicsMagick 설치
```bash
brew install graphicsmagick
```

### Ubuntu/Debian에서 GraphicsMagick 설치
```bash
sudo apt-get install graphicsmagick
```

## 옵션

현재 설정된 기본값:
- 해상도: 200 DPI
- 이미지 너비: 800px
- 페이지 높이: 1200px
- WebP 품질: 80%

필요에 따라 `index.js` 파일에서 설정을 변경할 수 있습니다.