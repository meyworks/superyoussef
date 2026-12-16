// Drop licensed/original local recordings here and set file; no remote speech service.
export const voiceLines = {
 storyWelcome:{text:'سامع يا يوسف؟ صاحبنا الصغير ورا النهر. يلا نسأل أصحابه ونساعده!',file:'adventure/voices/storyWelcome.mp3'},
 storyFriend:{text:'أهلًا يا يوسف! صاحبنا ورا النهر. سلّم عليّا ونروح سوا!',file:'adventure/voices/storyFriend.mp3'},
 storyHello:{text:'أهلًا يا صاحبنا! يلا نلعب سوا!',file:'adventure/voices/storyHello.mp3'},
 storyRiver:{text:'نعدّي النهر واحدة واحدة يا يوسف. العصفور هيورّينا مكان النطة!',file:'adventure/voices/storyRiver.mp3'},
 storyTracks:{text:'لقينا علامة يا يوسف! نتبع النجوم ونلاقي صاحبنا!',file:'adventure/voices/storyTracks.mp3'},
 storyFollow:{text:'لقيته يا يوسف! تعالى ورايا!',file:'adventure/voices/storyFollow.mp3'},
 storyVines:{text:'اسحب الكرمة اللي بتنور يا يوسف، أو المس النجمة. أنا معاك!',file:'adventure/voices/storyVines.mp3'},
 storyFreed:{text:'فتحنا الكرمة! صاحبنا بقى حر يا يوسف. يلا نفرح سوا!',file:'adventure/voices/storyFreed.mp3'},
 storyParty:{text:'أحسنت يا يوسف! أنقذت صاحبك! والبيضة السحرية هتفضل معاك!',file:'adventure/voices/storyParty.mp3'},
 portalPreview:{text:'صاحب جديد مستنّيك في جزيرة الديناصورات يا يوسف!',file:'adventure/voices/portalPreview.mp3'},
 islandWelcome:{text:'يلا يا يوسف! نمشي وننط ونلاقي صاحبنا الصغير!',file:null},
 islandAssist:{text:'أنا معاك يا يوسف! نجرب سوا!',file:'adventure/voices/islandAssist.mp3'},
 islandRescue:{text:'المس النجوم يا يوسف، ونفتح الكرمة لصاحبنا!',file:null},
 islandSaved:{text:'أحسنت يا يوسف! صاحبنا بقى حر!',file:null},
 islandEgg:{text:'بيضة سحرية ليك يا يوسف! نرجع بيها غرفتك!',file:null},
 greeting:{text:'صباح الخير يا يوسف!',file:null},
 play:{text:'تحب نلعب سوا يا يوسف؟',file:null},
 celebrate:{text:'أحسنت يا يوسف!',file:null},
 sleep:{text:'تصبح على خير يا بطل',file:null},
 foodTravel:{text:'يوسف بيسجل الأكل اللي اتاكل فعلًا!',file:null},
 swallow:{text:'رحلة سحرية لعالم العصفور يا يوسف!',file:null},
 power:{text:'يوسف اكتشف قدرة سحرية جديدة!',file:null},
 birdHello:{text:'أهلًا يا يوسف! تحب نلعب سوا؟',file:null},
 foodPlay:{text:'يلا نلعب يا يوسف!',file:null},
 birdCurious:{text:'إيه ده يا يوسف؟',file:null},
 birdLaugh:{text:'ها ها! نلعب يا يوسف!',file:null},
 birdDance:{text:'يلا نرقص يا يوسف!',file:null},
};
export class LocalVoice {
 constructor(settings,asset){this.settings=settings;this.asset=asset;this.current=null;}
 play(key){const line=voiceLines[key];if(!this.settings().audio||!this.settings().voice||!line)return;this.stop();if(line.file){this.current=new Audio(this.asset(line.file));this.current.play().catch(()=>{});return;}if(!globalThis.speechSynthesis)return;const voices=speechSynthesis.getVoices().filter(v=>v.localService&&/^ar(-|$)/i.test(v.lang)),voice=voices.find(v=>/^ar-EG$/i.test(v.lang))||voices[0];if(!voice)return;const utterance=new SpeechSynthesisUtterance(line.text);utterance.voice=voice;utterance.lang=voice.lang;utterance.rate=.9;this.utterance=utterance;speechSynthesis.speak(utterance);}
 stop(){this.current?.pause();this.current=null;if(this.utterance)globalThis.speechSynthesis?.cancel();this.utterance=null;}
}
