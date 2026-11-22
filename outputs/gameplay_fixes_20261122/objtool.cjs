const fs = require('fs');

function readCString(buf, pos) {
  const z = buf.indexOf(0, pos);
  if (z < 0) throw new Error('unterminated string');
  return { value: buf.toString('latin1', pos, z), next: z + 1 };
}

function parse(buf, levelBytes) {
  let pos = 0;
  const i32 = () => { const v = buf.readInt32LE(pos); pos += 4; return v; };
  const version = i32();
  const model = { version, original: [], custom: [], levelBytes };
  for (const key of ['original', 'custom']) {
    const count = i32();
    const arr = [];
    for (let i = 0; i < count; i++) {
      const oldId = buf.toString('latin1', pos, pos + 4); pos += 4;
      const newId = buf.toString('latin1', pos, pos + 4); pos += 4;
      const mc = i32();
      const mods = [];
      for (let j = 0; j < mc; j++) {
        const id = buf.toString('latin1', pos, pos + 4); pos += 4;
        const type = i32();
        let level = 0;
        let levelRaw = null;
        if (levelBytes > 0) {
          levelRaw = buf.subarray(pos, pos + levelBytes);
          level = buf.readInt32LE(pos);
          pos += levelBytes;
        }
        let value;
        if (type === 0) { value = buf.readInt32LE(pos); pos += 4; }
        else if (type === 1 || type === 2) { value = buf.readFloatLE(pos); pos += 4; }
        else if (type === 3) { const s = readCString(buf, pos); value = s.value; pos = s.next; }
        else throw new Error(`bad type ${type} at ${pos}`);
        const end = i32();
        if (end !== 0) throw new Error(`bad end token ${end} at ${pos}`);
        mods.push({ id, type, level, levelRaw, value });
      }
      arr.push({ oldId, newId, mods });
    }
    model[key] = arr;
  }
  if (pos !== buf.length) throw new Error(`trailing bytes: pos=${pos} len=${buf.length}`);
  return model;
}

function writeCString(s) {
  return Buffer.concat([Buffer.from(s, 'latin1'), Buffer.from([0])]);
}

function serialize(model) {
  const parts = [];
  const i32 = v => { const b = Buffer.alloc(4); b.writeInt32LE(v); return b; };
  const f32 = v => { const b = Buffer.alloc(4); b.writeFloatLE(v); return b; };
  parts.push(i32(model.version));
  for (const key of ['original', 'custom']) {
    const arr = model[key];
    parts.push(i32(arr.length));
    for (const o of arr) {
      parts.push(Buffer.from(o.oldId, 'latin1'), Buffer.from(o.newId, 'latin1'), i32(o.mods.length));
      for (const m of o.mods) {
        parts.push(Buffer.from(m.id, 'latin1'), i32(m.type));
        if (model.levelBytes > 0) {
          if (m.levelRaw) parts.push(m.levelRaw);
          else {
            const b = Buffer.alloc(model.levelBytes);
            b.writeInt32LE(m.level);
            parts.push(b);
          }
        }
        if (m.type === 0) parts.push(i32(m.value));
        else if (m.type === 1 || m.type === 2) parts.push(f32(m.value));
        else if (m.type === 3) parts.push(writeCString(m.value));
        else throw new Error('bad type');
        parts.push(i32(0));
      }
    }
  }
  return Buffer.concat(parts);
}

function load(path, levelBytes) {
  const buf = fs.readFileSync(path);
  const candidates = levelBytes === undefined ? [0, 8, 4] : [levelBytes];
  let lastErr;
  for (const lb of candidates) {
    try {
      const model = parse(buf, lb);
      const out = serialize(model);
      return { model, levelBytes: lb, exact: out.equals(buf), buf, out };
    } catch (e) { lastErr = e; }
  }
  throw lastErr;
}

module.exports = { parse, serialize, load };

if (require.main === module) {
  const [cmd, file, lb] = process.argv.slice(2);
  const hint = lb === undefined ? undefined : Number(lb);
  const r = load(file, hint);
  if (cmd === 'verify') {
    console.log(`${file}: version=${r.model.version} original=${r.model.original.length} custom=${r.model.custom.length} levelBytes=${r.levelBytes} byteExact=${r.exact}`);
  }
}
