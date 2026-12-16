export const chapters=[{id:'jungle',title:'نكتشف الغابة',art:'fern'},{id:'river',title:'نعدّي النهر',art:'log'},{id:'rescue',title:'نساعد صاحبنا',art:'dino-happy'},{id:'celebration',title:'نحتفل سوا',art:'egg-0'}];
export function storyState(run){const s=run.story||={};s.beats||=[];s.friends||=[];s.powerUses||=[];return s;}
export function rememberBeat(run,id){const s=storyState(run);if(s.beats.includes(id))return false;s.beats.push(id);return true;}
export function greetFriend(run,id){const s=storyState(run);if(!s.friends.includes(id))s.friends.push(id);return s.friends.length;}
export function useStoryPower(run,earned,group){if(!earned.includes(group))return false;const s=storyState(run);if(!s.powerUses.includes(group))s.powerUses.push(group);return true;}
export function chapterAt(x,finished=false){return finished?'celebration':x>=6100?'rescue':x>=3250?'river':'jungle';}
export const storyBeats={
 welcome:{title:'صوت صغير في الغابة!',text:'سامع يا يوسف؟ فيه ديناصور صغير محتاج مساعدة. نسأل أصحابه ونمشي مع العصفور.',art:'dino-idle',voice:'storyWelcome',action:'يلا نساعده'},
 friend:{title:'أهلًا يا صاحبنا!',text:'الديناصور بيسلّم عليك! صاحبنا الصغير ورا النهر. نطبطب عليه ونسأله عن الطريق.',art:'dino-happy',voice:'storyFriend',action:'نسلّم عليه'},
 river:{title:'نهر الأصدقاء',text:'الخشب واسع وآمن. نعدّي واحدة واحدة، والعصفور هيورّينا مكان النطة الجاية.',art:'log',voice:'storyRiver',action:'نعدّي سوا'},
 tracks:{title:'لقينا علامة!',text:'صاحبنا قريب! العصفور لقى النجوم اللامعة. نتبع النور ونفتح الكرمة السحرية.',art:'touch',voice:'storyTracks',action:'نتبع العصفور'},
 rescue:{title:'وصلنا يا يوسف!',text:'تلات كرمات ماسكة صاحبنا. اسحب النجمة اللامعة، أو المسها، والعصفور هيساعدك.',art:'dino-idle',voice:'storyVines',action:'نفتح الكرمة'}
};
