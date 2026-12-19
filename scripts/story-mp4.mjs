// Puts encoded H.264 pictures and AAC sound into an MP4 file (for scripts/story-film.mjs).

const u16 = (...n) => {
  const b = Buffer.alloc(n.length * 2);
  n.forEach((v, i) => b.writeUInt16BE(v, i * 2));
  return b;
};
const u32 = (...n) => {
  const b = Buffer.alloc(n.length * 4);
  n.forEach((v, i) => b.writeUInt32BE(v >>> 0, i * 4));
  return b;
};
const box = (type, ...parts) => {
  const body = Buffer.concat(parts);
  return Buffer.concat([u32(body.length + 8), Buffer.from(type, "latin1"), body]);
};
const MATRIX = u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000);
/** Equal neighbours are counted together: [count, value], ... */
const runs = (list) => {
  const out = [];
  for (const v of list) {
    if (out.length && out.at(-1)[1] === v) out.at(-1)[0]++;
    else out.push([1, v]);
  }
  return out;
};

/** An MPEG-4 descriptor with a one byte length. */
const part = (tag, ...parts) => {
  const body = Buffer.concat(parts);
  return Buffer.concat([Buffer.from([tag, body.length]), body]);
};

/**
 * video: { width, height, fps, config (avcC), packets: [{ data, key }] }, every picture as long as the next;
 * audio: { rate, channels, config (AudioSpecificConfig), packets: [{ data }] }, 1024 samples each.
 */
export function mp4(video, audio) {
  const tracks = [
    { ...video, scale: video.fps * 512, step: 512, perChunk: video.fps },
    { ...audio, scale: audio.rate, step: 1024, perChunk: Math.round(audio.rate / 1024) },
  ];
  // a second of pictures, a second of sound, and so on
  for (const t of tracks) {
    t.chunks = [];
    for (let i = 0; i < t.packets.length; i += t.perChunk) t.chunks.push(t.packets.slice(i, i + t.perChunk));
  }
  const order = [];
  for (let i = 0; i < Math.max(...tracks.map((t) => t.chunks.length)); i++) for (const t of tracks) if (t.chunks[i]) order.push([t, i]);

  const build = (base) => {
    let at = base;
    for (const t of tracks) t.offsets = [];
    for (const [t, i] of order) {
      t.offsets[i] = at;
      for (const p of t.chunks[i]) at += p.data.length;
    }
    const seconds = Math.max(...tracks.map((t) => (t.packets.length * t.step) / t.scale));
    const traks = tracks.map((t, n) => {
      const isVideo = n === 0;
      const long = t.packets.length * t.step;
      const entry = isVideo
        ? box("avc1", Buffer.alloc(6), u16(1), Buffer.alloc(16), u16(t.width, t.height), u32(0x480000, 0x480000, 0), u16(1), Buffer.alloc(32), u16(24, 0xffff), box("avcC", t.config), box("colr", Buffer.from("nclx"), u16(1, 1, 1), Buffer.from([0])))
        : box("mp4a", Buffer.alloc(6), u16(1), Buffer.alloc(8), u16(t.channels, 16, 0, 0), u32(t.rate * 65536), box("esds", u32(0), part(3, u16(1), Buffer.from([0]), part(4, Buffer.from([0x40, 0x15, 0, 0, 0]), u32(192_000, 160_000), part(5, t.config)), part(6, Buffer.from([2])))));
      const perChunk = t.chunks.map((c) => c.length);
      const stsc = perChunk.map((v, i) => [i + 1, v]).filter(([, v], i) => i === 0 || v !== perChunk[i - 1]);
      const keys = t.packets.flatMap((p, i) => (p.key ? [i + 1] : []));
      const stbl = box(
        "stbl",
        box("stsd", u32(0, 1), entry),
        box("stts", u32(0), ...((r) => [u32(r.length), ...r.map((v) => u32(...v))])(runs(t.packets.map(() => t.step)))),
        ...(isVideo ? [box("stss", u32(0, keys.length, ...keys))] : []),
        box("stsc", u32(0, stsc.length), ...stsc.map(([first, v]) => u32(first, v, 1))),
        box("stsz", u32(0, 0, t.packets.length), ...t.packets.map((p) => u32(p.data.length))),
        box("stco", u32(0, t.offsets.length), ...t.offsets.map((v) => u32(v))),
      );
      return box(
        "trak",
        box("tkhd", u32(3, 0, 0, n + 1, 0, Math.round((long / t.scale) * 1000), 0, 0), u16(0, 0, isVideo ? 0 : 0x100, 0), MATRIX, u32(isVideo ? t.width * 65536 : 0, isVideo ? t.height * 65536 : 0)),
        box(
          "mdia",
          box("mdhd", u32(0, 0, 0, t.scale, long), u16(0x55c4, 0)),
          box("hdlr", u32(0, 0), Buffer.from(isVideo ? "vide" : "soun"), Buffer.alloc(12), Buffer.from("story\0")),
          box("minf", isVideo ? box("vmhd", u32(1), Buffer.alloc(8)) : box("smhd", u32(0, 0)), box("dinf", box("dref", u32(0, 1), box("url ", u32(1)))), stbl),
        ),
      );
    });
    return Buffer.concat([
      box("ftyp", Buffer.from("isom"), u32(512), Buffer.from("isomiso2avc1mp41")),
      box("moov", box("mvhd", u32(0, 0, 0, 1000, Math.round(seconds * 1000), 0x10000), u16(0x100, 0), Buffer.alloc(8), MATRIX, Buffer.alloc(24), u32(3)), ...traks),
    ]);
  };
  // the index stands first, so its own length moves the offsets in it
  const head = build(build(0).length + 8);
  const body = order.flatMap(([t, i]) => t.chunks[i].map((p) => p.data));
  return Buffer.concat([head, u32(body.reduce((s, d) => s + d.length, 8)), Buffer.from("mdat"), ...body]);
}
