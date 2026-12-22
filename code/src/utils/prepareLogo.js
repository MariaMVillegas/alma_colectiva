const MAX_LOGO_SIDE = 768

export async function prepareLogo(file) {
  const source = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = source
    await image.decode()
    const { naturalWidth: width, naturalHeight: height } = image
    if (!width || !height) throw new Error("Image has no dimensions")

    const scale = Math.min(1, MAX_LOGO_SIDE / Math.max(width, height))
    const canvas = document.createElement("canvas")
    canvas.width = Math.max(1, Math.round(width * scale))
    canvas.height = Math.max(1, Math.round(height * scale))
    const context = canvas.getContext("2d")
    if (!context) throw new Error("Canvas is unavailable")
    context.imageSmoothingQuality = "high"
    context.drawImage(image, 0, 0, canvas.width, canvas.height)

    // WebP preserves transparency. Browsers without its encoder return PNG.
    const logo = canvas.toDataURL("image/webp", 0.9)
    if (logo === "data:,") throw new Error("Image export failed")
    return logo
  } finally {
    URL.revokeObjectURL(source)
  }
}
