const bird=['bird-a','bird-b','bird-c'];
// Only deliberate actions make sound. Rest, idle wings and background transitions stay quiet.
export const PET_AUDIO={
 parentSad:{files:['../emotions/sad'],group:'reaction',gain:.65,cooldown:0},
 parentCelebrate:{files:['../emotions/celebration'],group:'reaction',gain:.65,cooldown:0},
 happy:{files:bird,group:'voice',gain:.55,cooldown:2200},surprise:{files:bird,group:'voice',gain:.45,cooldown:2200},
 laugh:{files:bird,group:'voice',gain:.55,cooldown:2200},coo:{files:bird,group:'voice',gain:.4,cooldown:2200},
 chirp:{files:bird,group:'voice',gain:.5,cooldown:2200},excited:{files:bird,group:'voice',gain:.55,cooldown:2200},
 annoyed:{files:bird,group:'voice',gain:.35,cooldown:2200},discomfort:{files:bird,group:'voice',gain:.35,cooldown:2200},
 button:{files:['click'],group:'ui',gain:.25,cooldown:180},lamp:{files:['switch'],group:'ui',gain:.3,cooldown:250},
 reward:{files:['reward'],group:'ui',gain:.35,cooldown:1500},wardrobe:{files:['cloth-a','cloth-b'],group:'foley',gain:.5,cooldown:450},
 scrub:{files:['cloth-a','cloth-b'],group:'foley',gain:.55,cooldown:1200},towel:{files:['cloth-a','cloth-b'],group:'foley',gain:.5,cooldown:1200},
 scratch:{files:['cloth-b'],group:'foley',gain:.4,cooldown:1200},ring:{files:['switch'],group:'foley',gain:.35,cooldown:1800},
 shower:{files:['water'],group:'ambient',gain:.18,cooldown:1000},splash:{files:['splash-a','splash-b'],group:'foley',gain:.5,cooldown:1200},
 rinse:{files:['splash-b'],group:'foley',gain:.3,cooldown:4000},flush:{files:['water'],group:'foley',gain:.35,cooldown:2500},
 pour:{files:['water'],group:'foley',gain:.25,cooldown:1200,maxDuration:.7},
 drink:{files:['bubble-a'],group:'foley',gain:.4,cooldown:800},swallow:{files:['bubble-b'],group:'foley',gain:.35,cooldown:800},
 chew:{files:['cloth-b'],group:'foley',gain:.3,cooldown:1000}
};
