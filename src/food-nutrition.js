// Fictional daily discoveries, never a dietary assessment or quantity target.
export const nutritionGroups=['fruit','vegetables','protein','grains','dairy','water'];
export function foodGroups(food){
 if(!food||food.category==='treat'||food.category==='drink'||['soda','pepsi','cola','chocolate','icecream'].includes(food.id))return [];
 return [...new Set((food.tags||[]).filter(tag=>nutritionGroups.includes(tag)))];
}
export function isTreatOrSoftDrink(food){return !!food&&(food.category==='treat'||['soda','pepsi','cola'].includes(food.id));}
