// What Eyado sees: one picture from the camera or from the shared screen, taken only when Eyad asks.
const WIDEST = 1280;

export function pictureOf(source, width, height, mirror = false) {
  const size = Math.min(1, WIDEST / Math.max(width, height)),
    canvas = Object.assign(document.createElement("canvas"), {
      width: Math.round(width * size),
      height: Math.round(height * size),
    }),
    ctx = canvas.getContext("2d");
  if (mirror) {
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.85);
}

export function setupEyes({ camera, onShare }) {
  const screen = Object.assign(document.createElement("video"), { muted: true, playsInline: true });
  let shared = null;

  function unshare() {
    shared?.getTracks().forEach((track) => track.stop());
    shared = screen.srcObject = null;
    onShare(false);
  }

  return {
    sharing: () => Boolean(shared),
    unshare,
    // Chrome asks which window or screen to share, and needs a click for it.
    async share() {
      shared = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 5 }, audio: false });
      shared.getVideoTracks()[0].addEventListener("ended", unshare);
      screen.srcObject = shared;
      await screen.play();
      onShare(true);
    },
    async screenPicture() {
      if (!shared) throw new Error("Press Screen and choose the screen first, then ask me");
      if (!screen.videoWidth)
        await new Promise((done) => {
          screen.addEventListener("loadeddata", done, { once: true });
        });
      return pictureOf(screen, screen.videoWidth, screen.videoHeight);
    },
    cameraPicture() {
      if (camera.readyState < 2 || !camera.videoWidth)
        throw new Error("The camera is off, so I cannot see. Press Camera below and start it");
      return pictureOf(camera, camera.videoWidth, camera.videoHeight);
    },
    async filePicture(file) {
      const image = await createImageBitmap(file);
      return pictureOf(image, image.width, image.height);
    },
  };
}
