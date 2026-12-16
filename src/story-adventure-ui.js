import {AdventureInterface} from './adventure-ui.js';
import {chapters,chapterAt} from './adventure-story.js';
export class StoryAdventureInterface extends AdventureInterface{
 render(screen){super.render(screen);if(screen==='DinosaurIsland'){
  this.hud.insertAdjacentHTML('beforeend',`<ol class="story-chapters" aria-label="فصول الحكاية">${chapters.map(c=>`<li data-chapter="${c.id}"><img src="${this.app.asset(`adventure/${c.art}.webp`)}" alt="${c.title}"></li>`).join('')}</ol><button id="island-auto-run" class="story-auto" aria-pressed="${!!this.app.save.settings.autoRun}">${this.icon('right')}<span>مشي تلقائي</span></button><div id="friend-targets"></div><button id="island-power" class="story-power" hidden>${this.icon('assist')}<span>قدرة سحرية</span></button>`);
  this.bind('island-auto-run',()=>{this.app.save.settings.autoRun=!this.app.save.settings.autoRun;this.app.saveNow();if(this.scene()?.inputState)this.scene().inputState.right=false;if(!this.app.save.settings.autoRun&&this.scene())this.scene().guideUntil=0;this.updateAuto();this.scene()?.hint(this.app.save.settings.autoRun?'يوسف بيمشي لوحده. المس نط أو أوقف المشي.':'نمشي بالسهم وننط سوا.');});this.bind('island-power',()=>this.scene()?.useAbility());this.updateAuto();
  const active=this.scene();if(active?.scene.isActive()&&active.actor){if(active.rescuing)active.pointAtVine?.();else active.hint({jungle:'نسلّم على الأصحاب ونتبع العصفور.',river:'نعدّي على الخشب. العصفور بيورّينا النطة!',rescue:'نتبع النجوم ونلاقي صاحبنا الصغير.'}[chapterAt(active.actor.x/active.factor)]);}
 }else if(screen==='Reward'){
  this.hud.insertAdjacentHTML('beforeend','<button id="reward-egg-tap" class="world-target" aria-label="احتفل بالبيضة السحرية"></button><button id="reward-hero-tap" class="world-target" aria-label="احتفل مع يوسف"></button><button id="reward-dino-tap" class="world-target" aria-label="العب مع الديناصور اللي أنقذناه"></button>');
  for(const id of['reward-egg-tap','reward-hero-tap','reward-dino-tap'])this.bind(id,()=>this.scene()?.party());
 }
 }
 updateAuto(){const auto=!!this.app.save.settings.autoRun;this.shell.dataset.autoRun=auto;document.getElementById('island-auto-run')?.setAttribute('aria-pressed',auto);}
}
