(() => {
  const MAX_FILE_SIZE = 20 * 1024 * 1024;
  const fileInput = document.getElementById("file-input");
  const dropZone = document.getElementById("drop-zone");
  const browseButton = document.getElementById("browse-button");
  const thresholdInput = document.getElementById("threshold");
  const thresholdValue = document.getElementById("threshold-value");
  const binaryToggle = document.getElementById("binary-toggle");
  const downloadButton = document.getElementById("download-button");
  const resetButton = document.getElementById("reset-button");
  const imageMeta = document.getElementById("image-meta");
  const fileName = document.getElementById("file-name");
  const imageDimensions = document.getElementById("image-dimensions");
  const errorMessage = document.getElementById("error-message");
  const originalCanvas = document.getElementById("original-canvas");
  const resultCanvas = document.getElementById("result-canvas");
  const originalContext = originalCanvas.getContext("2d", { willReadFrequently: true });
  const resultContext = resultCanvas.getContext("2d");
  let grayscale = null;
  let imageWidth = 0;
  let imageHeight = 0;
  let currentFileName = "prewitt";
  let activeObjectUrl = null;

  function showError(message) {
    errorMessage.textContent = message;
    errorMessage.hidden = false;
  }

  function clearError() {
    errorMessage.textContent = "";
    errorMessage.hidden = true;
  }

  function setControlsEnabled(enabled) {
    thresholdInput.disabled = !enabled;
    binaryToggle.disabled = !enabled;
    downloadButton.disabled = !enabled;
    resetButton.disabled = !enabled;
  }

  function loadFile(file) {
    clearError();
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showError("File yang dipilih bukan gambar. Gunakan format JPG, PNG, WEBP, GIF, atau BMP.");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      showError("Ukuran gambar melebihi 20 MB. Pilih gambar yang lebih kecil.");
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      if (activeObjectUrl) URL.revokeObjectURL(activeObjectUrl);
      activeObjectUrl = objectUrl;
      try {
        imageWidth = image.naturalWidth;
        imageHeight = image.naturalHeight;
        originalCanvas.width = imageWidth;
        originalCanvas.height = imageHeight;
        resultCanvas.width = imageWidth;
        resultCanvas.height = imageHeight;
        originalContext.drawImage(image, 0, 0);

        const pixels = originalContext.getImageData(0, 0, imageWidth, imageHeight).data;
        grayscale = new Float32Array(imageWidth * imageHeight);
        for (let i = 0, pixel = 0; i < pixels.length; i += 4, pixel++) {
          grayscale[pixel] = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
        }

        currentFileName = file.name.replace(/\.[^.]+$/, "") || "prewitt";
        fileName.textContent = file.name;
        fileName.title = file.name;
        imageDimensions.textContent = `${imageWidth} × ${imageHeight} px`;
        imageMeta.hidden = false;
        originalCanvas.hidden = false;
        resultCanvas.hidden = false;
        originalCanvas.previousElementSibling.hidden = true;
        resultCanvas.previousElementSibling.hidden = true;
        setControlsEnabled(true);
        renderPrewitt();
      } catch (error) {
        URL.revokeObjectURL(objectUrl);
        showError("Gambar tidak dapat diproses. Coba gambar dengan ukuran atau format lain.");
        console.error("Gagal memproses gambar:", error);
      }
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      showError("Gambar tidak dapat dibuka. Pastikan file gambar tidak rusak.");
    };
    image.src = objectUrl;
  }

  function renderPrewitt() {
    if (!grayscale) return;
    const output = resultContext.createImageData(imageWidth, imageHeight);
    const threshold = Number(thresholdInput.value);
    const binary = binaryToggle.checked;

    for (let i = 3; i < output.data.length; i += 4) {
      output.data[i] = 255;
    }

    for (let y = 1; y < imageHeight - 1; y++) {
      for (let x = 1; x < imageWidth - 1; x++) {
        const topLeft = grayscale[(y - 1) * imageWidth + x - 1];
        const top = grayscale[(y - 1) * imageWidth + x];
        const topRight = grayscale[(y - 1) * imageWidth + x + 1];
        const left = grayscale[y * imageWidth + x - 1];
        const right = grayscale[y * imageWidth + x + 1];
        const bottomLeft = grayscale[(y + 1) * imageWidth + x - 1];
        const bottom = grayscale[(y + 1) * imageWidth + x];
        const bottomRight = grayscale[(y + 1) * imageWidth + x + 1];

        const gx = topRight + right + bottomRight - topLeft - left - bottomLeft;
        const gy = bottomLeft + bottom + bottomRight - topLeft - top - topRight;
        const magnitude = Math.min(255, Math.hypot(gx, gy) / 3);
        const value = magnitude < threshold ? 0 : (binary ? (magnitude > 0 ? 255 : 0) : Math.round(magnitude));
        const index = (y * imageWidth + x) * 4;
        output.data[index] = value;
        output.data[index + 1] = value;
        output.data[index + 2] = value;
        output.data[index + 3] = 255;
      }
    }
    resultContext.putImageData(output, 0, 0);
  }

  browseButton.addEventListener("click", (event) => {
    event.stopPropagation();
    fileInput.click();
  });
  dropZone.addEventListener("click", (event) => {
    if (event.target !== browseButton) fileInput.click();
  });
  dropZone.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      fileInput.click();
    }
  });
  fileInput.addEventListener("change", () => {
    loadFile(fileInput.files[0]);
    fileInput.value = "";
  });
  dropZone.addEventListener("dragover", (event) => {
    event.preventDefault();
    dropZone.classList.add("is-dragging");
  });
  dropZone.addEventListener("dragleave", (event) => {
    if (!dropZone.contains(event.relatedTarget)) dropZone.classList.remove("is-dragging");
  });
  dropZone.addEventListener("drop", (event) => {
    event.preventDefault();
    dropZone.classList.remove("is-dragging");
    loadFile(event.dataTransfer.files[0]);
  });
  thresholdInput.addEventListener("input", () => {
    thresholdValue.value = thresholdInput.value;
    thresholdValue.textContent = thresholdInput.value;
    renderPrewitt();
  });
  binaryToggle.addEventListener("change", renderPrewitt);
  downloadButton.addEventListener("click", () => {
    if (!grayscale) return;
    resultCanvas.toBlob((blob) => {
      if (!blob) {
        showError("Hasil gambar gagal disiapkan untuk diunduh. Silakan coba lagi.");
        return;
      }
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.href = url;
      link.download = `${currentFileName}-prewitt.png`;
      link.click();
      URL.revokeObjectURL(url);
    }, "image/png");
  });
  resetButton.addEventListener("click", () => {
    clearError();
    grayscale = null;
    imageWidth = 0;
    imageHeight = 0;
    if (activeObjectUrl) URL.revokeObjectURL(activeObjectUrl);
    activeObjectUrl = null;
    originalCanvas.width = originalCanvas.height = 0;
    resultCanvas.width = resultCanvas.height = 0;
    originalCanvas.hidden = true;
    resultCanvas.hidden = true;
    originalCanvas.previousElementSibling.hidden = false;
    resultCanvas.previousElementSibling.hidden = false;
    imageMeta.hidden = true;
    thresholdInput.value = "40";
    thresholdValue.value = "40";
    thresholdValue.textContent = "40";
    binaryToggle.checked = false;
    setControlsEnabled(false);
  });
})();
