// Turns a take into an MP3 away from the page, so nothing stutters. Uses lamejs (LGPL), unchanged.
importScripts("vendor/lamejs.js");
onmessage = ({ data: { id, left, right, rate } }) => {
  try {
    const encoder = new lamejs.Mp3Encoder(2, rate, 192);
    const parts = [];
    for (let at = 0; at < left.length; at += 1152) parts.push(encoder.encodeBuffer(left.subarray(at, at + 1152), right.subarray(at, at + 1152)));
    parts.push(encoder.flush());
    postMessage({ id, blob: new Blob(parts.filter((part) => part.length), { type: "audio/mpeg" }) });
  } catch (error) { postMessage({ id, problem: String(error) }); }
};
