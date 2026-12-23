// UTF-8 source strings. Do not reinterpret them through a legacy Windows code page.
export const MIC_LABEL='كلّمني وأنا أقلّدك';
export function microphoneLabel(phase,enabled){
 if(phase==='listening')return 'بسمعك…';
 if(phase==='playback')return 'بقلّدك!';
 if(phase==='processing')return 'ثانية واحدة…';
 return enabled?'اضغط عشان نقفل الميكروفون':MIC_LABEL;
}
