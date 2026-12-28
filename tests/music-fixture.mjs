// Locally generated PCM silence for KUIPS and browser checks, never music.
export function silence(seconds=18) {
  const size=8000*2*seconds
  const wav=Buffer.alloc(size+44)
  wav.write('RIFF',0)
  wav.writeUInt32LE(36+size,4)
  wav.write('WAVEfmt ',8)
  wav.writeUInt32LE(16,16)
  wav.writeUInt16LE(1,20)
  wav.writeUInt16LE(1,22)
  wav.writeUInt32LE(8000,24)
  wav.writeUInt32LE(16000,28)
  wav.writeUInt16LE(2,32)
  wav.writeUInt16LE(16,34)
  wav.write('data',36)
  wav.writeUInt32LE(size,40)
  return wav
}

export const examples=['Cold Iron Maneuver','Siege at Sector Four','Vector of Conquest'].map((title,i)=>({
  title,id:String(i+1).repeat(64)
}))
