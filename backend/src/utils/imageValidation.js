const MAX_IMAGE_DIMENSION = 10000;
const MAX_IMAGE_PIXELS = 40_000_000;

function isWithinDimensionLimits(width, height) {
  return (
    Number.isInteger(width) &&
    Number.isInteger(height) &&
    width > 0 &&
    height > 0 &&
    width <= MAX_IMAGE_DIMENSION &&
    height <= MAX_IMAGE_DIMENSION &&
    width * height <= MAX_IMAGE_PIXELS
  );
}

/**
 * Performs structural integrity validation on image buffers beyond initial magic bytes
 * so truncated, corrupted, or decompression-bomb PNG, JPEG, and WebP files are rejected before upload.
 */
export function isValidImageStructure(buffer, mime) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return false;
  }

  switch (mime) {
    case 'image/png':
      return isValidPng(buffer);
    case 'image/jpeg':
      return isValidJpeg(buffer);
    case 'image/webp':
      return isValidWebp(buffer);
    default:
      return false;
  }
}

function isValidPng(buf) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (buf.length < 33 || !buf.subarray(0, 8).equals(sig)) {
    return false;
  }

  let offset = 8;
  let sawIhdr = false;
  let sawIend = false;

  while (offset + 12 <= buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString('ascii');
    const chunkEnd = offset + 12 + length;

    if (chunkEnd > buf.length) {
      return false; // Truncated chunk
    }

    if (type === 'IHDR') {
      if (length !== 13) return false;
      const width = buf.readUInt32BE(offset + 8);
      const height = buf.readUInt32BE(offset + 12);
      if (!isWithinDimensionLimits(width, height)) return false;
      sawIhdr = true;
    } else if (type === 'IEND') {
      sawIend = true;
      break;
    }

    offset = chunkEnd;
  }

  return sawIhdr && sawIend;
}

function isValidJpeg(buf) {
  // Must start with SOI (FF D8) and end with EOI (FF D9)
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) {
    return false;
  }

  // Trim trailing null bytes if any, then require EOI marker FF D9
  let end = buf.length;
  while (end > 2 && buf[end - 1] === 0x00) {
    end -= 1;
  }
  if (end < 4 || buf[end - 2] !== 0xff || buf[end - 1] !== 0xd9) {
    return false;
  }

  // Verify at least one Start Of Frame (SOF0..SOF3) marker exists before EOI
  let offset = 2;
  while (offset + 4 <= end - 2) {
    if (buf[offset] !== 0xff) {
      return false;
    }
    const marker = buf[offset + 1];
    if (marker === 0xff) {
      offset += 1;
      continue;
    }
    if (marker === 0xda) {
      // Start of Scan reached after headers
      return true;
    }
    if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
      offset += 2;
      continue;
    }
    const segLen = buf.readUInt16BE(offset + 2);
    if (segLen < 2 || offset + 2 + segLen > end) {
      return false;
    }
    offset += 2 + segLen;
  }

  return false;
}

function isValidWebp(buf) {
  if (buf.length < 20) {
    return false;
  }
  if (buf.subarray(0, 4).toString('ascii') !== 'RIFF') {
    return false;
  }
  if (buf.subarray(8, 12).toString('ascii') !== 'WEBP') {
    return false;
  }

  const riffSize = buf.readUInt32LE(4);
  if (riffSize + 8 > buf.length || riffSize < 12) {
    return false; // Truncated RIFF container
  }

  const firstChunk = buf.subarray(12, 16).toString('ascii');
  if (!['VP8 ', 'VP8L', 'VP8X'].includes(firstChunk)) {
    return false;
  }

  const chunkSize = buf.readUInt32LE(16);
  return 20 + chunkSize <= buf.length;
}
