// getRandomValues is available on ordinary LAN HTTP; randomUUID may not be.
export function localId(source=globalThis.crypto){
 if(source?.randomUUID)return source.randomUUID();
 const bytes=new Uint8Array(16);if(source?.getRandomValues)source.getRandomValues(bytes);else for(let i=0;i<16;i++)bytes[i]=Math.floor(Math.random()*256);
 bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;const s=[...bytes].map(b=>b.toString(16).padStart(2,'0')).join('');return `${s.slice(0,8)}-${s.slice(8,12)}-${s.slice(12,16)}-${s.slice(16,20)}-${s.slice(20)}`;
}
