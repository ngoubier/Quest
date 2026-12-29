// Lit une planche de matières hors du fil du jeu : décoder l'image et recopier ses points prend plus d'une image.
// Reçoit une adresse ; renvoie { data (RGBA), height }, ou { error }.
onmessage = async ({ data: url }) => {
  try {
    const img = await createImageBitmap(await (await fetch(url)).blob());
    const x = new OffscreenCanvas(img.width, img.height).getContext('2d', { willReadFrequently: true });
    x.drawImage(img, 0, 0);
    const { data } = x.getImageData(0, 0, img.width, img.height);
    postMessage({ data: data.buffer, height: img.height }, [data.buffer]);
  } catch (err) {
    postMessage({ error: String(err) });
  }
};
